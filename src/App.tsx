import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { PikaIcon, type IconSvgElement } from "@pikaicons/react";
import {
  ArrowUpIcon,
  CheckTickCircleIcon,
  CopyIcon,
  ExternalLinkSquareIcon,
  EyeOffIcon,
  GithubIcon,
  KeyboardWirelessIcon,
  LinkSlantIcon,
  LinkedinIcon,
  MoonIcon,
  PencilScaleIcon,
  RefreshIcon,
  SpeakerOnIcon,
  SunIcon,
  ThreeDObjectCubeIcon,
  XComIcon,
} from "@pikaicons/core-free";
import { SafetyMatch } from "@/components/safety-match";
import { cn } from "@/lib/utils";

const REPO = "https://github.com/dhruxvsharma/safety-match";
const REGISTRY = "https://raw.githubusercontent.com/dhruxvsharma/safety-match/main/public/r/safety-match.json";
const X = "https://x.com/Dhruxvsharma";
const LINKEDIN = "https://www.linkedin.com/in/dhruxvsharma/";

/* ------------------------------------------------------------------ hooks */

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const apply = (next: boolean) => {
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  /** The new theme spreads out in a circle from where you clicked. */
  const toggle = (e: MouseEvent) => {
    const next = !dark;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || still) return apply(next);
    const x = e.clientX;
    const y = e.clientY;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(() => flushSync(() => apply(next)));
    t.ready.then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 520, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    );
  };
  return [dark, toggle] as const;
}

function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return match;
}

function useStored<T extends string>(key: string, initial: T, allowed: readonly T[]) {
  const [value, setValue] = useState<T>(() => {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : initial;
  });
  const set = (v: T) => {
    setValue(v);
    localStorage.setItem(key, v);
  };
  return [value, set] as const;
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };
  return [copied, copy] as const;
}

/** Which section is in view, for the header. */
function useActive(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        setActive(ids.find((id) => seen.get(id)) ?? null);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [ids]);
  return active;
}

/* ------------------------------------------------------------------ icons */

function Icon({ icon, size = 14, className }: { icon: IconSvgElement; size?: number; className?: string }) {
  return <PikaIcon icon={icon} size={size} strokeWidth={1.75} className={cn("shrink-0", className)} />;
}

/** An icon in a small square, the way facts are marked down the page. */
function IconBox({ icon, className }: { icon: IconSvgElement; className?: string }) {
  return (
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-[7px] border border-line bg-field text-subtle transition-colors duration-300", className)}>
      <Icon icon={icon} size={14} />
    </span>
  );
}

/* ------------------------------------------------------------ the matches */

/** The page's mark: a match that catches when one is struck on the box, and goes out with it. */
function MatchMark({ lit, className }: { lit: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 14 34" className={cn("inline-block w-auto rotate-[14deg] overflow-visible", className)}>
      <rect x="5.6" y="10" width="2.8" height="23" rx="0.9" className="fill-[#d6b58a] dark:fill-[#b3936a]" />
      <rect x="5.6" y="10" width="1.1" height="23" rx="0.5" fill="#fff" opacity="0.3" />
      <ellipse cx="7" cy="9.6" rx="2.9" ry="3.6" className={cn("transition-[fill] duration-700", lit ? "fill-[#3a1a12]" : "fill-[#9a3322]")} />
      <g
        style={{ transformOrigin: "7px 10px", opacity: lit ? 1 : 0, transform: lit ? "scale(1)" : "scale(0.2)" }}
        className="transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
      >
        <g className="flicker" style={{ transformOrigin: "7px 10px", animation: lit ? "flicker 0.9s ease-in-out infinite" : "none" }}>
          <path d="M7 -4C9.9 .8 10.7 4.1 10.2 6.6 9.7 9 8.4 10.3 7 10.3S4.3 9 3.8 6.6C3.3 4.1 4.1 .8 7 -4Z" fill="#ff9a38" />
          <path d="M7 1.2C8.6 3.7 8.9 5.6 8.6 7 8.3 8.4 7.7 9.2 7 9.2S5.7 8.4 5.4 7C5.1 5.6 5.4 3.7 7 1.2Z" fill="#fff0c4" />
        </g>
      </g>
    </svg>
  );
}

function Spent({ angle = 0, className }: { angle?: number; className?: string }) {
  return (
    <span className={cn("inline-block animate-[drop_480ms_cubic-bezier(0.16,1,0.3,1)]", className)} style={{ rotate: `${angle}deg` }}>
      <svg aria-hidden viewBox="0 0 4 16" className="block h-[14px] w-[4px] overflow-visible">
        <rect x="1.15" y="3" width="1.7" height="13" rx="0.6" className="fill-[#d6b58a] dark:fill-[#a3855d]" />
        <ellipse cx="2" cy="3" rx="1.7" ry="2.3" className="fill-[#211b18] dark:fill-[#050403]" />
      </svg>
    </span>
  );
}

