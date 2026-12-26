import type { ClientInfo } from "../lib/speedTest";

function formatLocation(info: ClientInfo | null): string {
  if (!info) return "Detecting…";
  return [info.city, info.region, info.country].filter(Boolean).join(", ") || "Unknown";
}

/** Values wrap, never truncate: a shortened IP address is a wrong IP address. */
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-[15px] font-semibold">{value}</dd>
    </div>
  );
}

export function ConnectionInfo({ clientInfo, device }: { clientInfo: ClientInfo | null; device: string }) {
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))] gap-x-6 gap-y-4 border-y border-border py-5 sm:grid-cols-4">
      <Field label="Provider" value={clientInfo?.isp ?? "Detecting…"} />
      <Field label="Your IP address" value={clientInfo?.ip ?? "Detecting…"} />
      <Field label="Location (approximate)" value={formatLocation(clientInfo)} />
      <Field label="Device" value={device} />
    </dl>
  );
}
