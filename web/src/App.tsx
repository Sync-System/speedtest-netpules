import { ClassicHeader } from "./components/ClassicHeader";
import { SpeedDial } from "./components/SpeedDial";
import { SpeedGraph } from "./components/SpeedGraph";
import { ConnectionInfo } from "./components/ConnectionInfo";
import { Delays, Rates } from "./components/ResultsRow";
import { Verdicts } from "./components/Verdicts";
import { History } from "./components/History";
import { Faq, Footer } from "./components/Footer";
import { AdSlot } from "./components/AdSlot";
import { useSpeedTest, type Failure } from "./lib/useSpeedTest";

const STATUS_TEXT: Record<string, string> = {
  idle: "Takes about 20 seconds",
  ping: "Measuring ping…",
  download: "Testing download…",
  upload: "Testing upload…",
  done: "Test complete",
};

const FAILED_TEXT: Record<Failure, string> = {
  ping: "Can't reach the test server. Try again.",
  download: "Download test failed. Try again.",
  upload: "Upload test failed. Try again.",
  interrupted: "The test was interrupted. Keep this page open and try again.",
};

function App() {
  const t = useSpeedTest();
  const uploading = t.phase === "upload";
  const mode = t.phase === "idle" ? "idle" : t.phase === "done" ? "done" : "running";

  return (
    <div id="top" className="flex min-h-screen w-full flex-col bg-background">
      <ClassicHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-5 pb-12 pt-2 sm:px-8 lg:pt-6 short:pt-0">
        <h1 className="sr-only">Free Internet Speed Test — Download, Upload, Ping & Jitter</h1>

        {/* Every figure has its place from the start, so nothing on the page
            moves when a test begins or finishes. */}
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14 short:grid-cols-2 short:items-start short:gap-6">
          <SpeedDial
            mode={mode}
            value={uploading ? t.uploadMbps : t.downloadMbps}
            label={uploading ? "Upload" : "Download"}
            accent={uploading ? "var(--tertiary)" : "var(--primary)"}
            progress={uploading ? t.uploadFraction : t.phase === "download" ? t.downloadFraction : 0}
            status={t.failure ? FAILED_TEXT[t.failure] : STATUS_TEXT[t.phase]}
            onStart={t.runTest}
          />
          <div className="flex min-w-0 flex-col gap-6 short:gap-3">
            <Rates download={t.downloadFinal} upload={t.uploadFinal} />
            <SpeedGraph trace={t.trace} />
            <Delays
              pingMs={t.pingMs}
              jitterMs={t.jitterMs}
              loadedPingMs={t.loadedPingMs}
              loadedPingFailed={t.loadedPingFailed}
              packetLoss={t.packetLoss}
            />
          </div>
        </div>

        <ConnectionInfo clientInfo={t.clientInfo} device={t.device} />

        {t.phase === "done" && t.downloadFinal && t.uploadFinal && t.pingMs !== null && t.jitterMs !== null && (
          <Verdicts
            measured={{
              downloadMbps: t.downloadFinal.mbps,
              uploadMbps: t.uploadFinal.mbps,
              pingMs: t.pingMs,
              jitterMs: t.jitterMs,
              loadedPingMs: t.loadedPingMs,
              loadedPingFailed: t.loadedPingFailed,
            }}
          />
        )}

        <AdSlot format="rectangle" downloadMbps={t.downloadFinal?.mbps ?? null} />
        <History history={t.history} />
        <AdSlot format="leaderboard" />
        <Faq />
      </main>

      <Footer />
    </div>
  );
}

export default App;
