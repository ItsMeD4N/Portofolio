"use client";

import { useEffect, useState } from "react";
import { currentSection, fxOn, toggleFx } from "@/lib/fx";
import { cn } from "@/lib/utils";

const WINDOWS = [
  ["home", "home"],
  ["about-me", "about"],
  ["experiences", "experience"],
  ["projects", "projects"],
  ["contact", "contact"],
] as const;

// tmux-style status line: where you are, how far, what time, and the fx switch.
export default function StatusBar() {
  const [active, setActive] = useState<string>("home");
  const [percent, setPercent] = useState(0);
  const [time, setTime] = useState("");
  const [fx, setFx] = useState(true);

  useEffect(() => {
    setFx(fxOn());
    const track = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setPercent(max > 0 ? Math.round((window.scrollY / max) * 100) : 0);
      setActive(currentSection());
    };
    const clock = () => setTime(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    track();
    clock();
    const tick = setInterval(clock, 10_000);
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("resize", track);
    return () => {
      clearInterval(tick);
      window.removeEventListener("scroll", track);
      window.removeEventListener("resize", track);
    };
  }, []);

  return (
    <nav
      aria-label="Status bar"
      className="fixed inset-x-0 bottom-0 z-[70] flex h-7 items-center gap-4 border-t border-border bg-background px-3 text-[11px] text-muted-foreground"
    >
      <span className="hidden text-primary sm:inline">[0xItsMeDAN]</span>
      <ul className="flex min-w-0 flex-1 items-center gap-4">
        {WINDOWS.map(([id, label], i) => (
          <li key={id} className={cn(active !== id && "hidden md:block")}>
            <a
              href={id === "home" ? "#top" : `#${id}`}
              aria-current={active === id ? "location" : undefined}
              className={cn("hover:text-primary", active === id && "font-bold text-primary")}
            >
              {i}:{label}
              {active === id && "*"}
            </a>
          </li>
        ))}
      </ul>
      <span className="tabular-nums">{percent}%</span>
      <span className="hidden tabular-nums sm:inline">{time}</span>
      <button type="button" onClick={toggleFx} aria-pressed={fx} className="hover:text-primary">
        fx:{fx ? "on" : "off"}
      </button>
    </nav>
  );
}
