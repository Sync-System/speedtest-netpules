import type { TestResult } from "../lib/speedTest";
import { formatRate } from "../lib/format";

export function History({ history }: { history: TestResult[] }) {
  return (
    <section id="history" className="scroll-mt-6">
      <h2 className="text-2xl font-bold">Recent tests</h2>
      {history.length === 0 ? (
        <p className="mt-2 text-[15px] text-muted-foreground">
          No tests yet. Your last 3 results are kept in this browser only.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums sm:text-base">
            <thead>
              <tr className="border-b border-border text-[13px] text-muted-foreground sm:text-sm">
                <th className="py-2 pr-2 font-medium">When</th>
                <th className="py-2 pr-2 font-medium">Download</th>
                <th className="py-2 pr-2 font-medium">Upload</th>
                <th className="py-2 font-medium">Ping</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.timestamp} className="border-b border-border">
                  <td className="py-3 pr-2 text-muted-foreground">
                    {new Date(entry.timestamp).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                  </td>
                  <td className="py-3 pr-2 font-semibold">{formatRate(entry.downloadMbps)}</td>
                  <td className="py-3 pr-2 font-semibold">{formatRate(entry.uploadMbps)}</td>
                  <td className="whitespace-nowrap py-3 font-semibold">{entry.pingMs.toFixed(0)} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {history.length > 0 && (
        <p className="mt-2 text-[13px] text-muted-foreground">Speeds in Mbps. Kept in this browser only.</p>
      )}
    </section>
  );
}
