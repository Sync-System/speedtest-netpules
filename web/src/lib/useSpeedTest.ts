import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import {
  fetchClientInfo,
  InterruptedError,
  loadHistory,
  measureDownload,
  measurePing,
  measureUpload,
  saveHistoryEntry,
  type ClientInfo,
  type Phase,
  type RateSummary,
  type TestResult,
} from "./speedTest";
import { detectDevice } from "./device";
import type { PacketLossResult } from "./packetLoss";

declare global {
  interface Window {
    /** Set by index.html when GO was tapped before this code had loaded. */
    goTapped?: boolean;
  }
}

/** The part of the test that failed, or "interrupted" if the phone slept. */
export type Failure = "ping" | "download" | "upload" | "interrupted";

/**
 * Weight given to each new throughput sample when updating the live readout.
 * TCP delivers in bursts, so consecutive 150ms samples can differ several-fold
 * on a perfectly healthy link. Feeding that raw signal to the gauge makes it
 * thrash and reads as a broken test, so the live figure is an exponential
 * moving average. This affects the DISPLAY only — the reported result comes
 * from the steady-state window measured in speedTest.ts and is untouched.
 */
const SAMPLE_SMOOTHING = 0.3;

function smooth(previous: number, sample: number): number {
  if (previous <= 0) return sample;
  return previous + SAMPLE_SMOOTHING * (sample - previous);
}

/** One point on the live graph. */
export interface TracePoint {
  phase: "download" | "upload";
  /** 0–1 through that phase. */
  fraction: number;
  mbps: number;
}

/** A failed refresh must not replace details already on screen with "Unknown". */
function mergeClientInfo(previous: ClientInfo | null, next: ClientInfo): ClientInfo {
  const lookupFailed = next.isp === "Unknown ISP";
  const sameAddress = next.ip === "unavailable" || next.ip === previous?.ip;
  return previous && lookupFailed && sameAddress ? previous : next;
}

export function useSpeedTest() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [failure, setFailure] = useState<Failure | null>(null);
  const [clientInfo, setClientInfo] = useState<ClientInfo | null>(null);
  // These two start empty and fill in after mounting, so the first render
  // matches the pre-rendered HTML.
  const [device, setDevice] = useState("Detecting…");

  const [pingMs, setPingMs] = useState<number | null>(null);
  const [jitterMs, setJitterMs] = useState<number | null>(null);
  const [loadedPingMs, setLoadedPingMs] = useState<number | null>(null);
  // Distinguishes "hasn't reached the download phase yet" (loadedPingMs null,
  // this false) from "the probe ran while the link was saturated and every
  // sample failed" (loadedPingMs null, this true) — the latter is the worst
  // possible bufferbloat reading, not a missing one. See runTransfer's
  // loadedPings comment in speedTest.ts for why the probe can come back empty.
  const [loadedPingFailed, setLoadedPingFailed] = useState(false);
  const [packetLoss, setPacketLoss] = useState<PacketLossResult>(null);

  const [downloadMbps, setDownloadMbps] = useState(0);
  const [downloadFinal, setDownloadFinal] = useState<RateSummary | null>(null);
  const [downloadFraction, setDownloadFraction] = useState(0);

  const [uploadMbps, setUploadMbps] = useState(0);
  const [uploadFinal, setUploadFinal] = useState<RateSummary | null>(null);
  const [uploadFraction, setUploadFraction] = useState(0);

  const [trace, setTrace] = useState<TracePoint[]>([]);

  const [history, setHistory] = useState<TestResult[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setDevice(detectDevice());
    setHistory(loadHistory());
  }, []);

  const refreshClientInfo = useCallback(async (signal: AbortSignal) => {
    const info = await fetchClientInfo(signal);
    if (!signal.aborted) setClientInfo((previous) => mergeClientInfo(previous, info));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refreshClientInfo(controller.signal);
    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, [refreshClientInfo]);

  const reset = useCallback(() => {
    setFailure(null);
    setPingMs(null);
    setJitterMs(null);
    setLoadedPingMs(null);
    setLoadedPingFailed(false);
    setPacketLoss(null);
    setDownloadMbps(0);
    setDownloadFinal(null);
    setDownloadFraction(0);
    setUploadMbps(0);
    setUploadFinal(null);
    setUploadFraction(0);
    setTrace([]);
  }, []);

  const runTest = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    reset();
    // Refresh in the background; don't block the test on it.
    void refreshClientInfo(controller.signal);

    let current: "ping" | "download" | "upload" = "ping";
    try {
      setPhase(current);
      const { pingMs: p, jitterMs: j } = await measurePing(undefined, controller.signal);
      setPingMs(p);
      setJitterMs(j);

      current = "download";
      setPhase(current);
      let live = 0;
      const dl = await measureDownload((instant, fraction) => {
        live = smooth(live, instant);
        const mbps = live;
        setDownloadMbps(mbps);
        setTrace((points) => [...points, { phase: "download", fraction, mbps }]);
        setDownloadFraction(fraction);
      }, controller.signal);
      setDownloadFinal(dl);
      setDownloadMbps(dl.mbps);

      // Median of the under-load probes, for the same outlier resistance as
      // the idle ping figure.
      let loaded: number | null = null;
      if (dl.loadedPings.length > 0) {
        const sorted = [...dl.loadedPings].sort((a, b) => a - b);
        loaded = sorted[Math.floor(sorted.length / 2)];
        setLoadedPingMs(loaded);
      } else {
        setLoadedPingFailed(true);
      }

      current = "upload";
      setPhase(current);
      live = 0;
      const ul = await measureUpload((instant, fraction) => {
        live = smooth(live, instant);
        const mbps = live;
        setUploadMbps(mbps);
        setTrace((points) => [...points, { phase: "upload", fraction, mbps }]);
        setUploadFraction(fraction);
      }, controller.signal);
      setUploadFinal(ul);
      setUploadMbps(ul.mbps);

      setPhase("done");

      // Deliberately after "done": the numbers people came for are on screen
      // and the run reads as finished, while this fills in a moment later. It
      // needs an idle link to be meaningful anyway — probing for loss while we
      // were still saturating the pipe would measure our own test, not the
      // connection. Never awaited into the critical path, and it resolves to
      // null rather than throwing, so it cannot fail the run.
      // Loaded on demand: it's a sizeable library that the page itself never needs.
      import("./packetLoss")
        .then(({ measurePacketLoss }) => measurePacketLoss(controller.signal))
        .then((loss) => {
          if (!controller.signal.aborted) setPacketLoss(loss);
        })
        .catch(() => {});
      setHistory(
        saveHistoryEntry({
          timestamp: Date.now(),
          pingMs: p,
          jitterMs: j,
          downloadMbps: dl.mbps,
          uploadMbps: ul.mbps,
          loadedPingMs: loaded,
        }),
      );
    } catch (err) {
      if (!controller.signal.aborted) {
        console.error("Speed test failed", err);
        setFailure(err instanceof InterruptedError ? "interrupted" : current);
        setPhase("idle");
      }
    }
  }, [reset, refreshClientInfo]);

  useEffect(() => {
    if (window.goTapped) void runTest();
  }, [runTest]);

  return {
    phase,
    failure,
    clientInfo,
    device,
    pingMs,
    jitterMs,
    loadedPingMs,
    loadedPingFailed,
    packetLoss,
    downloadMbps,
    downloadFinal,
    downloadFraction,
    uploadMbps,
    uploadFinal,
    uploadFraction,
    trace,
    history,
    runTest,
    isRunning: phase !== "idle" && phase !== "done",
  };
}
