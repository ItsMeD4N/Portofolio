"use client";

import { useEffect, useRef } from "react";
import { afterBoot, fxOn } from "@/lib/fx";

const GLYPHS = "!<>-_/[]{}=+*^?#$%&01";

// Text that "decrypts" when it scrolls into view and again on hover.
export default function Decrypt({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!fxOn()) return;
    const el = ref.current!;
    const node = el.firstChild as Text; // write into React's own text node
    let raf = 0;
    let cancel = () => {};

    const run = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const tick = (now: number) => {
        const done = (now - start) / 600;
        node.data = [...text]
          .map((c, i) => (c === " " || i / text.length < done ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
          .join("");
        if (done < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      cancel = afterBoot(run);
    });
    seen.observe(el);
    // a clickable ancestor wins over the heading, so hovering a whole card replays it
    const host = el.closest("a, button") ?? el.closest("h3") ?? el;
    host.addEventListener("pointerenter", run);

    return () => {
      seen.disconnect();
      cancel();
      cancelAnimationFrame(raf);
      node.data = text;
      host.removeEventListener("pointerenter", run);
    };
  }, [text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden>
        {text}
      </span>
    </>
  );
}
