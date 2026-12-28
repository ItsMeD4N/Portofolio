// "fx" is the motion layer. On for everyone; the visitor can switch it off (status bar or `fx` in the shell).

/** Runs in <head>, before first paint. */
export const FX_BOOTSTRAP = `(function(){var d=document.documentElement,s=null,b=null;try{s=localStorage.getItem("fx");b=sessionStorage.getItem("booted")}catch(e){}if(s==="off")d.classList.add("fx-off");else if(!b)d.classList.add("booting")})()`;

export const fxOn = () => !document.documentElement.classList.contains("fx-off");

export function toggleFx() {
  localStorage.setItem("fx", fxOn() ? "off" : "on");
  sessionStorage.removeItem("booted"); // switching on replays the boot screen
  location.reload();
}

/** `sudo rm -rf /` in the shell: glitch, kernel panic (see globals.css), reboot. */
export function panic() {
  document.documentElement.classList.add("panic");
  sessionStorage.removeItem("booted");
  setTimeout(() => location.reload(), 3000);
}

/** Calls fn once the boot screen is gone, right away if there is none. Returns the cleanup. */
export function afterBoot(fn: () => void) {
  if (!document.documentElement.classList.contains("booting")) {
    fn();
    return () => {};
  }
  window.addEventListener("booted", fn, { once: true });
  return () => window.removeEventListener("booted", fn);
}

export const SECTION_IDS = ["home", "about-me", "experiences", "projects", "contact"] as const;

/** The last section whose top has passed the middle of the screen. */
export function currentSection() {
  let current: (typeof SECTION_IDS)[number] = SECTION_IDS[0];
  for (const id of SECTION_IDS) {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top !== undefined && top < window.innerHeight / 2) current = id;
  }
  return current;
}
