"use client";

import { useEffect, useRef } from "react";
import { afterBoot, fxOn } from "@/lib/fx";

// Counts from zero to `value` the first time it is on screen.
export default function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!fxOn()) return;
    const el = ref.current!;
    const node = el.firstChild as Text;
    let raf = 0;
    let cancel = () => {};

    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min((now - start) / 1400, 1);
        node.data = `${Math.round(value * (1 - (1 - p) ** 3))}${suffix}`;
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      cancel = afterBoot(run);
    });
    seen.observe(el);

    return () => {
      seen.disconnect();
      cancel();
      cancelAnimationFrame(raf);
      node.data = `${value}${suffix}`;
    };
  }, [value, suffix]);

  return <span ref={ref}>{`${value}${suffix}`}</span>;
}
