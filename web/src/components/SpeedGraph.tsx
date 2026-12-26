import { WARMUP_FRACTION } from "../lib/speedTest";
import type { TracePoint } from "../lib/useSpeedTest";

const WIDTH = 600;
const HEIGHT = 160;
const SCALE_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
const PHASES = [
  { phase: "download", color: "var(--primary)", offset: 0 },
  { phase: "upload", color: "var(--tertiary)", offset: WIDTH / 2 },
] as const;

/** Speed over the course of the test: download on the left half, upload on the right. */
export function SpeedGraph({ trace }: { trace: TracePoint[] }) {
  const peak = Math.max(0, ...trace.map((point) => point.mbps));
  const top = SCALE_STEPS.find((step) => step >= peak * 1.05) ?? Math.ceil(peak);
  const y = (mbps: number) => HEIGHT - (mbps / top) * HEIGHT;

  return (
    <figure>
      <div className="relative h-36 overflow-hidden rounded-xl bg-secondary sm:h-44 short:h-20">
        {/* Decorative: the figures beside it state the results as text. */}
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {PHASES.map(({ phase, color, offset }) => {
            const points = trace
              .filter((point) => point.phase === phase)
              .map((point) => `${offset + (point.fraction * WIDTH) / 2},${y(point.mbps)}`);
            return (
              <g key={phase}>
                <rect
                  x={offset}
                  width={(WARMUP_FRACTION * WIDTH) / 2}
                  height={HEIGHT}
                  fill="var(--muted)"
                  opacity={0.6}
                />
                {points.length > 1 && (
                  <>
                    <polygon
                      points={`${points[0].split(",")[0]},${HEIGHT} ${points.join(" ")} ${points[points.length - 1].split(",")[0]},${HEIGHT}`}
                      fill={color}
                      opacity={0.22}
                    />
                    <polyline
                      points={points.join(" ")}
                      fill="none"
                      stroke={color}
                      stroke-width={3}
                      stroke-linejoin="round"
                      vector-effect="non-scaling-stroke"
                    />
                  </>
                )}
              </g>
            );
          })}
        </svg>
        {trace.length > 0 && (
          <span className="absolute right-3 top-2 text-[13px] text-muted-foreground tabular-nums">{top} Mbps</span>
        )}
        {trace.length === 0 && (
          <span className="absolute inset-0 flex items-center justify-center px-6 text-center text-[15px] text-muted-foreground">
            Your speed is drawn here during the test
          </span>
        )}
      </div>
      <figcaption className="mt-2 text-[13px] text-muted-foreground">
        Shaded parts are warm-up, not counted.
      </figcaption>
    </figure>
  );
}
