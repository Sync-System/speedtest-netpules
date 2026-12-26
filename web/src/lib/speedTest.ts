export type Phase = "idle" | "ping" | "download" | "upload" | "done";

/**
 * Base URL prefixed onto every API call. Empty by default, which keeps
 * requests relative ("/api/...") for a same-origin deployment — the normal
 * case, where this Express server also serves the built frontend.
 *
 * Set VITE_API_BASE_URL when the frontend and backend are hosted separately
 * (e.g. frontend on Vercel/Netlify, backend on Render/Railway) so requests
 * go to the backend's actual origin instead of 404ing against whatever
 * static host is serving the page. No trailing slash — set it to
 * "https://your-backend.onrender.com", not ".../".
 */
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export interface ClientInfo {
  ip: string;
  isp: string;
  city: string;
  region: string;
  country: string;
  /** Cloudflare PoP that served the test (e.g. "KHI"). Empty on other backends. */
  colo?: string;
  /** TCP round trip measured at the edge, not in the browser. Null if unknown. */
  tcpRttMs?: number | null;
}

export interface LatencyResult {
  pingMs: number;
  jitterMs: number;
  minMs: number;
  maxMs: number;
}

export interface TestResult {
  timestamp: number;
  pingMs: number;
  jitterMs: number;
  downloadMbps: number;
  uploadMbps: number;
  /** Latency measured while the link is saturated, i.e. bufferbloat. */
  loadedPingMs: number | null;
}

/** A measured rate plus the spread actually observed while measuring it. */
export interface RateSummary {
  mbps: number;
  lowMbps: number;
  highMbps: number;
  stability: Stability;
}

const PING_SAMPLES = 10;
const PING_TIMEOUT_MS = 5_000;
const MAX_CONSECUTIVE_PING_FAILURES = 3;

/**
 * A single TCP connection cannot fill a high bandwidth-delay-product link:
 * its throughput is capped near cwnd/RTT, so on a 200 ms path one stream
 * plateaus far below line rate no matter how fast the link is. Real speed
 * tests open several streams and sum them; this is the single biggest
 * accuracy factor for fast connections.
 *
 * Two caveats worth knowing before tuning these.
 *
 * First, the host has to tolerate the concurrency. Against a Vercel Hobby
 * backend, 4 concurrent upload streams ALL timed out together while the same
 * request sent one at a time succeeded in milliseconds — a hard concurrency
 * ceiling, not a size or CORS problem. The Cloudflare Worker in ../../worker
 * handled 4 concurrent 16 MiB uploads without complaint, as does any
 * persistent-server host. Lower these only where you've seen that failure.
 *
 * Second, and less obvious: over HTTP/2 these streams multiplex onto a SINGLE
 * TCP connection, so they do NOT buy the independent congestion windows the
 * paragraph above describes. Raising the count on an H2/H3 origin achieves
 * very little. What actually helps is cutting RTT — the ceiling scales as
 * 1/RTT — which is precisely why the measurement endpoints belong at an edge
 * PoP near the user rather than in one distant datacentre.
 *
 * Download stays at 5, not 6: browsers allow only 6 connections per origin
 * over HTTP/1.1 (any self-hosted Express deploy without an H2 proxy). Six
 * streams took all of them, so the loaded-latency probe sat queued for the
 * whole phase and a healthy link was reported as "Severe" bufferbloat.
 */
const DOWNLOAD_STREAMS = Number(import.meta.env.VITE_DOWNLOAD_STREAMS) || 5;
const UPLOAD_STREAMS = Number(import.meta.env.VITE_UPLOAD_STREAMS) || 4;

/**
 * Per-request payload sizes. Streams restart when drained, so these must be
 * large enough that a *fast* link doesn't finish one in milliseconds: at
 * 32 MiB a loopback stream completed in ~20ms, so six streams reconnected
 * hundreds of times per phase and tripped our own rate limiter. Sized so even
 * a multi-gigabit link needs only a handful of requests per phase.
 */
const DOWNLOAD_CHUNK_BYTES = 200 * 1024 * 1024; // the server's hard cap
/**
 * Upload requests start small and grow while the link drains them quickly, so a
 * fast link doesn't spend the phase reconnecting.
 *
 * The start size fits under Vercel's ~4.5 MiB request body cap. A fixed 16 MiB
 * is rejected there before reaching the handler (413 with no CORS headers, so
 * the browser only sees a network error) and upload reports 0.00 Mbps. Growing
 * from a size every host accepts, and backing off when a larger one is refused,
 * works on both Vercel and the Worker. Keep the maximum at or below half of
 * MAX_UPLOAD_BYTES in server/app.js and worker/src/index.js.
 */
