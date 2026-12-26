import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { InterruptedError, measureDownload, measurePing, measureUpload } from "../src/lib/speedTest";

const MiB = 1024 * 1024;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Drives fake time until the measurement settles. */
async function settle<T>(run: Promise<T>): Promise<PromiseSettledResult<T>> {
  const result = Promise.allSettled([run]);
  await vi.advanceTimersByTimeAsync(10_000);
  return (await result)[0];
}

/** An upload server that takes `ms` per request and refuses bodies over `cap`. */
function stubUploads(cap: number, ms: number) {
  const sizes: number[] = [];
  vi.stubGlobal(
    "XMLHttpRequest",
    class extends EventTarget {
      upload = new EventTarget();
      status = 0;
      responseText = "";
      timer: ReturnType<typeof setTimeout> | undefined;
      open() {}
      setRequestHeader() {}
      abort() {
        clearTimeout(this.timer);
        this.dispatchEvent(new Event("abort"));
      }
      send(body: Blob) {
        sizes.push(body.size);
        this.timer = setTimeout(() => {
          const progress = Object.assign(new Event("progress"), { lengthComputable: true, loaded: body.size });
          this.upload.dispatchEvent(progress);
          // Like Vercel: refused without CORS headers, so only "error" fires.
          if (body.size > cap) return this.dispatchEvent(new Event("error"));
          this.status = 200;
          this.responseText = JSON.stringify({ bytes: body.size });
          this.dispatchEvent(new Event("load"));
        }, ms);
      }
    },
  );
  return sizes;
}

function stubDownloads(alive: () => boolean) {
  vi.stubGlobal("fetch", async (url: string, init: { signal: AbortSignal }) => {
    if (!alive()) throw new TypeError("Failed to fetch");
    if (url.includes("/api/ping")) return new Response(null, { status: 204 });
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        if (init.signal.aborted || !alive()) return controller.error(new Error("closed"));
        controller.enqueue(new Uint8Array(125_000));
      },
    });
    return new Response(stream);
  });
}

test("upload works on a host that refuses bodies over 4.5 MB", async () => {
  const sizes = stubUploads(4.5e6, 200);
  const result = await settle(measureUpload(() => {}));
  expect(result.status).toBe("fulfilled");
  // 4 streams x 4 MiB every 200 ms is about 671 Mbps.
  if (result.status === "fulfilled") expect(result.value.mbps).toBeGreaterThan(550);
  expect(sizes.filter((size) => size > 4.5e6).length).toBeLessThanOrEqual(4);
});

test("upload requests grow on a fast host but never past 16 MiB", async () => {
  const sizes = stubUploads(Infinity, 200);
  await settle(measureUpload(() => {}));
  expect(Math.max(...sizes)).toBe(16 * MiB);
});

test("upload fails, rather than reporting 0, when nothing gets through", async () => {
  stubUploads(0, 50);
  expect((await settle(measureUpload(() => {}))).status).toBe("rejected");
});

test("download reports the rate the server sent", async () => {
  stubDownloads(() => true);
  const result = await settle(measureDownload(() => {}));
  expect(result.status).toBe("fulfilled");
  // 5 streams x 1 Mbit every 100 ms = 50 Mbps.
  if (result.status === "fulfilled") {
    expect(result.value.mbps).toBeGreaterThan(45);
    expect(result.value.mbps).toBeLessThan(55);
    expect(result.value.loadedPings.length).toBeGreaterThan(0);
  }
});

test("the range includes the result, even after a short stall", async () => {
  const start = Date.now();
  stubDownloads(() => Date.now() - start < 4_000 || Date.now() - start > 4_400);
  const result = await settle(measureDownload(() => {}));
  expect(result.status).toBe("fulfilled");
  if (result.status === "fulfilled") expect(result.value.lowMbps).toBeLessThanOrEqual(result.value.mbps);
});

test("download fails when the connection drops part-way", async () => {
  const start = Date.now();
  stubDownloads(() => Date.now() - start < 4_000);
  expect((await settle(measureDownload(() => {}))).status).toBe("rejected");
});

test("download is called off when the phone is locked part-way", async () => {
  stubDownloads(() => true);
  setTimeout(() => vi.setSystemTime(Date.now() + 5_000), 4_000);
  const result = await settle(measureDownload(() => {}));
  expect(result).toMatchObject({ status: "rejected", reason: expect.any(InterruptedError) });
});

test("download carries on in a background tab, where timers run once a second", async () => {
  stubDownloads(() => true);
  setTimeout(() => vi.setSystemTime(Date.now() + 1_000), 4_000);
  expect((await settle(measureDownload(() => {}))).status).toBe("fulfilled");
});

test("ping stops waiting for a server that never answers", async () => {
  vi.stubGlobal("fetch", (_url: string, { signal }: { signal: AbortSignal }) =>
    new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("timed out")))),
  );
  const result = Promise.allSettled([measurePing()]);
  await vi.advanceTimersByTimeAsync(15_000);
  expect((await result)[0].status).toBe("rejected");
});

test("ping fails when the server answers with an error", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 502 }));
  expect((await settle(measurePing())).status).toBe("rejected");
});
