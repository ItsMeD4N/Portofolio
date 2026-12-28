"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ0123456789{}<>=+*";

// `matrix` in the shell: six seconds of rain, or until a key or tap.
export default function Matrix() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    let rain: ReturnType<typeof setInterval> | undefined;
    let end: ReturnType<typeof setTimeout> | undefined;
    let arm: ReturnType<typeof setTimeout> | undefined;

    const stop = () => {
      clearInterval(rain);
      clearTimeout(end);
      clearTimeout(arm);
      cv.style.display = "none";
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
    };
    const start = () => {
      stop();
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
      cv.style.display = "block";
      const drops = Array.from({ length: Math.ceil(cv.width / 16) }, () => Math.random() * -40);
      rain = setInterval(() => {
        ctx.fillStyle = "rgba(0,0,0,0.12)";
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = "#fff";
        ctx.font = "16px monospace";
        drops.forEach((row, i) => {
          ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], i * 16, row * 16);
          drops[i] = row * 16 > cv.height && Math.random() > 0.96 ? 0 : row + 1;
        });
      }, 45);
      end = setTimeout(stop, 6000);
      // armed a moment later, or the Enter that started the rain would end it
      arm = setTimeout(() => {
        window.addEventListener("keydown", stop);
        window.addEventListener("pointerdown", stop);
      }, 200);
    };
    window.addEventListener("fx:matrix", start);

    return () => {
      stop();
      window.removeEventListener("fx:matrix", start);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="fixed inset-0 z-[95] hidden" />;
}
