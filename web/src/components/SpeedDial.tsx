import { useEffect, useRef } from "react";
import { useAnimatedNumber } from "../lib/useAnimatedNumber";
import { formatRate } from "../lib/format";

const SIZE = 400;
const CENTER = SIZE / 2;
const RADIUS = 158;
const STROKE = 24;
const PROGRESS_RADIUS = 180;
const LABEL_RADIUS = 124;
const NEEDLE_LENGTH = 106; // stops short of the tick labels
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
    <div className="relative mx-auto mb-5 aspect-square w-full max-w-[21rem] sm:mb-0 sm:max-w-[26rem]">
      {/* Decorative: the reading, unit and phase are all real text below. */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path
          d={arcPath(START_ANGLE, START_ANGLE + SWEEP, RADIUS)}
          fill="none"
          stroke="var(--muted)"
          strokeWidth={STROKE}
          strokeLinecap="round"
        />
        {hasReading && (
          <path
            d={arcPath(START_ANGLE, valueAngle, RADIUS)}
            fill="none"
            stroke={accent}
            strokeWidth={STROKE}
            strokeLinecap="round"
          />
        )}
        {mode === "running" && animatedProgress > 0.005 && (
          <path
            d={arcPath(START_ANGLE, progressEnd, PROGRESS_RADIUS)}
            fill="none"
            stroke={accent}
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.6}
          />
        )}
        {TICK_VALUES.map((tick) => {
          const pos = polar(valueToAngle(tick), LABEL_RADIUS);
          return (
            <text
              key={tick}
              x={pos.x}
              y={pos.y}
              fill="var(--muted-foreground)"
              fontSize="13"
              fontWeight="500"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {tick}
            </text>
          );
        })}
        {/* Shares valueAngle with the arc, so the two can't disagree. No CSS
            transition: the value is already eased. */}
        {mode !== "idle" && (
          <g transform={`rotate(${valueAngle + 90} ${CENTER} ${CENTER})`}>
            <polygon
              points={`${CENTER - 7},${CENTER} ${CENTER - 1.5},${CENTER - NEEDLE_LENGTH} ${CENTER + 1.5},${CENTER - NEEDLE_LENGTH} ${CENTER + 7},${CENTER}`}
              fill="var(--foreground)"
            />
            <circle cx={CENTER} cy={CENTER} r={14} fill="var(--foreground)" />
            <circle cx={CENTER} cy={CENTER} r={6} fill={accent} />
          </g>
        )}
      </svg>

      {/* The figure sits in the gauge's open lower part, clear of the needle. */}
      <div
        className={`absolute inset-x-0 flex flex-col items-center text-center ${
          mode === "idle" ? "inset-y-0 justify-center" : "top-[60%]"
        }`}
      >
        {mode === "idle" ? (
          <div className="relative h-36 w-36">
            <span
              aria-hidden="true"
              className="go-pulse-ring pointer-events-none absolute inset-0 rounded-full bg-primary"
            />
            <button
              ref={buttonRef}
              onClick={onStart}
              aria-label="GO, start speed test"
              className="relative h-full w-full rounded-full bg-primary font-heading text-4xl font-extrabold text-primary-foreground transition-transform hover:scale-105 active:scale-95"
            >
              GO
            </button>
          </div>
        ) : (
          <>
            <span className="text-sm font-semibold leading-tight sm:text-[15px]" style={{ color: accent }}>
              {label}
            </span>
            {/* tabular-nums: this re-renders every frame, and proportional
                digits would make the figure shake sideways. */}
            <p className="font-heading text-[2.6rem] font-extrabold leading-none tracking-tight sm:text-[3.25rem] tabular-nums">
              {formatRate(animatedValue)}
            </p>
            <span className="text-sm leading-tight text-muted-foreground">Mbps</span>
          </>
        )}
      </div>

      <div className="absolute inset-x-0 -bottom-5 flex h-16 sm:bottom-0 flex-col items-center justify-end">
        {mode === "done" && (
          <button
            ref={buttonRef}
              onClick={onStart}
            className="mb-1 min-h-11 rounded-full bg-primary px-6 font-heading text-base font-bold text-primary-foreground transition-transform hover:scale-105 active:scale-95"
          >
            Test again
          </button>
        )}
        {/* Announces phase changes only. The live figure is not announced: it
            changes every frame. */}
        <p aria-live="polite" className={mode === "done" ? "sr-only" : "text-[15px] font-medium text-muted-foreground"}>
          {status}
        </p>
      </div>
    </div>
  );
}
