import { afterEach, expect, test, vi } from "vitest";
import { loadHistory, saveHistoryEntry } from "../src/lib/speedTest";

const entry = { timestamp: 1, pingMs: 20, jitterMs: 1, downloadMbps: 50, uploadMbps: 10, loadedPingMs: null };

function stubStorage(value: string | null, setItem: (key: string, v: string) => void = () => {}) {
  const localStorage = { getItem: () => value, setItem };
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", localStorage);
}
afterEach(() => vi.unstubAllGlobals());

test.each(["null", "{}", "not json", '[{"timestamp":"x"}]', "[null]"])("damaged history %s is ignored", (raw) => {
  stubStorage(raw);
  expect(loadHistory()).toEqual([]);
});

test("a result is returned even when storage is blocked", () => {
  stubStorage(null, () => {
    throw new Error("quota");
  });
  expect(saveHistoryEntry(entry)).toEqual([entry]);
});

test("only the newest 3 results are kept", () => {
  stubStorage(JSON.stringify([entry, entry, entry]));
  const saved = saveHistoryEntry({ ...entry, timestamp: 2 });
  expect(saved).toHaveLength(3);
  expect(saved[0].timestamp).toBe(2);
});