const UPLOAD_START_BYTES = 4 * 1024 * 1024;
const UPLOAD_MIN_BYTES = 1024 * 1024;
const UPLOAD_CHUNK_BYTES = 16 * 1024 * 1024;
const UPLOAD_GROW_BELOW_MS = 1_000;

/**
 * TCP starts slow (slow-start) and ramps toward the path's capacity. Bytes
 * moved during that ramp are real but not representative of the link's
 * steady-state rate, so they're excluded from the reported figure — we only
 * measure the window after the connection has settled.
 */
const WARMUP_MS = 1_800;
const MEASURE_MS = 6_200;
const SAMPLE_INTERVAL_MS = 150;
/** Share of each phase spent ramping up, which the reported figure excludes. */
export const WARMUP_FRACTION = WARMUP_MS / (WARMUP_MS + MEASURE_MS);

/**
 * Averaging period for the reported range.
 *
 * The 150ms display sampling is deliberately faster than a round trip so the
 * gauge feels responsive — but a window shorter than the RTT cannot measure
 * throughput. It measures TCP burst arrival: on a 280ms path some 150ms slices
 * catch a burst and others catch nothing, so the percentiles bottom out at
 * zero even though the link never actually stalled. Statistics are therefore
 * built from buckets long enough to span several round trips.
 */
const STATS_BUCKET_MS = 1_000;

function bytesToMbps(bytes: number, ms: number): number {
  if (ms <= 0) return 0;
  // Clamped at zero because `bytes` can legitimately arrive negative: a stream
  // rejected mid-flight un-counts the bytes the socket had already accepted
  // (see the upload handler below), and if that correction lands after the
  // measurement window opened, the delta for the window goes below zero. The
  // arithmetic is right; a negative throughput is still never a real reading,
  // and the UI was rendering things like "-3.62 Mbps · -12.17–0.09".
  return Math.max(0, (bytes * 8) / (ms / 1000) / 1_000_000);
}

/**
 * Incompressible payload. An all-zero buffer (the obvious choice) is a
 * correctness bug: anything along the path that applies gzip/brotli —
 * a proxy, a tunnel, an ISP middlebox — collapses it to almost nothing and
 * the measured "upload speed" becomes fiction. Random bytes can't be
 * compressed, so what we send is what actually crosses the wire.
 */
let uploadPayload: Blob | null = null;
function getUploadPayload(): Blob {
  if (uploadPayload) return uploadPayload;
  const buffer = new Uint8Array(UPLOAD_CHUNK_BYTES);
  // getRandomValues caps at 65536 bytes per call, so fill in blocks.
  const BLOCK = 65536;
  for (let offset = 0; offset < buffer.length; offset += BLOCK) {
    crypto.getRandomValues(buffer.subarray(offset, Math.min(offset + BLOCK, buffer.length)));
  }
  uploadPayload = new Blob([buffer], { type: "application/octet-stream" });
  return uploadPayload;
}

/**
 * `signal` plus a deadline, so one hung request can't stall its caller. By hand
 * because iPhones on iOS 16 and older have no AbortSignal.any().
 */
function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const controller = new AbortController();
  const abort = () => controller.abort();
  setTimeout(abort, ms);
  signal?.addEventListener("abort", abort);
  if (signal?.aborted) abort();
  return controller.signal;
}

