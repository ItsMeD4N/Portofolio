"use client";

import { useEffect, useRef } from "react";
import { afterBoot, fxOn } from "@/lib/fx";
import CountUp from "./count-up";

const PITCH = 10;

// One dot per concurrent player; they "log in" when the card scrolls into view.
export default function PlayerGrid({ count }: { count: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const order = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - 0.5);
    let online = fxOn() ? 0 : count;
    let cols = 1;
    let hover: { x: number; y: number } | null = null;
    let raf = 0;
    let cancel = () => {};

    const draw = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#fff";
      for (let i = 0; i < count; i++) {
        const x = (i % cols) * PITCH + PITCH / 2;
        const y = Math.floor(i / cols) * PITCH + PITCH / 2;
        const near = hover ? Math.max(0, 1 - Math.hypot(x - hover.x, y - hover.y) / 45) : 0;
        const size = 4 + near * 5;
        ctx.globalAlpha = order[i] < online ? 0.75 + near * 0.25 : 0.12;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    };

    const fit = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      cols = Math.max(1, Math.floor(cv.clientWidth / PITCH));
      const height = Math.ceil(count / cols) * PITCH;
      cv.style.height = `${height}px`;
      cv.width = cv.clientWidth * dpr;
      cv.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    });
    fit.observe(cv);

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (online === count) return;
      cancel = afterBoot(() => {
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / 2000, 1);
          online = Math.round(count * (1 - (1 - p) ** 2));
          draw();
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      });
    });
    seen.observe(cv);

    const move = (e: PointerEvent) => {
      if (!fxOn()) return;
      hover = { x: e.offsetX, y: e.offsetY };
      draw();
    };
    const leave = () => {
      hover = null;
      draw();
    };
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerleave", leave);

    return () => {
      fit.disconnect();
      seen.disconnect();
      cancel();
      cancelAnimationFrame(raf);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerleave", leave);
    };
  }, [count]);

  return (
    <div className="not-prose my-5 space-y-2">
      <canvas ref={ref} aria-hidden className="block w-full" />
      <p className="text-sm text-muted-foreground">
        <span className="font-bold text-primary">
          <CountUp value={count} suffix="+" />
        </span>{" "}
        players
      </p>
    </div>
  );
}
