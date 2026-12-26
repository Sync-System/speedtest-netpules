import { useEffect, useRef } from "preact/hooks";
import { useAnimatedNumber } from "../lib/useAnimatedNumber";
import { formatRate } from "../lib/format";

// In the drawing's own units, which are 400 to the gauge's width. The figures
// are part of the drawing, so everything scales together on any screen.
const CENTER = 200;
const RADIUS = 158;
const STROKE = 24;
const PROGRESS_RADIUS = 180;
const LABEL_RADIUS = 124;
const NEEDLE_LENGTH = 98; // stops short of the tick labels
// Ends 30° below horizontal: any lower and the needle crosses the figure
// underneath it at 0 and 1000.
const START_ANGLE = -210; // degrees
const SWEEP = 240; // degrees, clockwise
const TICK_VALUES = [0, 1, 5, 10, 25, 50, 100, 250, 500, 1000];
const MIN_MBPS = 0.5;
const MAX_MBPS = 1000;

function polar(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
}

function arcPath(startDeg: number, endDeg: number, radius: number) {
  const start = polar(startDeg, radius);
  const end = polar(endDeg, radius);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

/** Logarithmic, so 5 vs 10 Mbps is as visible as 500 vs 1000. */
function valueToAngle(mbps: number) {
  const clamped = Math.min(Math.max(mbps, MIN_MBPS), MAX_MBPS);
  const fraction = Math.log(clamped / MIN_MBPS) / Math.log(MAX_MBPS / MIN_MBPS);
  return START_ANGLE + fraction * SWEEP;
}

interface SpeedDialProps {
  value: number;
  /** What the figure in the middle is, e.g. "Download". */
  label: string;
  accent: string;
  /** idle: big GO. running: live figure. done: result plus "Test again". */
  mode: "idle" | "running" | "done";
  /** 0–1 completion of the current phase. */
  progress: number;
  status: string;
  onStart: () => void;
}

export function SpeedDial({ value, label, accent, mode, progress, status, onStart }: SpeedDialProps) {
  // The button disappears while a test runs, which drops keyboard focus back to
  // the top of the page. Give it back afterwards, unless it has moved elsewhere.
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wasRunning = useRef(false);
  useEffect(() => {
    if (wasRunning.current && mode !== "running" && document.activeElement === document.body) {
      buttonRef.current?.focus({ preventScroll: true });
    }
    wasRunning.current = mode === "running";
  }, [mode]);

  const animatedValue = useAnimatedNumber(mode === "idle" ? 0 : value);
  const animatedProgress = useAnimatedNumber(progress, 160);
  const valueAngle = valueToAngle(animatedValue);
  const progressEnd = START_ANGLE + Math.min(Math.max(animatedProgress, 0), 1) * SWEEP;
  const hasReading = mode !== "idle" && animatedValue > MIN_MBPS;

  return (
    <div className="gauge mx-auto w-full max-w-[26rem]">
      <div className="relative">
        {/* Decorative: the status below and the results beside it are real text. */}
        <svg viewBox="0 14 400 316" className="block w-full" text-anchor="middle" font-size="17" aria-hidden="true">
          <path
            d={arcPath(START_ANGLE, START_ANGLE + SWEEP, RADIUS)}
            fill="none"
            stroke="var(--muted)"
            stroke-width={STROKE}
            stroke-linecap="round"
          />
          {hasReading && (
            <path
              d={arcPath(START_ANGLE, valueAngle, RADIUS)}
              fill="none"
              stroke={accent}
              stroke-width={STROKE}
              stroke-linecap="round"
            />
          )}
          {mode === "running" && animatedProgress > 0.005 && (
            <path
              d={arcPath(START_ANGLE, progressEnd, PROGRESS_RADIUS)}
              fill="none"
              stroke={accent}
              stroke-width={3}
              stroke-linecap="round"
              opacity={0.6}
            />
          )}
          {TICK_VALUES.map((tick) => {
            const pos = polar(valueToAngle(tick), LABEL_RADIUS);
            return (
              <text key={tick} x={pos.x} y={pos.y} dy="0.35em" fill="var(--muted-foreground)" font-weight="500">
                {tick}
              </text>
            );
          })}
          {mode !== "idle" && (
            <>
              {/* Shares valueAngle with the arc, so the two can't disagree. No
                  CSS transition: the value is already eased. */}
              <g transform={`rotate(${valueAngle + 90} ${CENTER} ${CENTER})`}>
                <polygon
                  points={`${CENTER - 7},${CENTER} ${CENTER - 1.5},${CENTER - NEEDLE_LENGTH} ${CENTER + 1.5},${CENTER - NEEDLE_LENGTH} ${CENTER + 7},${CENTER}`}
                  fill="var(--foreground)"
                />
                <circle cx={CENTER} cy={CENTER} r={14} fill="var(--foreground)" />
                <circle cx={CENTER} cy={CENTER} r={6} fill={accent} />
              </g>
              <text x={CENTER} y={253} fill={accent} font-weight="600">
                {label}
              </text>
              {/* tabular-nums: this redraws every frame, and proportional
                  digits would make the figure shake sideways. */}
              <text
                x={CENTER}
                y={300}
                fill="var(--foreground)"
                font-size="50"
                font-weight="800"
                className="tabular-nums tracking-tight"
              >
                {formatRate(animatedValue)}
              </text>
              <text x={CENTER} y={323} fill="var(--muted-foreground)">
                Mbps
              </text>
            </>
          )}
        </svg>

        {/* Centred on the needle's pivot, 58.9% of the way down the drawing. */}
        {mode === "idle" && (
          <div className="absolute left-[30%] top-[58.9%] aspect-square w-2/5 -translate-y-1/2">
            <span
              aria-hidden="true"
              className="go-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-primary"
            />
            <button
              id="go"
              ref={buttonRef}
              onClick={onStart}
              aria-label="GO, start speed test"
              className="relative h-full w-full rounded-full bg-primary text-4xl font-extrabold text-primary-foreground transition-transform hover:scale-105 active:scale-95"
            >
              GO
            </button>
          </div>
        )}
      </div>

      <div className="flex h-13 items-center justify-center text-center">
        {mode === "done" && (
          <button
            ref={buttonRef}
            onClick={onStart}
            className="min-h-11 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground transition-transform hover:scale-105 active:scale-95"
          >
            Test again
          </button>
        )}
        {/* Announces phase changes only. The live figure is not announced: it
            changes every frame. */}
        <p
          aria-live="polite"
          className={mode === "done" ? "sr-only" : "text-[15px] font-medium leading-snug text-muted-foreground"}
        >
          {status}
        </p>
      </div>
    </div>
  );
}
