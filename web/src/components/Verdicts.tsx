import { useState } from "preact/hooks";
import { FAR_SERVER_PING_MS, getVerdicts, type Level, type Measured } from "../lib/verdict";
import { formatRate } from "../lib/format";
import { Icon, type IconName } from "./Icon";

const LEVEL: Record<Level, { text: string; icon: IconName; className: string }> = {
  good: { text: "Good", icon: "check", className: "bg-primary text-primary-foreground" },
  limited: { text: "Limited", icon: "minus", className: "bg-muted text-foreground" },
  poor: { text: "Poor", icon: "x", className: "bg-tertiary text-tertiary-foreground" },
};

export function Verdicts({ measured }: { measured: Measured }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = `Download ${formatRate(measured.downloadMbps)} Mbps, upload ${formatRate(measured.uploadMbps)} Mbps, ping ${measured.pingMs.toFixed(0)} ms (Speedtest4u, ${new Date().toLocaleString()})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked; the figures are still on screen to copy by hand */
    }
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 className="text-2xl font-bold">What this connection can handle</h2>
        <button
          onClick={copy}
          className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-[15px] font-semibold hover:bg-secondary"
        >
          <Icon name="copy" size={16} />
          <span aria-live="polite">{copied ? "Copied" : "Copy result"}</span>
        </button>
      </div>
      {measured.pingMs > FAR_SERVER_PING_MS && (
        <p className="mt-3 max-w-[70ch] rounded-xl bg-secondary px-4 py-3 text-[15px]">
          The test server took {measured.pingMs.toFixed(0)} ms to answer, so it is probably far from you. Your
          connection may be faster to nearby sites than this result shows.
        </p>
      )}
      <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {getVerdicts(measured).map(({ activity, level, note }) => (
          <li key={activity} className="flex items-start gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${LEVEL[level].className}`}>
              <Icon name={LEVEL[level].icon} size={18} weight={3} />
            </span>
            <span>
              <span className="block font-semibold">
                {activity}: {LEVEL[level].text.toLowerCase()}
              </span>
              <span className="block text-[15px] text-muted-foreground">{note}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