/** Matches struck this visit, counted the way you would on a table: in fives. */
function Tally({ count }: { count: number }) {
  const shown = Math.min(count, 15);
  const groups = Array.from({ length: Math.ceil(shown / 5) }, (_, g) => Math.min(5, shown - g * 5));
  return (
    <span aria-hidden className="inline-flex h-4 items-end gap-2">
      {groups.map((n, g) => (
        <span key={g} className="relative inline-flex items-end gap-[2.5px]">
          {Array.from({ length: Math.min(n, 4) }, (_, i) => (
            <Spent key={i} angle={[-4, 2, -1, 4][i]} />
          ))}
          {n === 5 ? <Spent angle={62} className="absolute bottom-0 left-[8px]" /> : null}
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ frame */

/** A full-width row: hairline below, the column's rails on either side. */
function Row({ children, className, inner, label }: { children?: ReactNode; className?: string; inner?: string; label?: string }) {
  return (
    <div aria-label={label} role={label ? "region" : undefined} className={cn("border-b border-line", className)}>
      <div className={cn("mx-auto max-w-[768px] border-x border-line", inner)}>{children}</div>
    </div>
  );
}

/** The band between sections: a strip of striker grit. */
const Band = () => <Row className="grit" inner="h-6" />;

function Section({ id, title, note, aside, children }: { id: string; title: string; note?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <Row inner="flex h-12 items-center justify-between gap-4 px-5 sm:px-6">
        <div className="group flex min-w-0 items-baseline gap-2.5">
          <h2 id={`${id}-title`} className="text-[15px] font-semibold tracking-[-0.02em]">
            {title}
          </h2>
          {note ? <span className="truncate font-mono text-[11.5px] text-subtle max-sm:hidden">{note}</span> : null}
          <a
            href={`#${id}`}
            aria-label={`Link to ${title}`}
            className="self-center text-faint opacity-0 transition-opacity group-hover:opacity-100 hover:text-subtle focus-visible:opacity-100"
          >
            <Icon icon={LinkSlantIcon} size={13} />
          </a>
        </div>
        {aside}
      </Row>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ parts */

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, copy] = useCopy();
  return (
    <button
      type="button"
      onClick={() => copy(text)}
      aria-label={copied ? "Copied" : label}
      className="grid size-7 shrink-0 place-items-center rounded-md text-subtle transition-[color,background-color,scale] hover:bg-well hover:text-foreground active:scale-95"
    >
      <span key={String(copied)} className="grid animate-[swap-in_220ms_cubic-bezier(0.16,1,0.3,1)]">
        <Icon icon={copied ? CheckTickCircleIcon : CopyIcon} size={14} className={copied ? "text-foreground" : ""} />
      </span>
    </button>
  );
}

function Command({ text }: { text: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-lg border border-line bg-field py-1 pr-1 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-muted">
        <span className="text-faint select-none">$ </span>
        {text}
      </code>
      <CopyButton text={text} label="Copy command" />
    </div>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[8px] bg-well p-[2px]">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-6 rounded-[6px] px-2.5 text-[12.5px] font-medium transition-[color,background-color,box-shadow] duration-150",
            o.value === value
              ? "bg-[var(--segment)] text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_0.5px_rgb(0_0_0/0.06)]"
              : "text-subtle hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-[18px] w-[30px] rounded-full transition-colors duration-200",
        checked ? "bg-foreground" : "bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)]",
      )}
    >
      <span
        className={cn(
          "absolute top-[2px] size-[14px] rounded-full bg-background shadow-[0_1px_2px_rgb(0_0_0/0.18)] transition-[left] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
          checked ? "left-[14px]" : "left-[2px]",
        )}
      />
    </button>
  );
}

/** A note written in the margin, with an arrow drawn to what it means. */
function Note({ children, arrow, className, style }: { children: ReactNode; arrow: string; className?: string; style?: CSSProperties }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute hidden text-subtle md:block", className)} style={style}>
      <p className="font-hand text-[18px] leading-[17px] font-medium whitespace-pre">{children}</p>
      <svg viewBox="0 0 60 40" className="mt-1 h-10 w-[60px] overflow-visible" fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round">
        <path d={arrow} />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------- hero */

type Status = "ready" | "lit" | "fired" | "out";

const LINE: Record<Status, string> = {
  ready: "Ready to strike",
  lit: "Lit. Press while it burns",
  fired: "Deployed. The box turns over",
  out: "Went out. Strike another",
};

/** A measure drawn beside the box, the way a drawing gives its sizes. */
function Dimension({ axis, length, label }: { axis: "x" | "y"; length: number; label: string }) {
  const x = axis === "x";
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute flex items-center text-faint", x ? "-top-10 left-0 h-[7px]" : "top-0 -left-10 w-[7px] flex-col")}
      style={x ? { width: length } : { height: length }}
    >
      <span className={cn("shrink-0 bg-current", x ? "h-full w-px" : "h-px w-full")} />
      <span className={cn("flex-1 bg-current opacity-70", x ? "h-px" : "w-px")} />
      <span className={cn("font-mono text-[10px] leading-none text-subtle", x ? "px-1.5" : "rotate-180 py-1.5 [writing-mode:vertical-rl]")}>{label}</span>
      <span className={cn("flex-1 bg-current opacity-70", x ? "h-px" : "w-px")} />
      <span className={cn("shrink-0 bg-current", x ? "h-full w-px" : "h-px w-full")} />
    </div>
  );
}

/**
 * Printer's crop marks at the box's four corners, standing off it a little, the way a specimen
 * is marked on a proof.
 */
function CropMarks() {
  const corner = "absolute size-[18px] border-[color:var(--faint)]";
  return (
    <div aria-hidden className="pointer-events-none absolute -inset-[26px]">
      <span className={cn(corner, "top-0 left-0")}>
        <span className="absolute top-[26px] left-0 h-px w-[18px] bg-current" />
        <span className="absolute top-0 left-[26px] h-[18px] w-px bg-current" />
      </span>
      <span className={cn(corner, "top-0 right-0")}>
        <span className="absolute top-[26px] right-0 h-px w-[18px] bg-current" />
        <span className="absolute top-0 right-[26px] h-[18px] w-px bg-current" />
      </span>
      <span className={cn(corner, "bottom-0 left-0")}>
        <span className="absolute bottom-[26px] left-0 h-px w-[18px] bg-current" />
        <span className="absolute bottom-0 left-[26px] h-[18px] w-px bg-current" />
      </span>
      <span className={cn(corner, "right-0 bottom-0")}>
        <span className="absolute right-0 bottom-[26px] h-px w-[18px] bg-current" />
        <span className="absolute right-[26px] bottom-0 h-[18px] w-px bg-current" />
      </span>
    </div>
  );
}

function Stage({ status, report }: { status: Status; report: (s: Status) => void }) {
  const warm = status === "lit" || status === "fired";
  return (
    <Row label="Safety Match, live" inner="relative grid h-[320px] place-items-center overflow-hidden sm:h-[344px]">
      {/* The sand: a patch of fine grit, like a striker strip, feathered into the page. */}
      <div
        aria-hidden
        className="absolute inset-x-0 inset-y-4"
        style={{
          background: "var(--patch)",
          maskImage: "radial-gradient(closest-side, #000 36%, rgb(0 0 0 / 0.55) 66%, transparent)",
          WebkitMaskImage: "radial-gradient(closest-side, #000 36%, rgb(0 0 0 / 0.55) 66%, transparent)",
        }}
      >
        <svg className="absolute inset-0 size-full" style={{ opacity: "var(--patch-grain)" }}>
          <filter id="grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="11" stitchTiles="stitch" />
            <feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.15  0 0 0 1.4 -0.45" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity ease-out"
        style={{
          opacity: warm ? 1 : 0,
          transitionDuration: warm ? "600ms" : "1600ms",
          background: "radial-gradient(closest-side, var(--fire), transparent)",
        }}
      />

      <Note className="top-10 left-9 -rotate-[5deg]" arrow="M6 2 C 10 22, 26 32, 52 34 M44 29 L52 34 L45 39">
        {"drag fast across\nthe strip"}
      </Note>
      <Note className="right-9 bottom-7 rotate-[4deg] flex-col-reverse items-end text-right md:flex" arrow="M54 36 C 46 18, 30 8, 8 6 M15 1 L8 6 L15 11">
        {"or Tab to it\nand press Enter"}
      </Note>

      <div className="relative text-faint">
        <CropMarks />
        <Dimension axis="x" length={256} label="256" />
        <Dimension axis="y" length={48} label="48" />
        <SafetyMatch onStrike={() => report("lit")} onBurnOut={() => report("out")} onClick={() => report("fired")}>
          Deploy
        </SafetyMatch>
      </div>
    </Row>
  );
}

function Title({ status }: { status: Status }) {
  return (
    <Row inner="flex flex-col gap-4 px-5 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
      <div>
        <h1 className="text-[28px] leading-none font-semibold tracking-[-0.04em]">Safety Match</h1>
        <p className="mt-2.5 text-muted">A React button you have to strike before it works.</p>
      </div>
      <p
        aria-live="polite"
        className="flex h-7 shrink-0 items-center gap-2 self-start rounded-full border border-line bg-field pr-3 pl-2.5 text-[12.5px] font-medium sm:self-auto"
      >
        <span
          className={cn(
            "size-[7px] rounded-full transition-colors duration-300",
            status === "lit" ? "animate-[pulse-ember_1.4s_ease-in-out_infinite] bg-ember" : status === "fired" ? "bg-foreground" : "bg-faint",
          )}
        />
        {LINE[status]}
      </p>
    </Row>
  );
}

/** The small print on the box: what it is, set with dot leaders. One line counts your strikes. */
function Spec({ struck, lit }: { struck: number; lit: boolean }) {
  const rows: [string, ReactNode][] = [
    ["Size", "256 × 48"],
    ["Burns for", "8 s, then goes out"],
    ["Ships as", "one file, shadcn registry"],
    ["Sound", "Web Audio, made as it plays"],
    ["Built with", "React 19 · Tailwind v4"],
    [
      "Struck here",
      struck === 0 ? (
        <span className="text-subtle">none yet</span>
      ) : (
        <span className="flex items-center gap-2.5">
          <span className="tabular-nums">{struck}</span>
          <Tally count={struck} />
        </span>
      ),
    ],
  ];
  return (
    <Row label="Specification" inner="px-5 py-3 sm:px-6">
      <dl className="grid gap-x-12 sm:grid-cols-2">
        {rows.map(([k, v], i) => (
          <div key={k} className="flex h-9 items-center gap-3 font-mono text-[12.5px]">
            <dt className={cn("shrink-0 transition-colors duration-300", i === rows.length - 1 && lit ? "text-ember" : "text-subtle")}>{k}</dt>
            <span aria-hidden className="h-[2px] min-w-4 flex-1 translate-y-[3px] bg-[radial-gradient(circle,var(--faint)_0.8px,transparent_1.1px)] bg-[length:6px_2px] bg-repeat-x" />
            <dd className="shrink-0">{v}</dd>
          </div>
        ))}
      </dl>
    </Row>
  );
}

/* ------------------------------------------------------------------ install */

const MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const;
type Manager = (typeof MANAGERS)[number];
const RUN: Record<Manager, string> = { pnpm: "pnpm dlx", npm: "npx", yarn: "yarn dlx", bun: "bunx --bun" };
const ADD: Record<Manager, string> = { pnpm: "pnpm add", npm: "npm install", yarn: "yarn add", bun: "bun add" };

function Install() {
  const [route, setRoute] = useStored<"cli" | "manual">("install-route", "cli", ["cli", "manual"]);
  const [pm, setPm] = useStored<Manager>("package-manager", "pnpm", MANAGERS);
  return (
    <Section
      id="install"
      title="Install"
      note="shadcn, or by hand"
      aside={
        <Segmented
          label="How to install"
          value={route}
          onChange={setRoute}
          options={[
            { value: "cli", label: "CLI" },
            { value: "manual", label: "Manual" },
          ]}
        />
      }
    >
      <Row inner="px-5 pt-3 pb-5 sm:px-6">
        <div className="mb-3 flex items-center gap-1 border-b border-line" role="radiogroup" aria-label="Package manager">
          {MANAGERS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={pm === m}
              onClick={() => setPm(m)}
              className={cn("relative h-8 px-2 font-mono text-[12px] transition-colors", pm === m ? "text-foreground" : "text-subtle hover:text-foreground")}
            >
              {m}
              <span className={cn("absolute inset-x-1.5 -bottom-px h-px bg-foreground transition-opacity duration-200", pm === m ? "opacity-100" : "opacity-0")} />
            </button>
          ))}
        </div>
        {route === "cli" ? (
          <div className="grid grid-cols-1 gap-2.5">
            <Command text={`${RUN[pm]} shadcn@latest add ${REGISTRY}`} />
            <p className="text-[13px] text-subtle">Adds the component to your project and installs what it needs.</p>
          </div>
        ) : (
          <ol className="grid grid-cols-1 gap-3.5">
            <li className="grid grid-cols-[22px_minmax(0,1fr)] gap-y-2">
              <span className="font-mono text-[12px] leading-[22px] text-subtle">1</span>
              <span>Add its dependencies</span>
              <span />
              <Command text={`${ADD[pm]} motion clsx tailwind-merge`} />
            </li>
            <li className="grid grid-cols-[22px_minmax(0,1fr)]">
              <span className="font-mono text-[12px] leading-[22px] text-subtle">2</span>
              <span>
                Copy{" "}
                <a
                  href={`${REPO}/blob/main/src/components/safety-match.tsx`}
                  className="inline-flex items-center gap-1 font-mono text-[12.5px] underline decoration-line underline-offset-4 hover:decoration-current"
                >
                  safety-match.tsx
                  <Icon icon={ExternalLinkSquareIcon} size={12} className="text-subtle" />
                </a>{" "}
                into <span className="font-mono text-[12.5px] text-muted">components/</span>
              </span>
            </li>
            <li className="grid grid-cols-[22px_minmax(0,1fr)]">
              <span className="font-mono text-[12px] leading-[22px] text-subtle">3</span>
              <span>
                Keep shadcn's <span className="font-mono text-[12.5px] text-muted">cn</span> helper in{" "}
                <span className="font-mono text-[12.5px] text-muted">lib/utils</span>
              </span>
            </li>
          </ol>
        )}
      </Row>
    </Section>
  );
}

/* -------------------------------------------------------------- playground */

const WIDTHS = [
  { value: 256, label: "256", className: "" },
  { value: 320, label: "320", className: "w-80" },
  { value: 384, label: "384", className: "w-96" },
] as const;
type Width = (typeof WIDTHS)[number]["value"];
type Logged = { id: number; name: "onStrike" | "onBurnOut" | "onClick"; at: number };
const DEFAULTS = { label: "Deploy", burn: 8, width: 256 as Width, sound: true, disabled: false };

function Measure({ width }: { width: number }) {
  const ticks = Math.floor(width / 8);
  return (
    <div aria-hidden className="mt-3 text-faint" style={{ width }}>
      <svg width={width} height={6} className="block overflow-visible">
        {Array.from({ length: ticks + 1 }, (_, i) => (
          <line key={i} x1={i * 8 + 0.5} x2={i * 8 + 0.5} y1={0} y2={i % 4 === 0 ? 6 : 3} stroke="currentColor" strokeOpacity={i % 4 === 0 ? 1 : 0.6} />
        ))}
      </svg>
      <span className="mt-1 block text-center font-mono text-[10px] text-subtle">{width}px</span>
    </div>
  );
}

function Control({ label, htmlFor, value, children }: { label: string; htmlFor?: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-12 items-center justify-between gap-3 border-line px-5 sm:px-6">
      <label htmlFor={htmlFor} className="text-[13px] text-subtle">
        {label}
        {value !== undefined ? <span className="ml-1.5 font-mono text-[12px] text-foreground tabular-nums">{value}</span> : null}
      </label>
      {children}
    </div>
  );
}

function Playground({ dark }: { dark: boolean }) {
  const [label, setLabel] = useState(DEFAULTS.label);
  const [burn, setBurn] = useState(DEFAULTS.burn);
  const [width, setWidth] = useState<Width>(DEFAULTS.width);
  const [sound, setSound] = useState(DEFAULTS.sound);
  const [disabled, setDisabled] = useState(DEFAULTS.disabled);
  const [box, setBox] = useState<"light" | "dark" | null>(null);
  const [log, setLog] = useState<Logged[]>([]);
  const [spin, setSpin] = useState(0);
  const start = useRef(performance.now());
  const next = useRef(0);
  const wide = useMedia("(min-width: 480px)");
  useEffect(() => {
    if (!wide && width === 384) setWidth(320);
  }, [wide, width]);

  const tone = box ?? (dark ? "dark" : "light");
  const note = (name: Logged["name"]) =>
    setLog((l) => [{ id: next.current++, name, at: (performance.now() - start.current) / 1000 }, ...l].slice(0, 3));
  const changed =
    label !== DEFAULTS.label ||
    burn !== DEFAULTS.burn ||
    width !== DEFAULTS.width ||
    sound !== DEFAULTS.sound ||
    disabled !== DEFAULTS.disabled ||
    box !== null ||
    log.length > 0;
  const reset = () => {
    setLabel(DEFAULTS.label);
    setBurn(DEFAULTS.burn);
    setWidth(DEFAULTS.width);
    setSound(DEFAULTS.sound);
    setDisabled(DEFAULTS.disabled);
    setBox(null);
    setLog([]);
    setSpin((s) => s + 1);
  };

  const text = label.trim() || "Light";
  const widthClass = WIDTHS.find((w) => w.value === width)!.className;
  const props: [string, string][] = [];
  if (burn !== 8) props.push(["burnTime", `{${burn * 1000}}`]);
  if (!sound) props.push(["sound", "{false}"]);
  if (disabled) props.push(["disabled", ""]);
  if (widthClass) props.push(["className", `"${widthClass}"`]);
  props.push(["onClick", "{() => deploy()}"]);
  const code = `<SafetyMatch\n${props.map(([k, v]) => `  ${k}${v ? `=${v}` : ""}`).join("\n")}\n>\n  ${text}\n</SafetyMatch>`;

  return (
    <Section
      id="playground"
      title="Playground"
      note="every prop, live"
      aside={
        <button
          type="button"
          onClick={reset}
          disabled={!changed}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium text-subtle transition-[color,background-color,opacity] hover:bg-well hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <span className="grid transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ transform: `rotate(${spin * -360}deg)` }}>
            <Icon icon={RefreshIcon} size={13} />
          </span>
          Reset
        </button>
      }
    >
      {/* The bench: a mat ruled at the strip's own 8px. */}
      <Row>
        <div
          className={cn(tone, "relative flex h-[232px] flex-col items-center justify-center")}
          style={{
            backgroundColor: "var(--mat)",
            backgroundImage: "linear-gradient(var(--mat-rule) 1px, transparent 1px), linear-gradient(90deg, var(--mat-rule) 1px, transparent 1px)",
            backgroundSize: "8px 8px",
            backgroundPosition: "center",
          }}
        >
          <SafetyMatch
            burnTime={burn * 1000}
            sound={sound}
            disabled={disabled}
            style={{ width }}
            onStrike={() => note("onStrike")}
            onBurnOut={() => note("onBurnOut")}
            onClick={() => note("onClick")}
          >
            {text}
          </SafetyMatch>
          <Measure width={width} />
          <ol aria-live="polite" aria-label="Events" className="absolute top-3 right-4 grid justify-items-end gap-0.5 font-mono text-[11px]">
            {log.map((e, i) => (
              <li key={e.id} className={cn("animate-[drop_300ms_cubic-bezier(0.16,1,0.3,1)]", i === 0 ? "text-foreground" : "text-subtle")}>
                {e.name} <span className="text-subtle tabular-nums">{e.at.toFixed(1)}s</span>
              </li>
            ))}
          </ol>
        </div>
      </Row>

      {/* The controls, in cells. */}
      <Row inner="grid sm:grid-cols-2 [&>*:nth-child(-n+5)]:border-b sm:[&>*:nth-child(5)]:border-b-0 sm:[&>*:nth-child(odd)]:border-r">
        <Control label="Label" htmlFor="pg-label">
          <input
            id="pg-label"
            value={label}
            maxLength={22}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Light"
            className="h-7 w-[128px] rounded-md border border-line bg-field px-2 text-[13px] transition-[border-color,box-shadow] outline-none placeholder:text-subtle focus-visible:border-[color-mix(in_srgb,var(--foreground)_40%,transparent)] focus-visible:shadow-[0_0_0_3px_var(--well)] focus-visible:outline-none"
          />
        </Control>
        <Control label="Burns for" htmlFor="pg-burn" value={`${burn}s`}>
          <input
            id="pg-burn"
            type="range"
            min={3}
            max={20}
            step={1}
            value={burn}
            onChange={(e) => setBurn(Number(e.target.value))}
            className="w-[112px] accent-[var(--foreground)]"
          />
        </Control>
        <Control label="Width">
          <Segmented
            label="Width"
            value={width}
            onChange={setWidth}
            options={WIDTHS.filter((w) => wide || w.value < 384).map((w) => ({ value: w.value, label: w.label }))}
          />
        </Control>
        <Control label="Box">
          <Segmented
            label="Box"
            value={tone}
            onChange={setBox}
            options={[
              { value: "light", label: "Ivory" },
              { value: "dark", label: "Black" },
            ]}
          />
        </Control>
        <Control label="Sound">
          <Switch label="Sound" checked={sound} onChange={setSound} />
        </Control>
        <Control label="Disabled">
          <Switch label="Disabled" checked={disabled} onChange={setDisabled} />
        </Control>
      </Row>

      {/* What you've made, as you'd write it. */}
      <Row inner="relative">
        <div className="absolute top-2.5 right-3">
          <CopyButton text={code} label="Copy JSX" />
        </div>
        <pre className="overflow-x-auto px-5 py-4 font-mono text-[12.5px] leading-[21px] sm:px-6">
          <code>
            <span className="text-subtle">{"<"}</span>SafetyMatch{"\n"}
            {props.map(([k, v]) => (
              <span key={k}>
                {"  "}
                {k}
                {v ? <span className="text-subtle">={v}</span> : null}
                {"\n"}
              </span>
            ))}
            <span className="text-subtle">{">"}</span>
            {"\n  "}
            {text}
            {"\n"}
            <span className="text-subtle">{"</"}</span>SafetyMatch<span className="text-subtle">{">"}</span>
          </code>
        </pre>
      </Row>
    </Section>
  );
}

/* ------------------------------------------------------------------ content */

const STEPS: [string, string][] = [
  ["Take a match", "Over the box your pointer becomes one. On touch, use a finger."],
  ["Strike it", "Drag quickly across the strip. A slow drag only scratches."],
  ["Press while it burns", "The action fires as the flame catches. Too slow and it goes out."],
  ["Let it turn over", "A fresh side comes up, ready again in about three seconds."],
];
/** Which step the box at the top of the page is on. */
const AT: Record<Status, number> = { ready: 0, lit: 2, fired: 3, out: 0 };

const PROPS: { name: string; type: string; def?: string; text: string }[] = [
  { name: "children", type: "ReactNode", def: '"Light"', text: "The action, printed on the strip." },
  { name: "burnTime", type: "number", def: "8000", text: "Milliseconds a struck match burns before it goes out." },
  { name: "onStrike", type: "() => void", text: "Fires the moment a match catches." },
  { name: "onBurnOut", type: "() => void", text: "Fires when a lit match goes out unused." },
  { name: "onClick", type: "MouseEventHandler", text: "Fires only when pressed with a lit match." },
  { name: "sound", type: "boolean", def: "true", text: "The scrape, strike, flame, burn and turn." },
  { name: "disabled", type: "boolean", def: "false", text: "Ignores every strike and press." },
  { name: "className", type: "string", text: "Classes for the button. Other attributes pass through." },
];

const NOTES: { icon: IconSvgElement; title: string; text: string }[] = [
  { icon: KeyboardWirelessIcon, title: "Keyboard", text: "Enter strikes a match for you, Enter again fires, Escape shakes it out. Screen readers hear each step." },
  { icon: SpeakerOnIcon, title: "Sound", text: "Made as it plays with Web Audio, modelled on real matches. Nothing plays until the first press." },
  { icon: SunIcon, title: "Theme", text: "Follows your page: a plain ivory box on light, printed black under the dark variant." },
  { icon: EyeOffIcon, title: "Reduced motion", text: "The strip scorches instead of burning away, and the box dims rather than turning over." },
  { icon: ThreeDObjectCubeIcon, title: "Room", text: "Flame, smoke and sparks reach 64px past its edges. Keep it out of containers that clip." },
  { icon: PencilScaleIcon, title: "Size", text: "48px tall, at least 256px wide. A longer label or a width class widens it." },
];

/** The line from one step to the next. It fills once the step is behind you. */
function Track({ done, vertical, className }: { done: boolean; vertical?: boolean; className?: string }) {
  return (
    <span className={cn("absolute bg-line", className)}>
      <span
        className={cn("absolute inset-0 bg-foreground transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]", vertical ? "origin-top" : "origin-left")}
        style={{ transform: done ? "none" : vertical ? "scaleY(0)" : "scaleX(0)" }}
      />
    </span>
  );
}

/** The four steps as a track. It follows the box at the top of the page as you use it. */
function HowItWorks({ status }: { status: Status }) {
  const at = AT[status];
  return (
    <Section id="how" title="How it works" note="follows the box above">
      <Row>
        <ol className="grid sm:grid-cols-4">
          {STEPS.map(([title, text], i) => {
            const done = i < at;
            const now = i === at;
            return (
              <li
                key={title}
                aria-current={now ? "step" : undefined}
                className="relative border-line py-5 pr-5 pl-12 max-sm:not-last:border-b sm:px-6 sm:pt-6 sm:pb-6"
              >
                {/* The track: a node for each step, joined to the next. */}
                <div aria-hidden className="absolute top-[26px] left-5 sm:relative sm:top-0 sm:left-0 sm:mb-4 sm:flex sm:h-3 sm:items-center">
                  <span
                    className={cn(
                      "relative z-10 block size-[9px] rounded-full border transition-[background-color,border-color,box-shadow] duration-300",
                      now
                        ? status === "lit"
                          ? "animate-[pulse-ember_1.4s_ease-in-out_infinite] border-ember bg-ember"
                          : "border-foreground bg-foreground shadow-[0_0_0_3px_var(--background),0_0_0_4px_var(--line)]"
                        : done
                          ? "border-foreground bg-foreground"
                          : "border-[color:var(--faint)] bg-background",
                    )}
                  />
                  {i < STEPS.length - 1 ? <Track done={done} className="top-1/2 left-[13px] h-px w-[calc(100%+31px)] max-sm:hidden" /> : null}
                </div>
                {i < STEPS.length - 1 ? <Track done={done} vertical className="top-[39px] -bottom-[22px] left-[24px] w-px sm:hidden" /> : null}
                <h3 className={cn("text-[14px] font-semibold tracking-[-0.015em] transition-colors duration-300", now || done ? "text-foreground" : "text-muted")}>
                  {title}
                </h3>
                <p className="mt-1 text-[13px] leading-[20px] text-subtle">{text}</p>
              </li>
            );
          })}
        </ol>
      </Row>
    </Section>
  );
}

function Api() {
  return (
    <Section id="api" title="API" note={`${PROPS.length} props`} aside={<code className="font-mono text-[12px] text-subtle">SafetyMatchProps</code>}>
      <Row inner="hidden h-9 grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_72px] items-center gap-4 px-6 font-mono text-[10.5px] tracking-[0.07em] text-subtle uppercase sm:grid">
        <span>Prop</span>
        <span>Type</span>
        <span className="text-right">Default</span>
      </Row>
      <Row inner="divide-y divide-line">
        {PROPS.map((p) => (
          <div key={p.name} className="grid gap-x-4 gap-y-1 px-5 py-3 transition-colors hover:bg-well sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_72px] sm:px-6">
            <div>
              <code className="font-mono text-[12.5px]">{p.name}</code>
              <p className="mt-0.5 text-[13px] leading-[20px] text-subtle">{p.text}</p>
            </div>
            <div className="flex gap-3 sm:contents">
              <code className="font-mono text-[12px] text-muted sm:pt-px">{p.type}</code>
              <code className={cn("font-mono text-[12px] text-subtle sm:pt-px sm:text-right", !p.def && "max-sm:hidden")}>
                <span className="sm:hidden">= </span>
                {p.def ?? "–"}
              </code>
            </div>
          </div>
        ))}
      </Row>
    </Section>
  );
}

function Notes() {
  return (
    <Section id="notes" title="Good to know">
      <Row inner="grid sm:grid-cols-2">
        {NOTES.map((n, i) => (
          <div
            key={n.title}
            className={cn(
              "flex gap-3.5 border-line px-5 py-4 sm:px-6",
              i < NOTES.length - 1 && "border-b",
              i >= NOTES.length - 2 && "sm:border-b-0",
              i % 2 === 0 && "sm:border-r",
            )}
          >
            <IconBox icon={n.icon} />
            <div>
              <h3 className="text-[14px] leading-7 font-semibold tracking-[-0.015em]">{n.title}</h3>
              <p className="mt-0.5 text-[13.5px] leading-[21px] text-subtle">{n.text}</p>
            </div>
          </div>
        ))}
      </Row>
    </Section>
  );
}

/* ------------------------------------------------------------------ footer */

function Cell({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("border-line px-5 py-4 sm:px-6", className)}>
      <p className="font-mono text-[10.5px] tracking-[0.07em] text-subtle uppercase">{label}</p>
      <div className="mt-2 grid gap-1 font-mono text-[12.5px]">{children}</div>
    </div>
  );
}

function FLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="w-fit underline decoration-line underline-offset-4 transition-colors hover:decoration-current">
      {children}
    </a>
  );
}

function Social({ href, icon, children }: { href: string; icon: IconSvgElement; children: ReactNode }) {
  return (
    <a href={href} className="group flex w-fit items-center gap-1.5">
      <Icon icon={icon} size={13} className="text-subtle transition-colors group-hover:text-foreground" />
      <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current">{children}</span>
    </a>
  );
}

/** The name, large and faint. Your pointer warms the letters it passes over. */
function Wordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent) => {
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - r.left}px`);
    el.style.setProperty("--y", `${e.clientY - r.top}px`);
    el.style.setProperty("--glow", "1");
  };
  const leave = () => ref.current!.style.setProperty("--glow", "0");
  const type = "block whitespace-nowrap text-center text-[clamp(52px,14.6vw,118px)] leading-[0.92] font-semibold tracking-[-0.055em] select-none";
  return (
    <div ref={ref} aria-hidden onPointerMove={move} onPointerLeave={leave} className="relative overflow-hidden px-2 pt-9 pb-4 [--glow:0]">
      <span className={cn(type, "text-[color-mix(in_srgb,var(--foreground)_6%,transparent)]")}>
        Safety Match
      </span>
      <span
        className={cn(type, "absolute inset-x-2 top-9 text-[color-mix(in_srgb,var(--ember)_55%,transparent)] transition-opacity duration-500")}
        style={{
          opacity: "var(--glow)",
          maskImage: "radial-gradient(110px circle at var(--x) var(--y), #000, transparent)",
          WebkitMaskImage: "radial-gradient(110px circle at var(--x) var(--y), #000, transparent)",
        }}
      >
        Safety Match
      </span>
    </div>
  );
}

function Footer() {
  return (
    <footer>
      <Row inner="grid grid-cols-2 sm:grid-cols-4 [&>*]:border-b sm:[&>*:nth-child(n+8)]:border-b-0 max-sm:[&>*:nth-child(n+9)]:border-b-0 sm:[&>*:not(:nth-child(4)):not(:nth-child(8)):not(:nth-child(10))]:border-r max-sm:[&>*:nth-child(1)]:border-r max-sm:[&>*:nth-child(3)]:border-r max-sm:[&>*:nth-child(6)]:border-r max-sm:[&>*:nth-child(9)]:border-r">
        <Cell label="Crafted by">
          <FLink href={X}>@dhruxvsharma</FLink>
        </Cell>
        <Cell label="Build">
          <FLink href={`${REPO}/commit/${__BUILD__.commit}`}>{__BUILD__.commit}</FLink>
        </Cell>
        <Cell label="Date">
          <span>{__BUILD__.date}</span>
        </Cell>
        <Cell label="License">
          <FLink href={`${REPO}/blob/main/LICENSE`}>MIT</FLink>
        </Cell>
        <Cell label="Stack" className="col-span-2">
          {__BUILD__.stack.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </Cell>
        <Cell label="Typeface">
          <span>Instrument Sans</span>
          <span>Fragment Mono</span>
          <span>Caveat</span>
        </Cell>
        <Cell label="Icons">
          <FLink href="https://pikaicons.com">Pikaicons</FLink>
        </Cell>
        <Cell label="Also by me" className="col-span-2">
          <FLink href="https://tamper-seal-button.vercel.app">TamperSeal</FLink>
          <span className="font-sans text-[13px] text-subtle">A button sealed shut until you peel it.</span>
        </Cell>
        <Cell label="Elsewhere">
          <Social href={X} icon={XComIcon}>
            X
          </Social>
          <Social href={REPO} icon={GithubIcon}>
            GitHub
          </Social>
          <Social href={LINKEDIN} icon={LinkedinIcon}>
            LinkedIn
          </Social>
        </Cell>
        <Cell label="Signed">
          <span className="w-fit origin-left -rotate-[4deg] font-hand text-[30px] leading-8 font-medium">Dhruv</span>
          <span className="mt-1 w-fit border-t border-line pt-1.5 text-[10.5px] tracking-[0.07em] uppercase">Dhruv Sharma</span>
        </Cell>
      </Row>
      <Row className="border-b-0">
        <Wordmark />
        <div className="flex h-12 items-center justify-between border-t border-line px-5 text-[12.5px] text-subtle sm:px-6">
          <span>© 2026 Dhruv Sharma</span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0 })}
            className="group inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-well hover:text-foreground"
          >
            Back to top
            <Icon icon={ArrowUpIcon} size={12} className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5" />
          </button>
        </div>
      </Row>
    </footer>
  );
}

/* ------------------------------------------------------------------ header */

const NAV = [
  { id: "install", label: "Install" },
  { id: "playground", label: "Playground" },
  { id: "how", label: "How it works" },
  { id: "api", label: "API" },
];
const NAV_IDS = NAV.map((n) => n.id);

function Header({ lit, dark, toggle }: { lit: boolean; dark: boolean; toggle: (e: MouseEvent) => void }) {
  const active = useActive(NAV_IDS);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_srgb,var(--background)_86%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-[768px] items-center gap-5 border-x border-line px-5 sm:px-6">
        <a href="#top" aria-label="Safety Match, back to the top" className="flex items-center gap-2 text-[14px] font-semibold tracking-[-0.03em]">
          <MatchMark lit={lit} className="h-[20px]" />
          <span className="max-sm:sr-only">Safety Match</span>
        </a>
        <nav aria-label="Sections" className="flex items-center gap-0.5 max-sm:hidden">
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              aria-current={active === n.id ? "true" : undefined}
              className={cn("rounded-md px-2 py-1 text-[13px] transition-colors", active === n.id ? "text-foreground" : "text-subtle hover:text-foreground")}
            >
              {n.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <a href={REPO} aria-label="Source on GitHub" className="grid size-8 place-items-center rounded-md text-subtle transition-colors hover:bg-well hover:text-foreground">
            <Icon icon={GithubIcon} size={15} />
          </a>
          <span aria-hidden className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={toggle}
            aria-label={dark ? "Switch to light" : "Switch to dark"}
            className="grid size-8 place-items-center rounded-md text-subtle transition-colors hover:bg-well hover:text-foreground"
          >
            <span key={String(dark)} className="grid animate-[swap-in_260ms_cubic-bezier(0.16,1,0.3,1)]">
              <Icon icon={dark ? SunIcon : MoonIcon} size={15} />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

/* --------------------------------------------------------------------- page */

export function App() {
  const [dark, toggle] = useTheme();
  const [status, setStatus] = useState<Status>("ready");
  const [struck, setStruck] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const report = (next: Status) => {
    setStatus(next);
    if (next === "lit") setStruck((n) => n + 1);
    window.clearTimeout(timer.current);
    if (next !== "lit") timer.current = window.setTimeout(() => setStatus("ready"), next === "fired" ? 3200 : 2600);
  };

  return (
    <div className="min-h-dvh">
      <Header lit={status === "lit"} dark={dark} toggle={toggle} />
      <div className="relative">
      {/* The column's rails, ruled. */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-full max-w-[768px] -translate-x-1/2 max-sm:hidden">
        <div className="ruler absolute inset-y-0 left-px w-2" />
        <div className="ruler absolute inset-y-0 right-px w-2 -scale-x-100" />
      </div>
      <main id="top">
        <Stage status={status} report={report} />
        <Title status={status} />
        <Spec struck={struck} lit={status === "lit"} />
        <Band />
        <Install />
        <Band />
        <Playground dark={dark} />
        <Band />
        <HowItWorks status={status} />
        <Band />
        <Api />
        <Band />
        <Notes />
        <Band />
      </main>
      <Footer />
      </div>
    </div>
  );
}
