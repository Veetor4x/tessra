'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * Counts up to `to` once it scrolls into view. Starts at the final value (server render and
 * reduced motion show it as-is), only drops to 0 when the count-up actually begins, and a
 * safety timer always lands on the final value: it can never get stuck at 0.
 */
export function Ticker({ to, decimals = 2, prefix = '$', suffix = 'B' }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const DURATION = 1400;
    let raf = 0;
    let safety: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION);
        setValue(to * (1 - Math.pow(1 - t, 3)));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      setValue(0);
      raf = requestAnimationFrame(step);
      safety = setTimeout(() => setValue(to), DURATION + 400);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      if (safety) clearTimeout(safety);
    };
  }, [to]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}
