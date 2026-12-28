"use client";

import { useEffect, useRef } from "react";
import { afterBoot, fxOn } from "@/lib/fx";

type Dot = { x: number; y: number; hx: number; hy: number; vx: number; vy: number };
const PAD = 60; // room around the text for particles to fly

// The heading assembles out of particles, and scatters away from the pointer.
export default function ParticleName({ text, className }: { text: string; className?: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!fxOn()) return;
    const h1 = title.current!;
    const host = h1.parentElement!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    let dots: Dot[] = [];
    let pointer: { x: number; y: number } | null = null;
    let raf = 0;
    let still = 0; // frames at rest with no pointer
    let w = 0;
    let h = 0;

    // sample the heading's own glyphs, so the particles land exactly on the letters
    const sample = () => {
      const box = h1.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.round(box.width + PAD * 2);
      h = Math.round(box.height + PAD * 2);
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const style = getComputedStyle(h1);
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.letterSpacing = style.letterSpacing;
      ctx.fillStyle = "#fff";
      const m = ctx.measureText(text);
      const line = parseFloat(style.lineHeight) || box.height;
      const baseline = PAD + (line - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      ctx.fillText(text, PAD, baseline);
      const pixels = ctx.getImageData(0, 0, cv.width, cv.height).data;
      dots = [];
      for (let y = 0; y < h; y += 3)
        for (let x = 0; x < w; x += 3)
          if (pixels[(Math.floor(y * dpr) * cv.width + Math.floor(x * dpr)) * 4 + 3] > 128)
            dots.push({ x, y, hx: x, hy: y, vx: 0, vy: 0 });
      ctx.clearRect(0, 0, w, h);
    };

    const rest = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      h1.style.opacity = "1";
      cv.style.opacity = "0";
    };

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      let moving = false;
      for (const d of dots) {
        if (pointer) {
          const dx = d.x - pointer.x;
          const dy = d.y - pointer.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 50) {
            const push = ((50 - dist) / 50) * 2.6;
            d.vx += (dx / dist) * push;
            d.vy += (dy / dist) * push;
          }
        }
        d.vx = (d.vx + (d.hx - d.x) * 0.045) * 0.83;
        d.vy = (d.vy + (d.hy - d.y) * 0.045) * 0.83;
        d.x += d.vx;
        d.y += d.vy;
        if (Math.abs(d.hx - d.x) + Math.abs(d.hy - d.y) > 0.6) moving = true;
        ctx.fillRect(d.x, d.y, 2.3, 2.3);
      }
      still = !pointer && !moving ? still + 1 : 0;
      if (still > 6) return rest();
      raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf) return;
      h1.style.opacity = "0";
      cv.style.opacity = "1";
      raf = requestAnimationFrame(frame);
    };

    let ready = false;
    let alive = true;
    let cancel = () => {};
    h1.style.opacity = "0";
    document.fonts.ready.then(() => {
      if (!alive) return;
      cancel = afterBoot(() => {
        sample();
        for (const d of dots) {
          d.x = Math.random() * w;
          d.y = Math.random() * h;
        }
        ready = true;
        wake();
      });
    });

    const move = (e: PointerEvent) => {
      if (!ready) return;
      const box = cv.getBoundingClientRect();
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
      wake();
    };
    const leave = () => (pointer = null);
    const resize = () => {
      if (!ready) return;
      rest();
      sample();
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    window.addEventListener("resize", resize);

    return () => {
      alive = false;
      cancel();
      rest();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", resize);
    };
  }, [text]);

  return (
    <div className="relative w-fit">
      <h1 ref={title} data-text={text} className={className}>
        {text}
      </h1>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute opacity-0" style={{ left: -PAD, top: -PAD }} />
    </div>
  );
}
