/** Significant figures scaled to magnitude — "9.2" is meaningful, "912.4" is
 * not, since the trailing digit is far below the measurement's real spread. */
export function formatRate(mbps: number): string {
  if (mbps >= 100) return mbps.toFixed(0);
  if (mbps >= 10) return mbps.toFixed(1);
  return mbps.toFixed(2);
}
