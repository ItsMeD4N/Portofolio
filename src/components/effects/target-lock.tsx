"use client";

import { useEffect, useRef } from "react";
import { fxOn } from "@/lib/fx";

// HUD brackets that snap onto whatever can be clicked under the mouse.
export default function TargetLock() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fxOn() || !window.matchMedia("(pointer: fine)").matches) return;
    const box = ref.current!;
    let target: Element | null = null;

    const place = () => {
      if (!target?.isConnected) return void (box.style.opacity = "0");
      const r = target.getBoundingClientRect();
      box.style.opacity = "1";
      box.style.transform = `translate(${r.left - 6}px, ${r.top - 6}px)`;
      box.style.width = `${r.width + 12}px`;
      box.style.height = `${r.height + 12}px`;
    };
    const over = (e: PointerEvent) => {
      target = (e.target as Element).closest("a, button");
      place();
    };
    // cards marked data-spot get a light that follows the mouse (the look is in globals.css)
    const spot = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>("[data-spot]");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointerover", over);
    window.addEventListener("pointermove", spot, { passive: true });
    window.addEventListener("scroll", place, { passive: true });

    return () => {
      window.removeEventListener("pointerover", over);
      window.removeEventListener("pointermove", spot);
      window.removeEventListener("scroll", place);
    };
  }, []);

  return <div ref={ref} aria-hidden className="target-lock" />;
}
