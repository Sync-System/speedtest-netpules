import type { RateSummary, Stability } from "../lib/speedTest";
import { formatRate } from "../lib/format";
import { Icon, type IconName } from "./Icon";

const STABILITY_LABEL: Record<Stability, string> = {
  "very-stable": "very steady",
  stable: "steady",
  variable: "fluctuating",
  unstable: "unstable",
};

function rateDetail(summary: RateSummary) {
  // Hidden when too narrow to mean anything: "9.20–9.21" implies a precision
  // the measurement doesn't have.
  const spread = summary.highMbps - summary.lowMbps;
  const steadiness = STABILITY_LABEL[summary.stability];
  if (spread <= Math.max(summary.mbps * 0.04, 0.05)) return steadiness;
  return (
    <>
      {steadiness},{" "}
      <span className="whitespace-nowrap">
        {formatRate(summary.lowMbps)}–{formatRate(summary.highMbps)}
      </span>
    </>
  );
}

function Rate({
  icon,
  label,
  summary,
  accent,
}: {
  icon: IconName;
  label: string;
  summary: RateSummary | null;
  accent: string;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[15px] font-semibold" style={{ color: accent }}>
        <Icon name={icon} size={17} weight={2.75} />
        {label}
      </dt>
      <dd>
        <span
          className={`mr-0.5 text-4xl font-extrabold tracking-tight sm:text-5xl short:text-3xl ${summary ? "" : "text-border"}`}
        >
          {summary ? formatRate(summary.mbps) : "—"}
        </span>
        {/* Without this space the unit could not wrap below a long figure. */}{" "}
        <span className="text-[15px] text-muted-foreground">Mbps</span>
        <span className="block min-h-5 text-sm text-muted-foreground">{summary && rateDetail(summary)}</span>
      </dd>
    </div>
  );
}

export function Rates({ download, upload }: { download: RateSummary | null; upload: RateSummary | null }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-4">
      <Rate icon="arrowDown" label="Download" summary={download} accent="var(--primary)" />
      <Rate icon="arrowUp" label="Upload" summary={upload} accent="var(--tertiary)" />
    </dl>
  );
}

/**
 * 500 packets resolve to 0.2%, so "0.37%" would be inventing a digit, and a
 * lossless run is stated plainly as "None" rather than a decorative 0.00%.
 */
function formatLoss(ratio: number): { value: string; detail: string } {
  const pct = ratio * 100;
  if (pct <= 0) return { value: "None", detail: "no packets lost" };
  const value = `${pct.toFixed(1)}%`;
  if (pct < 1) return { value, detail: "slight loss" };
  if (pct < 2.5) return { value, detail: "calls may stutter" };
  return { value, detail: "poor for calls and games" };
}

function Delay({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd>
        <span className={`text-xl font-bold ${value === "—" ? "text-border" : ""}`}>{value}</span>
        <span className="block text-[13px] leading-snug text-muted-foreground">{detail}</span>
      </dd>
    </div>
  );
}

interface DelaysProps {
  pingMs: number | null;
  jitterMs: number | null;
  loadedPingMs: number | null;
  /** The probe ran while the link was full and got no reply at all — distinct
   * from loadedPingMs simply not being measured yet. */
  loadedPingFailed: boolean;
  /** Ratio 0–1, or null while probing / when the probe couldn't run. */
  packetLoss: number | null;
}

export function Delays({ pingMs, jitterMs, loadedPingMs, loadedPingFailed, packetLoss }: DelaysProps) {
  const ms = (value: number | null) => (value === null ? "—" : `${value.toFixed(0)} ms`);
  const added = pingMs !== null && loadedPingMs !== null ? loadedPingMs - pingMs : null;
  const loss = packetLoss === null ? null : formatLoss(packetLoss);

  return (
    <dl
      className={`grid gap-4 ${
        loss
          ? "grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] sm:grid-cols-4"
          : "grid-cols-[repeat(auto-fit,minmax(4.5rem,1fr))]"
      }`}
    >
      <Delay label="Ping" value={ms(pingMs)} detail="response time" />
      <Delay label="Jitter" value={ms(jitterMs)} detail="ping variation" />
      <Delay
        label="Ping under load"
        value={loadedPingFailed ? "Severe" : ms(loadedPingMs)}
        detail={
          loadedPingFailed
            ? "no reply while busy"
            : added === null
              ? "while downloading"
              : added > 1
                ? `+${added.toFixed(0)} ms when busy`
                : "no added delay"
        }
      />
      {/* Mounted only with a real answer: it arrives seconds after the test
          reads "complete", and often can't be measured at all. */}
      {loss && <Delay label="Packet loss" value={loss.value} detail={loss.detail} />}
    </dl>
  );
}
