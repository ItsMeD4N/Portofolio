"use client";

import { useEffect, useRef, useState } from "react";

const LINES = [
  String.raw` ____    _    _   _
|  _ \  / \  | \ | |
| | | |/ _ \ |  \| |
| |_| / ___ \| |\  |
|____/_/   \_\_| \_|
`,
  "[    0.000000] itsmedan kernel 6.6.6-dan booting",
  "[    0.041337] cpu: curiosity x8    ram: coffee",
  "[  OK  ] mounted /home/dan/experience",
  "[  OK  ] mounted /home/dan/projects",
  "[  OK  ] started neural-link.service",
  "[  OK  ] started satu-cerita.service (600+ players)",
  "[  OK  ] reached target portfolio.target",
  "0xItsMeDAN login: visitor",
  "access granted.",
];

// Boot log, once per session. Any key or tap skips it.
export default function Boot() {
  const log = useRef<HTMLPreElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("booting")) return setDone(true);
    let i = 0;
    let leaving: ReturnType<typeof setTimeout> | undefined;
    log.current!.textContent = "";

    const finish = () => {
      if (leaving) return;
      clearInterval(typing);
      try {
        sessionStorage.setItem("booted", "1");
      } catch {
        // storage blocked: the boot screen just plays again next time
      }
      root.classList.add("boot-out");
      leaving = setTimeout(() => {
        root.classList.remove("booting", "boot-out");
        window.dispatchEvent(new Event("booted"));
        setDone(true);
      }, 380);
    };
    const typing = setInterval(() => {
      if (i === LINES.length) return finish();
      log.current!.textContent += LINES[i++] + "\n";
    }, 130);
    window.addEventListener("keydown", finish);
    window.addEventListener("pointerdown", finish);
    window.addEventListener("wheel", finish, { passive: true });

    return () => {
      clearInterval(typing);
      clearTimeout(leaving);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("wheel", finish);
    };
  }, []);

  if (done) return null;
  return (
    <div aria-hidden className="boot">
      <pre ref={log} className="cursor whitespace-pre-wrap p-6 font-mono text-xs leading-relaxed md:p-10 md:text-sm" />
    </div>
  );
}