// api.ipify.org has no IPv6 (AAAA) DNS record, so any connection to it is
// forced over IPv4 — the only reliable way to learn the caller's IPv4
// address on a dual-stack connection, since our own server only sees
// whichever family the browser happened to route the main request over
// (X-Forwarded-For can't retroactively reveal the other family).
async function fetchIPv4(signal?: AbortSignal): Promise<string | null> {
  try {
    const res = await fetch("https://api.ipify.org?format=json", {
      signal: withTimeout(signal, 4_000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.ip ?? null;
  } catch {
    return null;
  }
}

export async function fetchClientInfo(signal?: AbortSignal): Promise<ClientInfo> {
  const [whoamiResult, ipv4Result] = await Promise.allSettled([
    // Resolved by our own server (which sees the real client IP) rather than
    // the browser calling a third party directly — same-origin, so it can't
    // be blocked by CSP/CORS/ad-blockers the way a cross-origin fetch can.
    fetch(`${API_BASE}/api/whoami`, {
      signal: withTimeout(signal, 10_000),
      cache: "no-store",
    }).then((res) => {
      if (!res.ok) throw new Error(`status ${res.status}`);
      return res.json();
    }),
    fetchIPv4(signal),
  ]);

  const data = whoamiResult.status === "fulfilled" ? whoamiResult.value : {};
  const ipv4 = ipv4Result.status === "fulfilled" ? ipv4Result.value : null;

  return {
    ip: ipv4 ?? data.ip ?? "unavailable",
    isp: data.isp ?? "Unknown ISP",
    city: data.city ?? "",
    region: data.region ?? "",
    country: data.country ?? "",
    // Only the Cloudflare Worker backend supplies these; the Express server
    // omits them and the UI simply doesn't render what isn't there.
    colo: data.colo ?? "",
    tcpRttMs: typeof data.tcpRttMs === "number" ? data.tcpRttMs : null,
  };
}

/**
 * One round trip. Prefers the Resource Timing entry over the JS wall clock:
 * `performance.now()` around an `await` also counts event-loop scheduling and
 * response parsing, which inflates RTT — `responseStart - requestStart` is the
 * network time the browser itself observed.
 */
async function pingOnce(signal?: AbortSignal): Promise<number> {
  const url = `${API_BASE}/api/ping?_=${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const wallStart = performance.now();
  const res = await fetch(url, { cache: "no-store", signal });
  if (!res.ok) throw new Error(`ping failed: ${res.status}`);
  const wallElapsed = performance.now() - wallStart;
  // The timing entry is only recorded once the body has been read, even an
  // empty 204. Without this the lookup below never finds one.
  await res.text();

  const entry = performance
    .getEntriesByType("resource")
    .reverse()
    .find((e) => e.name.includes(url)) as PerformanceResourceTiming | undefined;

  if (entry && entry.responseStart > 0 && entry.requestStart > 0) {
    return entry.responseStart - entry.requestStart;
  }
  return wallElapsed;
}

/**
 * Jitter as mean deviation between *consecutive* samples (the RFC 3550
 * approach). The naive max-minus-min is a range, not jitter: a single
 * outlier — one scheduler hiccup — dominates it and reports wild numbers on
 * a connection that is actually stable.
 */
function computeJitter(samples: number[]): number {
  if (samples.length < 2) return 0;
  let sum = 0;
  for (let i = 1; i < samples.length; i++) {
    sum += Math.abs(samples[i] - samples[i - 1]);
  }
  return sum / (samples.length - 1);
}

export async function measurePing(
  onSample?: (ms: number) => void,
  signal?: AbortSignal,
): Promise<LatencyResult> {
  // The browser stops recording entries once its buffer (250) fills, which
  // would silently drop pingOnce back to the less accurate wall clock after
  // enough repeat runs on one page.
  performance.clearResourceTimings();

  const samples: number[] = [];
  let consecutiveFailures = 0;
  for (let i = 0; i < PING_SAMPLES; i++) {
    let ms: number;
    try {
      ms = await pingOnce(withTimeout(signal, PING_TIMEOUT_MS));
      consecutiveFailures = 0;
    } catch (err) {
      signal?.throwIfAborted();
      if (++consecutiveFailures >= MAX_CONSECUTIVE_PING_FAILURES) throw err;
      continue;
    }
    // Discard the first sample: it pays for connection setup, not RTT.
    if (i > 0) {
      samples.push(ms);
      onSample?.(ms);
    }
  }

  if (samples.length === 0) throw new Error("no ping succeeded");

  // Median, not mean: a single stalled request shouldn't move the headline
  // latency figure. Jitter already reports the variability separately.
  const sorted = [...samples].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const pingMs =
    sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  return {
    pingMs,
    jitterMs: computeJitter(samples),
    minMs: sorted[0],
    maxMs: sorted[sorted.length - 1],
  };
}

export type Stability = "very-stable" | "stable" | "variable" | "unstable";

interface TransferOutcome {
  mbps: number;
  /** 25th percentile of in-window samples — the low end of observed rate. */
  lowMbps: number;
  /** 75th percentile of in-window samples. */
  highMbps: number;
  /** How much the rate fluctuated during the measured window. */
  stability: Stability;
  /** RTTs sampled while the link was saturated (bufferbloat probe). */
  loadedPings: number[];
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/**
 * Describes the spread of throughput observed during the measured window.
 *
 * Reporting a bare "9.2 Mbps" implies a precision no speed test has: repeat
 * runs on the same link routinely differ by double digits. The range here is
 * not a synthesised error bar — it's the interquartile range of rates actually
 * seen, so "9–11" means the connection genuinely moved between those rates.
 */
function summarize(headlineMbps: number, samples: number[]): {
  lowMbps: number;
  highMbps: number;
  stability: Stability;
} {
  if (samples.length < 4) {
    return { lowMbps: headlineMbps, highMbps: headlineMbps, stability: "stable" };
  }

  const sorted = [...samples].sort((a, b) => a - b);
  // One very slow second can pull the average below the middle half of the
  // samples, and a range that leaves out the result reads as a mistake.
  const lowMbps = Math.min(percentile(sorted, 0.25), headlineMbps);
  const highMbps = Math.max(percentile(sorted, 0.75), headlineMbps);

  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const variance =
    samples.reduce((sum, v) => sum + (v - mean) ** 2, 0) / samples.length;
  // Coefficient of variation: spread relative to magnitude, so the thresholds
  // mean the same thing on a 5 Mbps line as on a 500 Mbps one.
  const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;

  const stability: Stability =
    cv < 0.1 ? "very-stable" : cv < 0.25 ? "stable" : cv < 0.5 ? "variable" : "unstable";

  return { lowMbps, highMbps, stability };
}

type ProgressFn = (instantMbps: number, fractionDone: number) => void;

/** The page was suspended part-way: the phone was locked or another app opened. */
export class InterruptedError extends Error {}

/** Longer than the 1s or so that browsers slow timers to in a background tab. */
const SUSPENDED_AFTER_MS = 3_000;

/** setTimeout that also resolves on abort, so nothing outlives its phase. */
function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(id);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const id = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}

/**
 * Latency probes taken while the link is saturated — the bufferbloat signal.
 * Three is enough to take a median without the probe itself becoming traffic.
 */
const LOADED_PING_SAMPLES = 3;

/**
 * Shared engine for both directions. Runs N streams concurrently, restarting
 * each as it drains so the pipe never goes idle mid-measurement, and reports
 * throughput from the steady-state window only.
 */
async function runTransfer(
  streamCount: number,
  startStream: (signal: AbortSignal, onBytes: (n: number) => void) => Promise<void>,
  onProgress: ProgressFn,
  externalSignal: AbortSignal | undefined,
  probeLoadedLatency: boolean,
): Promise<TransferOutcome> {
  externalSignal?.throwIfAborted();
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onExternalAbort);

  let totalBytes = 0;
  // Streams whose latest attempt failed and that have moved nothing since.
  const failing = new Set<number>();

  // Keep each stream busy until the phase ends.
  const streamLoop = async (_: unknown, id: number) => {
    const addBytes = (n: number) => {
      totalBytes += n;
      if (n > 0) failing.delete(id);
    };
    let consecutiveFailures = 0;
    while (!controller.signal.aborted) {
      try {
        await startStream(controller.signal, addBytes);
        consecutiveFailures = 0;
      } catch {
        if (controller.signal.aborted) return;
        failing.add(id);
        // A single stream failing (reset, server hiccup) shouldn't kill the
        // whole measurement — but retrying at a flat interval turns a
        // persistent failure into a request flood that trips the server's own
        // rate limiter, so back off exponentially.
        consecutiveFailures++;
        const delay = Math.min(2000, 100 * 2 ** (consecutiveFailures - 1));
        // Abort-aware: a plain setTimeout here kept sleeping after the phase
        // had already ended, so a stream that happened to be mid-backoff held
        // the whole run open for up to another 2s before it noticed.
        await sleep(delay, controller.signal);
      }
    }
  };

  const streams = Array.from({ length: streamCount }, streamLoop);

  const phaseStart = performance.now();
  let windowStart: number | null = null;
  let windowStartBytes = 0;
  let lastSampleAt = phaseStart;
  let lastSampleBytes = 0;
  const loadedPings: number[] = [];
  // Only buckets from the steady-state window feed the reported range —
  // including warm-up would widen it with slow-start ramp rates the link
  // isn't actually fluctuating to.
  const windowSamples: number[] = [];
  let bucketStartAt = 0;
  let bucketStartBytes = 0;
  let interrupted = false;
  let lastTickAt = Date.now();

  await new Promise<void>((resolve) => {
    const sampler = setInterval(() => {
      // Date.now() because performance.now() can stand still while a phone sleeps.
      interrupted = Date.now() - lastTickAt > SUSPENDED_AFTER_MS;
      lastTickAt = Date.now();

      const now = performance.now();
      const elapsed = now - phaseStart;

      const sinceLast = now - lastSampleAt;
      if (sinceLast > 0) {
        // Fine-grained, for the live gauge only.
        onProgress(
          bytesToMbps(totalBytes - lastSampleBytes, sinceLast),
          Math.min(elapsed / (WARMUP_MS + MEASURE_MS), 1),
        );
        lastSampleAt = now;
        lastSampleBytes = totalBytes;
      }

      // Warm-up finished: this is where the real measurement starts.
      if (windowStart === null && elapsed >= WARMUP_MS) {
        windowStart = now;
        windowStartBytes = totalBytes;
        bucketStartAt = now;
        bucketStartBytes = totalBytes;

        // Probe latency HERE, inside the measured window, rather than after it.
        //
        // This used to run as three sequential awaits once the window closed,
        // while the streams were still saturating the link — so each probe took
        // exactly as long as the bufferbloat it was measuring, and the user sat
        // watching a finished download gauge for the sum of all three. A run
        // that reported 2445ms of loaded latency spent ~7.3s doing nothing
        // visible before upload started. The worse someone's connection, the
        // longer the app appeared to hang on them.
        //
        // Deliberately not awaited: samples land in loadedPings as they arrive,
        // the phase ends on schedule regardless, and whatever completed in time
        // is what gets reported. It's also the more correct place to measure —
        // during genuine saturation rather than in the tail as streams wind down.
        if (probeLoadedLatency) {
          void (async () => {
            let consecutiveFailures = 0;
            while (!controller.signal.aborted && loadedPings.length < LOADED_PING_SAMPLES) {
              try {
                loadedPings.push(await pingOnce(controller.signal));
                consecutiveFailures = 0;
              } catch {
                // NOT a return. A single dropped or timed-out ping here doesn't
                // mean the network is unreachable — it's the single most likely
                // moment for exactly that to happen, since this fires while the
                // link is deliberately saturated. Verified live: two real runs
                // on the same real (289ms baseline, ~11 Mbps) connection, one
                // came back empty on the very first attempt and reported
                // "Under load: —", the other succeeded and reported 6080ms.
                // Both were measuring the same kind of connection; only one
                // survived a single hiccup. Bufferbloat is the metric that
                // matters most on exactly the connections most likely to drop
                // a probe, so abandoning outright on attempt one silently
                // erases the metric precisely when it would be most telling.
                // Bounded the same way the stream retries above are: the
                // controller's own abort — tied to the phase's fixed window —
                // is the only thing that can end this loop early.
                consecutiveFailures++;
                const delay = Math.min(1500, 100 * 2 ** (consecutiveFailures - 1));
                await sleep(delay, controller.signal);
              }
            }
          })();
        }
      }

      // Coarse buckets, for the reported range.
      if (windowStart !== null && now - bucketStartAt >= STATS_BUCKET_MS) {
        windowSamples.push(bytesToMbps(totalBytes - bucketStartBytes, now - bucketStartAt));
        bucketStartAt = now;
        bucketStartBytes = totalBytes;
      }

      if (interrupted || elapsed >= WARMUP_MS + MEASURE_MS || controller.signal.aborted) {
        clearInterval(sampler);
        resolve();
      }
    }, SAMPLE_INTERVAL_MS);
  });

  const measuredWindowStart = windowStart;
  const measuredWindowBytes = windowStartBytes;
  const windowEnd = performance.now();
  const connectionLost = failing.size === streamCount;
  controller.abort();
  await Promise.allSettled(streams);
  externalSignal?.removeEventListener("abort", onExternalAbort);
  externalSignal?.throwIfAborted();

  // Averaging in the time asleep would report a plausible but wrong speed.
  if (interrupted) throw new InterruptedError("page suspended during the test");
  // Nothing got through at all: that's a failed test, not a 0 Mbps connection.
  if (totalBytes <= 0) throw new Error("no data transferred");
  // Every stream was failing when time ran out: the same problem with dead time.
  if (connectionLost) throw new Error("connection lost during the test");

  const mbps =
    measuredWindowStart === null
      ? // Aborted before warm-up completed — fall back to the whole span
        // rather than reporting nothing.
        bytesToMbps(totalBytes, windowEnd - phaseStart)
      : bytesToMbps(totalBytes - measuredWindowBytes, windowEnd - measuredWindowStart);

  return { mbps, ...summarize(mbps, windowSamples), loadedPings };
}

export async function measureDownload(
  onProgress: ProgressFn,
  signal?: AbortSignal,
): Promise<TransferOutcome> {
  return runTransfer(
    DOWNLOAD_STREAMS,
    async (streamSignal, onBytes) => {
      const url = `${API_BASE}/api/download?bytes=${DOWNLOAD_CHUNK_BYTES}&_=${Math.random()
        .toString(36)
        .slice(2)}`;
      const res = await fetch(url, { signal: streamSignal, cache: "no-store" });
      if (!res.ok || !res.body) throw new Error("download failed");
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        onBytes(value.byteLength);
      }
    },
    onProgress,
    signal,
    true,
  );
}

export async function measureUpload(
  onProgress: ProgressFn,
  signal?: AbortSignal,
): Promise<TransferOutcome> {
  const payload = getUploadPayload();
  let chunkBytes = UPLOAD_START_BYTES;
  let maxChunkBytes = UPLOAD_CHUNK_BYTES;

  return runTransfer(
    UPLOAD_STREAMS,
    (streamSignal, onBytes) =>
      new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const size = chunkBytes;
        const startedAt = performance.now();
        let counted = 0;

        // Un-counts bytes the socket accepted for a body the server refused,
        // and stops sending that size in case the size is what it refused.
        const refuse = (reason: string, tooLarge: boolean) => {
          if (counted > 0) onBytes(-counted);
          if (tooLarge) {
            maxChunkBytes = Math.min(maxChunkBytes, Math.max(UPLOAD_MIN_BYTES, size / 2));
            chunkBytes = Math.min(chunkBytes, maxChunkBytes);
          }
          reject(new Error(reason));
        };

        const onAbort = () => xhr.abort();
        streamSignal.addEventListener("abort", onAbort);
        const cleanup = () => streamSignal.removeEventListener("abort", onAbort);

        // Progress events report bytes accepted by the local socket buffer,
        // which runs ahead of the wire. Over a multi-second window that error
        // is bounded by the buffer size and the warm-up discard absorbs it;
        // the server's own byte count reconciles the total below.
        xhr.upload.addEventListener("progress", (e) => {
          if (!e.lengthComputable) return;
          const delta = e.loaded - counted;
          if (delta > 0) {
            counted = e.loaded;
            onBytes(delta);
          }
        });

        xhr.addEventListener("load", () => {
          cleanup();
          // `load` fires for ANY completed response, including 4xx/5xx. Without
          // this check a 429 counted as a finished stream, the loop restarted
          // instantly with no backoff, and the client flooded the server with
          // thousands of rejected requests while measuring zero bytes.
          if (xhr.status < 200 || xhr.status >= 300) {
            refuse(`upload rejected: ${xhr.status}`, xhr.status === 413);
            return;
          }
          // Reconcile against what the server actually received, so a
          // half-delivered body can't be counted as fully sent.
          try {
            const report = JSON.parse(xhr.responseText);
            if (typeof report.bytes === "number" && report.bytes < counted) {
              onBytes(report.bytes - counted);
            }
          } catch {
            /* server didn't report; progress events stand */
          }
          if (performance.now() - startedAt < UPLOAD_GROW_BELOW_MS) {
            chunkBytes = Math.min(Math.max(chunkBytes, size * 2), maxChunkBytes);
          }
          resolve();
        });
        xhr.addEventListener("error", () => {
          cleanup();
          // A cross-origin 413 without CORS headers lands here, not in `load`.
          refuse("upload failed", true);
        });
        xhr.addEventListener("abort", () => {
          cleanup();
          resolve();
        });

        xhr.open("POST", `${API_BASE}/api/upload`);
        xhr.setRequestHeader("Content-Type", "application/octet-stream");
        xhr.send(payload.slice(0, size));
      }),
    onProgress,
    signal,
    false,
  );
}

const HISTORY_KEY = "pulsewire.history";
const HISTORY_LIMIT = 3;

function isTestResult(value: unknown): value is TestResult {
  const entry = value as TestResult | null;
  return (
    typeof entry?.timestamp === "number" &&
    typeof entry.pingMs === "number" &&
    typeof entry.downloadMbps === "number" &&
    typeof entry.uploadMbps === "number"
  );
}

export function loadHistory(): TestResult[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isTestResult) : [];
  } catch {
    return [];
  }
}

export function saveHistoryEntry(entry: TestResult): TestResult[] {
  const next = [entry, ...loadHistory()].slice(0, HISTORY_LIMIT);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked or full; the finished result must still be shown */
  }
  return next;
}
