import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import app from "../../server/app.js";
import worker from "../../worker/src/index.js";

let server;
let base;
beforeAll(async () => {
  await new Promise((resolve) => (server = app.listen(0, "127.0.0.1", resolve)));
  base = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => server.close());
afterEach(() => vi.unstubAllGlobals());

const backends = [
  ["express", (path, init) => fetch(base + path, init)],
  ["worker", (path, init) => worker.fetch(new Request(`https://api.test${path}`, init), {})],
];

describe.each(backends)("%s", (_name, call) => {
  test("ping is empty, uncached and readable by timing APIs", async () => {
    const res = await call("/api/ping");
    expect(res.status).toBe(204);
    expect(res.headers.get("timing-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toContain("no-store");
  });

  test("download sends exactly the bytes asked for", async () => {
    const res = await call("/api/download?bytes=3000000");
    expect(res.headers.get("cache-control")).toContain("no-transform");
    expect((await res.arrayBuffer()).byteLength).toBe(3_000_000);
  });

  test("upload reports the bytes received", async () => {
    const res = await call("/api/upload", { method: "POST", body: new Uint8Array(2_000_000) });
    expect((await res.json()).bytes).toBe(2_000_000);
  });

  test("turn-creds is an empty success when not configured", async () => {
    expect((await call("/api/turn-creds")).status).toBe(204);
  });
});

test("express does not look up a forged address", async () => {
  const res = await fetch(`${base}/api/whoami`, { headers: { "X-Forwarded-For": "bad/../path" } });
  expect(await res.json()).toMatchObject({ ip: "", isp: "Unknown ISP" });
});

describe("worker TURN credentials", () => {
  const env = { TURN_KEY_ID: "id", TURN_KEY_API_TOKEN: "placeholder" };
  const call = (ip) =>
    worker.fetch(new Request("https://api.test/api/turn-creds", { headers: { "CF-Connecting-IP": ip } }), env);

  test("are flattened to what the packet-loss engine reads", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({
        iceServers: [
          { urls: ["stun:stun.example:3478"] },
          { urls: ["turn:turn.example:3478?transport=udp"], username: "u", credential: "c" },
        ],
      }),
    );
    expect(await (await call("192.0.2.1")).json()).toEqual({ username: "u", credential: "c", server: "turn.example:3478" });
  });

  test("are rate limited per visitor", async () => {
    vi.stubGlobal("fetch", async () => Response.json({}));
    const statuses = [];
    for (let i = 0; i < 21; i++) statuses.push((await call("192.0.2.2")).status);
    expect(statuses.at(-1)).toBe(429);
    expect((await call("192.0.2.3")).status).toBe(502);
  });
});
