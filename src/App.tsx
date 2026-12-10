import { useEffect, useRef, useState } from "react";
import { SafetyMatch } from "@/components/safety-match";

const INSTALL = "npx shadcn@latest add https://raw.githubusercontent.com/dhruxvsharma/safety-match/main/public/r/safety-match.json";

type Event = "ready" | "struck" | "fired" | "out";

const LINES: Record<Event, string> = {
  ready: "Strike a match across the box.",
  struck: "It's lit. Press while it burns.",
  fired: "Done. The action fired.",
  out: "It went out before you used it.",
};

export function App() {
  const [event, setEvent] = useState<Event>("ready");
  const [copied, setCopied] = useState(false);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  const resetRef = useRef<number | undefined>(undefined);

  // Each message settles back to the prompt after a while.
  const report = (next: Event) => {
    setEvent(next);
    window.clearTimeout(resetRef.current);
    if (next !== "struck") resetRef.current = window.setTimeout(() => setEvent("ready"), 3200);
  };
  useEffect(() => () => window.clearTimeout(resetRef.current), []);

  const copy = async () => {
    await navigator.clipboard.writeText(INSTALL);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-6 py-16">
      <header>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">Safety Match</h1>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            className="rounded-lg border border-line bg-well px-3 py-1.5 text-[13px] text-subtle transition-colors hover:text-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {dark ? "Light" : "Dark"}
          </button>
        </div>
        <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-muted">
          A safety match only strikes on its own box. This button only works once you've struck one on it. Strike a
          match across the strip, press while it burns, and the action fires as the strip goes up in flames.
        </p>
      </header>

      <section className="mt-14 flex flex-col items-center rounded-2xl border border-line [background:var(--stage)] px-6 py-24">
        <SafetyMatch onStrike={() => report("struck")} onBurnOut={() => report("out")} onClick={() => report("fired")}>
          Light
        </SafetyMatch>
        <p className="mt-16 h-5 text-sm text-subtle" aria-live="polite">
          {LINES[event]}
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-sm font-medium text-strong">Install</h2>
        <button
          type="button"
          onClick={copy}
          className="mt-3 flex w-full items-center gap-3 rounded-xl border border-line bg-well px-4 py-3 text-left font-mono text-[12.5px] text-code transition-colors hover:border-subtle/30 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <span className="min-w-0 flex-1 truncate">{INSTALL}</span>
          <span className="shrink-0 text-subtle">{copied ? "Copied" : "Copy"}</span>
        </button>
        <p className="mt-3 text-sm leading-relaxed text-subtle">
          Or copy <code className="text-code">src/components/safety-match.tsx</code> into your project and install{" "}
          <code className="text-code">motion clsx tailwind-merge</code>. Needs React 19 and Tailwind CSS v4.
        </p>
      </section>

      <footer className="mt-auto pt-16 text-sm text-faint">
        Made by{" "}
        <a className="text-muted hover:text-foreground" href="https://github.com/dhruxvsharma">
          Dhruv Sharma
        </a>
        . Source on{" "}
        <a className="text-muted hover:text-foreground" href="https://github.com/dhruxvsharma/safety-match">
          GitHub
        </a>
        , MIT licensed.
      </footer>
    </main>
  );
}
