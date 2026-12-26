export type Level = "good" | "limited" | "poor";

export interface Verdict {
  activity: string;
  level: Level;
  note: string;
}

export interface Measured {
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  loadedPingMs: number | null;
  loadedPingFailed: boolean;
}

/** Above this, the distance to the server is likely limiting the result. */
export const FAR_SERVER_PING_MS = 150;
const LAGGY_UNDER_LOAD_MS = 300;

/**
 * Rough guide only. Thresholds follow what the large services publish: about
 * 5 Mbps for one HD stream, 15–25 for 4K, 3–4 each way for an HD group call.
 */
export function getVerdicts(m: Measured): Verdict[] {
  const down = m.downloadMbps;
  const lagsWhenBusy = m.loadedPingFailed || (m.loadedPingMs ?? 0) > LAGGY_UNDER_LOAD_MS;

  const streaming: Verdict =
    down >= 25
      ? { activity: "Streaming", level: "good", note: "4K video" }
      : down >= 5
        ? { activity: "Streaming", level: "good", note: "HD video; 4K may buffer" }
        : { activity: "Streaming", level: down >= 2.5 ? "limited" : "poor", note: "Lower quality only" };

  const slowest = Math.min(down, m.uploadMbps);
  const calls: Verdict =
    slowest < 1
      ? { activity: "Video calls", level: "poor", note: "Too slow for video" }
      : slowest < 4
        ? { activity: "Video calls", level: "limited", note: "Works at lower quality" }
        : m.pingMs > 250 || m.jitterMs > 40
          ? { activity: "Video calls", level: "limited", note: "Fast enough, but delay is high" }
          : lagsWhenBusy
            ? { activity: "Video calls", level: "limited", note: "May lag during downloads" }
            : { activity: "Video calls", level: "good", note: "HD group calls" };

  const gaming: Verdict =
    down < 3 || m.pingMs > 150
      ? { activity: "Online games", level: "poor", note: m.pingMs > 150 ? "Ping is too high" : "Too slow" }
      : m.pingMs > 60 || m.jitterMs > 20
        ? { activity: "Online games", level: "limited", note: "Fine for slower-paced games" }
        : lagsWhenBusy
          ? { activity: "Online games", level: "limited", note: "May lag during downloads" }
          : { activity: "Online games", level: "good", note: "Fast-paced games" };

  const minutes = (8000 / Math.max(m.uploadMbps, 0.01)) / 60;
  const files: Verdict = {
    activity: "Sending files",
    level: m.uploadMbps >= 20 ? "good" : m.uploadMbps >= 5 ? "limited" : "poor",
    note: `1 GB takes about ${minutes < 1 ? "a minute" : minutes < 90 ? `${Math.round(minutes)} min` : `${Math.round(minutes / 60)} hours`}`,
  };

  return [streaming, calls, gaming, files];
}
