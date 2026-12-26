import { useEffect, useRef, useState } from "preact/hooks";

/**
 * Eases a displayed number toward a moving target.
 *
 * Throughput samples arrive every ~150ms and are inherently bursty, so binding
 * a gauge straight to them makes it lurch. CSS transitions can't solve this
 * for an SVG arc (the `d` attribute isn't animatable), so instead we smooth
 * the *value* and redraw at frame rate — needle and arc then move together.
 *
 * The approach is exponential, not a fixed-duration tween: each frame closes a
 * proportion of the remaining distance, so a new target mid-flight is absorbed
 * without restarting an animation or overshooting.
 */
export function useAnimatedNumber(target: number, timeConstantMs = 220): number {
  const [display, setDisplay] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    let lastFrameAt = performance.now();

    const tick = (now: number) => {
      // Frame-rate independent: the fraction closed depends on elapsed time,
      // so the motion looks identical at 60Hz and 120Hz. The first frame's
      // timestamp can predate this effect, hence the floor of zero.
      const k = 1 - Math.exp(-Math.max(now - lastFrameAt, 0) / timeConstantMs);
      lastFrameAt = now;
      current.current += (target - current.current) * k;

      // Snap once the gap is imperceptible and stop, so an idle page costs no battery.
      if (Math.abs(target - current.current) < 0.005) current.current = target;
      else frame = requestAnimationFrame(tick);

      setDisplay(current.current);
    };

    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, timeConstantMs]);

  return display;
}
