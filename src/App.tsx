import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal, flushSync } from "react-dom";
import { PikaIcon, type IconSvgElement } from "@pikaicons/react";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ChatIcon,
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
  StarIcon,
  StarSolidIcon,
  SunIcon,
  ThreeDObjectCubeIcon,
  XComIcon,
} from "@pikaicons/core-free";
import { SafetyMatch } from "@/components/safety-match";
import iconSvg from "@/assets/icon.svg?raw";
import { cn } from "@/lib/utils";

const REPO = "https://github.com/dhruxvsharma/safety-match";
const REGISTRY = "https://raw.githubusercontent.com/dhruxvsharma/safety-match/main/public/r/safety-match.json";
const X = "https://x.com/dhruxvsharma";
const LINKEDIN = "https://www.linkedin.com/in/dhruxvsharma/";

/** Links that leave the page open in a new tab; anchors within it stay put. */
const away = (href: string) => (/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {});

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
    <span className={cn("grid size-7 shrink-0 place-items-center rounded-[7px] border border-line bg-field text-subtle transition-[color,border-color,translate,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]", className)}>
      <Icon icon={icon} size={14} />
    </span>
  );
}

/* ------------------------------------------------------------ the matches */

/**
 * The page's mark: the favicon itself, inlined so its match can catch when one is struck on the
 * box above, and go out with it. The drawing marks what only shows while lit (`icon-lit`, and
 * the flame); index.css hides those while `data-lit` is false.
 */
function AppIcon({ lit, className }: { lit: boolean; className?: string }) {
  return <span aria-hidden data-lit={lit} className={cn("app-icon block [&>svg]:block [&>svg]:size-full", className)} dangerouslySetInnerHTML={{ __html: iconSvg }} />;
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

/* --------------------------------------------------------------- tooltips */

/** After one tooltip closes, the next opens at once, so running along a row reads quickly. */
let warmUntil = 0;

/**
 * A small inverted label over (or under) what it describes. It waits a beat on hover, opens at
 * once for keyboard focus, and never shows on touch, where the thing itself should say enough.
 */
function Tip({ content, side = "top", children, className }: { content: ReactNode; side?: "top" | "bottom"; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [at, setAt] = useState<{ x: number; y: number; instant: boolean } | null>(null);
  const id = useId();

  const place = (instant: boolean) => {
    const r = ref.current!.getBoundingClientRect();
    setAt({ x: r.left + r.width / 2, y: side === "top" ? r.top - 8 : r.bottom + 8, instant });
  };
  const open = (delay: number) => {
    window.clearTimeout(timer.current);
    const warm = performance.now() < warmUntil;
    if (warm || delay === 0) return place(warm);
    timer.current = window.setTimeout(() => place(false), delay);
  };
  const close = () => {
    window.clearTimeout(timer.current);
    setAt((a) => {
      if (a) warmUntil = performance.now() + 500;
      return null;
    });
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // A fixed bubble would drift on scroll, so it simply goes.
  useEffect(() => {
    if (!at) return;
    addEventListener("scroll", close, { passive: true, capture: true });
    return () => removeEventListener("scroll", close, { capture: true });
  }, [at]);
  // Keep it on screen.
  useLayoutEffect(() => {
    const b = bubble.current;
    if (!b || !at) return;
    const half = b.offsetWidth / 2;
    b.style.left = `${Math.min(innerWidth - 8 - half, Math.max(8 + half, at.x))}px`;
  }, [at, content]);

  return (
    <span
      ref={ref}
      aria-describedby={at ? id : undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && open(450)}
      onPointerLeave={close}
      onPointerDown={close}
      onFocus={(e) => e.target.matches(":focus-visible") && open(0)}
      onBlur={close}
      className={cn("inline-flex", className)}
    >
      {children}
      {at
        ? createPortal(
            <span
              ref={bubble}
              id={id}
              role="tooltip"
              data-instant={at.instant || undefined}
              className={cn(
                "tip pointer-events-none fixed z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-[7px] bg-foreground px-2 py-[5px] text-[12px] leading-[14px] font-medium whitespace-nowrap text-background shadow-[0_6px_16px_-6px_rgb(0_0_0/0.35)]",
                side === "top" ? "-translate-y-full [--tip-from:3px]" : "[--tip-from:-3px]",
              )}
              style={{ left: at.x, top: at.y }}
            >
              {content}
            </span>,
            document.body,
          )
        : null}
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
const Band = () => <Row className="grit" inner="h-10" />;

function Section({ id, title, note, aside, children }: { id: string; title: string; note?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <Row inner="flex h-14 items-center justify-between gap-4 px-5 sm:px-8">
        <div className="group flex min-w-0 items-baseline gap-2.5">
          <h2 id={`${id}-title`} className="text-[15px] font-semibold tracking-[-0.02em]">
            {title}
          </h2>
          {note ? <span className="truncate font-mono text-[11.5px] text-subtle max-sm:hidden">{note}</span> : null}
          <Tip content="Link to this section" className="self-center">
            <a
              href={`#${id}`}
              aria-label={`Link to ${title}`}
              className="grid size-6 -translate-x-1 place-items-center rounded-md text-faint opacity-0 transition-[opacity,translate,color,background-color] duration-200 group-hover:translate-x-0 group-hover:opacity-100 hover:bg-well hover:text-foreground focus-visible:translate-x-0 focus-visible:opacity-100"
            >
              <Icon icon={LinkSlantIcon} size={13} />
            </a>
          </Tip>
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
    <Tip content={copied ? "Copied" : label}>
      <button
        type="button"
        onClick={() => copy(text)}
        aria-label={copied ? "Copied" : label}
        className="grid size-7 shrink-0 place-items-center rounded-md text-subtle transition-[color,background-color,scale] duration-150 hover:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] hover:text-foreground active:scale-90"
      >
        <span key={String(copied)} className="grid animate-[swap-in_220ms_cubic-bezier(0.16,1,0.3,1)]">
          <Icon icon={copied ? CheckTickCircleIcon : CopyIcon} size={14} className={copied ? "text-ember" : ""} />
        </span>
      </button>
    </Tip>
  );
}

function Command({ text }: { text: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-lg border border-line bg-field py-1 pr-1 pl-3 transition-colors duration-200 hover:border-[color-mix(in_srgb,var(--foreground)_18%,transparent)]">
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
              : "text-subtle hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] hover:text-foreground active:scale-[0.96]",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A switch. Its knob stretches while you hold it, the way a real one gives under a thumb. */
function Switch({ id, checked, onChange, label }: { id?: string; checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "group/sw relative h-[18px] w-[30px] shrink-0 rounded-full transition-colors duration-200",
        checked
          ? "bg-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_86%,transparent)]"
          : "bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)] hover:bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)]",
      )}
    >
      <span
        className={cn(
          "absolute top-[2px] h-[14px] w-[14px] rounded-full bg-background shadow-[0_1px_2px_rgb(0_0_0/0.18)] transition-[left,width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-active/sw:w-[17px]",
          checked ? "left-[14px] group-active/sw:left-[11px]" : "left-[2px]",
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

/** Seconds, set quietly: the figure carries it, the ~ and the unit sit back. */
function Secs({ n, approx, after }: { n: number; approx?: boolean; after?: string }) {
  return (
    <span className="inline-flex items-baseline">
      {approx ? <span className="mr-[3px] text-[10px] opacity-45">~</span> : null}
      <span className="text-[12px] font-medium tracking-[-0.02em]">{n.toFixed(1)}</span>
      <span className="ml-[2px] text-[10px] opacity-55">s</span>
      {after ? <span className="ml-1.5 font-sans text-[11.5px] opacity-70">{after}</span> : null}
    </span>
  );
}

/** A flame the size of a letter, beside "burning", that flickers like the real one. */
function TinyFlame() {
  return (
    <svg aria-hidden viewBox="0 0 10 13" className="h-[9px] w-[7px] shrink-0 self-baseline overflow-visible">
      <g className="flicker" style={{ transformOrigin: "5px 12px", transformBox: "view-box", animation: "flicker 0.9s ease-in-out infinite" }}>
        <path d="M5 12.6C2.2 12.6.7 10.6 1.2 8.2 1.6 6.4 3.1 5.6 3.6 3.6 4.9 4.6 5.2 5.8 5 6.9 6 6 6.9 4.9 7 3.1 8.8 4.7 9.6 6.7 9.2 8.6 8.8 10.9 7.1 12.6 5 12.6Z" fill="var(--ember)" />
        <path d="M5 12C3.6 12 2.9 11 3.1 9.9 3.3 9 4 8.6 4.3 7.6 4.9 8.1 5.1 8.7 5 9.3 5.6 8.8 6 8.3 6.1 7.4 7 8.3 7.4 9.2 7.2 10.2 7 11.3 6.1 12 5 12Z" fill="#ffd9a0" />
      </g>
    </svg>
  );
}

/**
 * Under the box, how long the match has left, read like a fuse: a hairline ruled in seconds, an
 * ember line that burns back along it with a spark at the burning end, and a readout on either
 * side. It follows the match itself (the button's `--burn`), which burns in spurts and faster
 * head-down, so the seconds are an estimate from how fast it's going. Press in time and the fuse
 * stops where it was, turns to ink and tells you what you had to spare; leave it and the spark
 * goes up as a wisp of smoke.
 */
function BurnGauge({ status, litAt, burn, source }: { status: Status; litAt: number | null; burn: number; source: RefObject<HTMLButtonElement | null> }) {
  const lit = status === "lit";
  const seconds = burn / 1000;
  const bar = useRef<HTMLSpanElement>(null);
  const spark = useRef<HTMLSpanElement>(null);
  // Tenths of a second left, re-rendered only when the digit changes.
  const [tenths, setTenths] = useState(seconds * 10);
  const [spare, setSpare] = useState(0);

  useEffect(() => {
    if (!lit) return;
    let frame = 0;
    let lastP = 0;
    let lastT = performance.now();
    let rate = 1 / burn; // of the match, per ms; starts at the stated pace and learns
    let shown = Infinity; // a countdown never counts back up
    const read = () => {
      const p = Math.min(1, Number(source.current?.style.getPropertyValue("--burn")) || 0);
      const t = performance.now();
      if (p > lastP && t > lastT) {
        rate += ((p - lastP) / (t - lastT) - rate) * Math.min(1, (t - lastT) / 1800);
        lastP = p;
        lastT = t;
      }
      bar.current?.style.setProperty("scale", `${1 - p} 1`);
      spark.current?.style.setProperty("left", `${(1 - p) * 100}%`);
      shown = Math.min(shown, Math.max(0, Math.round((1 - p) / rate / 100)));
      setTenths(shown);
      frame = requestAnimationFrame(read);
    };
    read();
    return () => cancelAnimationFrame(frame);
  }, [lit, litAt, burn, source]);

  useEffect(() => {
    if (status === "fired") setSpare(tenths);
    if (status === "ready") setTenths(seconds * 10);
    // Only the change of state matters here, not each tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const low = lit && tenths <= 20;
  const word: Record<Status, string> = { ready: "unlit", lit: "burning", fired: "deployed", out: "went out" };
  const value: Record<Status, ReactNode> = {
    ready: <Secs n={seconds} approx />,
    lit: <Secs n={tenths / 10} approx />,
    fired: <Secs n={spare / 10} approx after="to spare" />,
    out: <Secs n={0} />,
  };

  return (
    <div aria-hidden data-state={status} data-low={low} className="gauge pointer-events-none absolute inset-x-0 top-[calc(100%+24px)]">
      <div className="relative h-[9px]">
        {/* The rule: a hairline, a tick each second, feathered out at either end */}
        <span className="gauge-rule absolute inset-0">
          <span className="absolute inset-x-0 top-[2px] h-px bg-line" />
          {Array.from({ length: seconds + 1 }, (_, i) => (
            <span
              key={i}
              className={cn("absolute top-[3px] w-px -translate-x-1/2 bg-line", i === 0 || i === seconds ? "h-[5px]" : "h-[3px]")}
              style={{ left: `${(i / seconds) * 100}%` }}
            />
          ))}
        </span>
        {/* The fuse, from this strike */}
        {litAt !== null && status !== "ready" ? (
          <span key={litAt}>
            <span className="gauge-feather absolute inset-0">
              <span ref={bar} className="gauge-bar absolute inset-x-0 top-[1.5px] h-[2px] origin-left rounded-full">
                <span className="gauge-ink absolute inset-0 rounded-full bg-foreground" />
              </span>
            </span>
            <span ref={spark} className="absolute top-[2.5px] left-full">
              <span className="gauge-spark-dot block size-[5px] -translate-1/2 rounded-full" />
            </span>
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex items-baseline justify-between font-mono text-[11px] tabular-nums">
        <span key={status} className={cn("flex items-baseline gap-[5px] animate-[gauge-in_320ms_cubic-bezier(0.16,1,0.3,1)]", lit ? "text-ember" : status === "fired" ? "text-foreground" : "text-subtle")}>
          {lit ? <TinyFlame /> : null}
          {word[status]}
        </span>
        <span
          key={`${status}-v`}
          className={cn(
            "animate-[gauge-in_320ms_cubic-bezier(0.16,1,0.3,1)] transition-colors duration-300",
            low ? "text-[color-mix(in_srgb,var(--ember)_55%,#d8261a)]" : lit ? "text-ember" : status === "fired" ? "text-muted" : "text-subtle",
          )}
        >
          {value[status]}
        </span>
      </div>
    </div>
  );
}

function Stage({ status, report }: { status: Status; report: (s: Status) => void }) {
  const button = useRef<HTMLButtonElement>(null);
  // When this strike caught, known on the very render it does, so the fuse starts with it.
  const [litAt, setLitAt] = useState<number | null>(null);
  const [seen, setSeen] = useState(status);
  if (status !== seen) {
    setSeen(status);
    if (status === "lit") setLitAt(performance.now());
  }
  const warm = status === "lit" || status === "fired";
  return (
    <Row label="Safety Match, live" inner="relative grid h-[360px] place-items-center overflow-hidden sm:h-[420px]">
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
        <BurnGauge status={status} litAt={litAt} burn={8000} source={button} />
        <SafetyMatch ref={button} onStrike={() => report("lit")} onBurnOut={() => report("out")} onClick={() => report("fired")}>
          Deploy
        </SafetyMatch>
      </div>
    </Row>
  );
}

/** The install line as a small pill. Copies the shadcn command. */
function InstallChip() {
  const [copied, copy] = useCopy();
  return (
    <Tip content={copied ? "Copied to clipboard" : "Copies the full command, registry URL and all"}>
    <button
      type="button"
      onClick={() => copy(`npx shadcn@latest add ${REGISTRY}`)}
      className="group flex h-9 items-center gap-2.5 rounded-full border border-line bg-field pr-2 pl-4 font-mono text-[12px] text-muted shadow-[0_1px_2px_rgb(0_0_0/0.03)] transition-[border-color,color,box-shadow,scale] duration-200 hover:border-[color-mix(in_srgb,var(--foreground)_24%,transparent)] hover:text-foreground hover:shadow-[0_2px_8px_-3px_rgb(0_0_0/0.12)] active:scale-[0.98]"
    >
      <span>
        <span className="text-subtle">$ </span>npx shadcn add safety-match
      </span>
      <span key={String(copied)} className="grid size-6 animate-[swap-in_220ms_cubic-bezier(0.16,1,0.3,1)] place-items-center rounded-full">
        <Icon icon={copied ? CheckTickCircleIcon : CopyIcon} size={13} className={copied ? "text-ember" : "text-subtle transition-colors group-hover:text-foreground"} />
      </span>
      <span className="sr-only">{copied ? "Copied" : "Copy the install command"}</span>
    </button>
    </Tip>
  );
}

/** A quiet link. Its icon leans the way it takes you: down the page, or out to another site. */
function Pill({ href, icon, out, children }: { href: string; icon: IconSvgElement; out?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      {...away(href)}
      className="group inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-muted transition-[color,background-color,scale] duration-200 hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground active:scale-[0.97]"
    >
      {children}
      <Icon
        icon={icon}
        size={13}
        className={cn(
          "text-subtle transition-[translate,color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:text-foreground",
          out ? "group-hover:translate-x-px group-hover:-translate-y-px" : "group-hover:translate-y-0.5",
        )}
      />
    </a>
  );
}

/** The name, what it is in a sentence, the way in, and the four numbers that matter. */
function Intro({ status, struck }: { status: Status; struck: number }) {
  const lit = status === "lit";
  const stats: { label: string; value: ReactNode; note: ReactNode; live?: boolean }[] = [
    { label: "Size", value: "256 × 48", note: "px, at the least" },
    { label: "Burns for", value: "~8 s", note: "faster held head-down" },
    { label: "Ready again", value: "~3 s", note: "after it turns over" },
    {
      label: "Struck here",
      live: true,
      value: (
        <span className="flex items-center gap-3">
          <span className="tabular-nums">{struck}</span>
          {struck > 0 ? (
            <Tip content={struck > 15 ? `${struck} struck; the tally keeps fifteen` : `${struck} spent ${struck === 1 ? "match" : "matches"}, in fives`}>
              <Tally count={struck} />
            </Tip>
          ) : null}
        </span>
      ),
      note: struck === 0 ? "go on, strike one" : "on this visit",
    },
  ];
  return (
    <>
      <Row inner="px-5 pt-11 pb-10 sm:px-8 sm:pt-14 sm:pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[11.5px] text-subtle">React · Tailwind CSS · one file</p>
          <p
            aria-live="polite"
            className="flex h-7 items-center gap-2 rounded-full border border-line bg-field pr-3 pl-2.5 text-[12.5px] font-medium"
          >
            <span
              className={cn(
                "size-[7px] rounded-full transition-colors duration-300",
                lit ? "animate-[pulse-ember_1.4s_ease-in-out_infinite] bg-ember" : status === "fired" ? "bg-foreground" : "bg-faint",
              )}
            />
            {LINE[status]}
          </p>
        </div>
        <h1 className="mt-6 text-[36px] leading-none font-semibold tracking-[-0.045em] sm:text-[44px]">Safety Match</h1>
        <p className="mt-4 max-w-[540px] text-[15px] leading-[24px] text-muted">
          A button you have to strike before it works. Drag a match across the strip to light it, then press while it burns. Leave it too long and it goes out.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-1.5">
          <InstallChip />
          <Pill href="#playground" icon={ArrowDownIcon}>
            Try it
          </Pill>
          <Pill href={REPO} icon={ExternalLinkSquareIcon} out>
            Source
          </Pill>
        </div>
      </Row>
      <Row label="At a glance" inner="grid grid-cols-2 sm:grid-cols-4 [&>*]:border-line max-sm:[&>*:nth-child(-n+2)]:border-b [&>*:nth-child(odd)]:border-r sm:[&>*:nth-child(2)]:border-r">
        {stats.map((s) => (
          <div key={s.label} className="px-5 py-6 sm:px-8">
            <p className={cn("font-mono text-[10.5px] tracking-[0.07em] uppercase transition-colors duration-300", s.live && lit ? "text-ember" : "text-subtle")}>
              {s.label}
            </p>
            <div className="mt-3 flex h-7 items-center text-[24px] leading-none font-semibold tracking-[-0.035em]">{s.value}</div>
            <p className="mt-2 text-[12.5px] text-subtle">{s.note}</p>
          </div>
        ))}
      </Row>
    </>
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
      <Row inner="px-5 pt-4 pb-7 sm:px-8">
        <div className="mb-3 flex items-center gap-1 border-b border-line" role="radiogroup" aria-label="Package manager">
          {MANAGERS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={pm === m}
              onClick={() => setPm(m)}
              className={cn("group relative h-8 px-2 font-mono text-[12px] transition-colors", pm === m ? "text-foreground" : "text-subtle hover:text-foreground")}
            >
              {m}
              <span
                className={cn(
                  "absolute inset-x-1.5 -bottom-px h-px bg-foreground transition-[opacity,scale] duration-200",
                  pm === m ? "opacity-100" : "scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:opacity-25",
                )}
              />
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
                  {...away(REPO)}
                  className="group inline-flex items-center gap-1 font-mono text-[12.5px] underline decoration-line underline-offset-4 transition-[text-decoration-color] hover:decoration-current"
                >
                  safety-match.tsx
                  <Icon icon={ExternalLinkSquareIcon} size={12} className="text-subtle transition-[translate,color] duration-300 group-hover:translate-x-px group-hover:-translate-y-px group-hover:text-foreground" />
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
type Surface = "grid" | "dots" | "plain";
type Logged = { id: number; name: "onStrike" | "onBurnOut" | "onClick"; at: number };
const PRESETS = ["Deploy", "Delete repo", "Send", "Merge", "Launch"];
const DEFAULTS = {
  label: "Deploy",
  burn: 8,
  width: 256 as Width,
  sound: true,
  disabled: false,
  surface: "grid" as Surface,
  toast: true,
  log: true,
};

/** The bench's surface: a mat ruled at the strip's own 8px, a dot grid, or nothing at all. */
const SURFACE: Record<Surface, CSSProperties> = {
  grid: {
    backgroundImage: "linear-gradient(var(--mat-rule) 1px, transparent 1px), linear-gradient(90deg, var(--mat-rule) 1px, transparent 1px)",
    backgroundSize: "8px 8px",
    backgroundPosition: "center",
  },
  dots: {
    backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--foreground) 16%, transparent) 0.9px, transparent 1.2px)",
    backgroundSize: "16px 16px",
    backgroundPosition: "center",
  },
  plain: {},
};

function Measure({ width }: { width: number }) {
  const ticks = Math.floor(width / 8);
  return (
    <div aria-hidden className="mt-4 text-faint" style={{ width }}>
      <svg width={width} height={6} className="block overflow-visible">
        {Array.from({ length: ticks + 1 }, (_, i) => (
          <line key={i} x1={i * 8 + 0.5} x2={i * 8 + 0.5} y1={0} y2={i % 4 === 0 ? 6 : 3} stroke="currentColor" strokeOpacity={i % 4 === 0 ? 1 : 0.6} />
        ))}
      </svg>
      <span className="mt-1.5 block text-center font-mono text-[10px] text-subtle">{width}px</span>
    </div>
  );
}

function Control({ label, hint, htmlFor, value, children }: { label: string; hint?: string; htmlFor?: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-16 items-center justify-between gap-4 border-line px-5 py-3 sm:px-8">
      <label htmlFor={htmlFor} className="min-w-0">
        <span className="block text-[13px] font-medium">
          {label}
          {value !== undefined ? <span className="ml-1.5 font-mono text-[12px] font-normal text-muted tabular-nums">{value}</span> : null}
        </span>
        {hint ? <span className="mt-0.5 block text-[12px] text-subtle">{hint}</span> : null}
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
  const [surface, setSurface] = useState<Surface>(DEFAULTS.surface);
  const [toastOn, setToastOn] = useState(DEFAULTS.toast);
  const [logOn, setLogOn] = useState(DEFAULTS.log);
  const [box, setBox] = useState<"light" | "dark" | null>(null);
  const [log, setLog] = useState<Logged[]>([]);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [spin, setSpin] = useState(0);
  const start = useRef(performance.now());
  const next = useRef(0);
  const toastTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  const wide = useMedia("(min-width: 480px)");
  useEffect(() => {
    if (!wide && width === 384) setWidth(320);
  }, [wide, width]);

  const tone = box ?? (dark ? "dark" : "light");
  const text = label.trim() || "Light";
  const note = (name: Logged["name"]) =>
    setLog((l) => [{ id: next.current++, name, at: (performance.now() - start.current) / 1000 }, ...l].slice(0, 4));
  const fired = () => {
    note("onClick");
    if (!toastOn) return;
    setToast({ id: next.current++, text });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  };
  const changed =
    label !== DEFAULTS.label ||
    burn !== DEFAULTS.burn ||
    width !== DEFAULTS.width ||
    sound !== DEFAULTS.sound ||
    disabled !== DEFAULTS.disabled ||
    surface !== DEFAULTS.surface ||
    toastOn !== DEFAULTS.toast ||
    logOn !== DEFAULTS.log ||
    box !== null ||
    log.length > 0;
  const reset = () => {
    if (!changed) return;
    setLabel(DEFAULTS.label);
    setBurn(DEFAULTS.burn);
    setWidth(DEFAULTS.width);
    setSound(DEFAULTS.sound);
    setDisabled(DEFAULTS.disabled);
    setSurface(DEFAULTS.surface);
    setToastOn(DEFAULTS.toast);
    setLogOn(DEFAULTS.log);
    setBox(null);
    setLog([]);
    setToast(null);
    setSpin((s) => s + 1);
  };

  const widthClass = WIDTHS.find((w) => w.value === width)!.className;
  const props: [string, string][] = [];
  if (burn !== 8) props.push(["burnTime", `{${burn * 1000}}`]);
  if (!sound) props.push(["sound", "{false}"]);
  if (disabled) props.push(["disabled", ""]);
  if (widthClass) props.push(["className", `"${widthClass}"`]);
  if (logOn) {
    props.push(["onStrike", `{() => console.log("lit")}`]);
    props.push(["onBurnOut", `{() => console.log("went out")}`]);
  }
  props.push(["onClick", toastOn ? `{() => toast("${text.replace(/"/g, "'")}")}` : "{() => run()}"]);
  const code = `<SafetyMatch\n${props.map(([k, v]) => `  ${k}${v ? `=${v}` : ""}`).join("\n")}\n>\n  ${text}\n</SafetyMatch>`;

  return (
    <Section
      id="playground"
      title="Playground"
      note="every prop, live"
      aside={
        <Tip content={changed ? "Put every control back" : "Nothing to reset yet"}>
          <button
            type="button"
            onClick={reset}
            aria-disabled={!changed}
            className={cn(
              "group inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium transition-[color,background-color,opacity,scale] duration-200",
              changed ? "text-subtle hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground active:scale-[0.96]" : "cursor-default text-subtle opacity-40",
            )}
          >
            <span className="grid transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ transform: `rotate(${spin * -360}deg)` }}>
              <span className={cn("grid transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]", changed && "group-hover:-rotate-45")}>
                <Icon icon={RefreshIcon} size={13} />
              </span>
            </span>
            Reset
          </button>
        </Tip>
      }
    >
      {/* The bench. */}
      <Row>
        <div className={cn(tone, "relative flex h-[300px] flex-col items-center justify-center transition-[background-color] duration-300")} style={{ backgroundColor: "var(--mat)", ...SURFACE[surface] }}>
          <SafetyMatch
            burnTime={burn * 1000}
            sound={sound}
            disabled={disabled}
            style={{ width }}
            onStrike={() => note("onStrike")}
            onBurnOut={() => note("onBurnOut")}
            onClick={fired}
          >
            {text}
          </SafetyMatch>
          <Measure width={width} />
          {logOn ? (
            <ol aria-live="polite" aria-label="Events" className="absolute top-4 right-5 grid justify-items-end gap-1 font-mono text-[11px]">
              {log.length === 0 ? <li className="text-subtle">events show here</li> : null}
              {log.map((e, i) => (
                <li key={e.id} className={cn("animate-[drop_300ms_cubic-bezier(0.16,1,0.3,1)]", i === 0 ? "text-foreground" : "text-subtle")}>
                  {e.name} <span className="text-subtle tabular-nums">{e.at.toFixed(1)}s</span>
                </li>
              ))}
            </ol>
          ) : null}
          <div aria-live="polite" className="absolute bottom-4 left-1/2 -translate-x-1/2">
            {toast ? (
              <div
                key={toast.id}
                className="flex animate-[toast-in_420ms_cubic-bezier(0.16,1,0.3,1)] items-center gap-2 rounded-full border border-line bg-[var(--segment)] py-1.5 pr-3.5 pl-2.5 text-[12.5px] font-medium whitespace-nowrap text-foreground shadow-[0_4px_16px_-6px_rgb(0_0_0/0.25)]"
              >
                <Icon icon={CheckTickCircleIcon} size={14} className="text-ember" />
                {text} ran
              </div>
            ) : null}
          </div>
        </div>
      </Row>

      {/* The label, with a few to try. */}
      <Row inner="flex flex-col gap-3.5 px-5 py-5 sm:px-8">
        <label htmlFor="pg-label" className="text-[13px] font-medium">
          Label
          <span className="ml-2 text-[12px] font-normal text-subtle">Printed on the strip, and said back while lit</span>
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setLabel(p)}
              aria-pressed={label === p}
              className={cn(
                "h-7 rounded-full border px-2.5 text-[12.5px] transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.95]",
                label === p
                  ? "border-foreground bg-foreground text-background"
                  : "border-line text-muted hover:border-[color-mix(in_srgb,var(--foreground)_24%,transparent)] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] hover:text-foreground",
              )}
            >
              {p}
            </button>
          ))}
          <input
            id="pg-label"
            value={PRESETS.includes(label) ? "" : label}
            maxLength={22}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Or your own…"
            className="h-7 w-[140px] rounded-full border border-line bg-field px-3 text-[12.5px] transition-[border-color,box-shadow] outline-none placeholder:text-subtle hover:border-[color-mix(in_srgb,var(--foreground)_22%,transparent)] focus-visible:border-[color-mix(in_srgb,var(--foreground)_40%,transparent)] focus-visible:shadow-[0_0_0_3px_var(--well)] focus-visible:outline-none"
          />
        </div>
      </Row>

      {/* The rest, in cells. */}
      <Row inner="grid sm:grid-cols-2 [&>*]:border-line max-sm:[&>*:not(:last-child)]:border-b sm:[&>*:nth-child(-n+6)]:border-b sm:[&>*:nth-child(odd)]:border-r">
        <Control label="Burns for" hint="How long a match stays lit" htmlFor="pg-burn" value={`${burn}s`}>
          <input
            id="pg-burn"
            type="range"
            min={3}
            max={20}
            step={1}
            value={burn}
            onChange={(e) => setBurn(Number(e.target.value))}
            className="burn w-[120px]"
            style={{ "--fill": `${((burn - 3) / 17) * 100}%` } as CSSProperties}
          />
        </Control>
        <Control label="Width" hint="A width class on the button">
          <Segmented
            label="Width"
            value={width}
            onChange={setWidth}
            options={WIDTHS.filter((w) => wide || w.value < 384).map((w) => ({ value: w.value, label: w.label }))}
          />
        </Control>
        <Control label="Box" hint="Follows your theme, or pick one">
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
        <Control label="Surface" hint="What it sits on here">
          <Segmented
            label="Surface"
            value={surface}
            onChange={setSurface}
            options={[
              { value: "grid", label: "Grid" },
              { value: "dots", label: "Dots" },
              { value: "plain", label: "Plain" },
            ]}
          />
        </Control>
        <Control label="Sound" hint="Scrape, strike, flame and turn" htmlFor="pg-sound">
          <Switch id="pg-sound" label="Sound" checked={sound} onChange={setSound} />
        </Control>
        <Control label="Disabled" hint="Ignores every strike and press" htmlFor="pg-disabled">
          <Switch id="pg-disabled" label="Disabled" checked={disabled} onChange={setDisabled} />
        </Control>
        <Control label="Toast on press" hint="What your onClick might do" htmlFor="pg-toast">
          <Switch id="pg-toast" label="Toast on press" checked={toastOn} onChange={setToastOn} />
        </Control>
        <Control label="Log events" hint="onStrike and onBurnOut too" htmlFor="pg-log">
          <Switch id="pg-log" label="Log events" checked={logOn} onChange={setLogOn} />
        </Control>
      </Row>

      {/* What you've made, as you'd write it. */}
      <Row inner="relative">
        <div className="absolute top-3 right-4">
          <CopyButton text={code} label="Copy JSX" />
        </div>
        <pre className="overflow-x-auto px-5 py-5 font-mono text-[12.5px] leading-[21px] sm:px-8">
          <code>
            <span className="text-subtle">{"<"}</span>SafetyMatch{"\n"}
            {props.map(([k, v]) => (
              <span key={k} className="animate-[drop_300ms_cubic-bezier(0.16,1,0.3,1)]">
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
/** Which step the box at the top of the page is on, once you're using it. */
const AT: Partial<Record<Status, number>> = { lit: 2, fired: 3 };
/** How long each step plays when the section runs through them on its own. */
const STEP_MS = 2800;

const PROPS: { name: string; type: string; def?: string; text: string }[] = [
  { name: "children", type: "ReactNode", def: '"Light"', text: "The action printed on the strip" },
  { name: "burnTime", type: "number", def: "8000", text: "Milliseconds before a match goes out" },
  { name: "onStrike", type: "() => void", text: "The moment a match catches" },
  { name: "onBurnOut", type: "() => void", text: "A lit match goes out unused" },
  { name: "onClick", type: "MouseEventHandler", text: "Only when pressed with a lit match" },
  { name: "sound", type: "boolean", def: "true", text: "Scrape, strike, flame, burn and turn" },
  { name: "disabled", type: "boolean", def: "false", text: "Ignores every strike and press" },
  { name: "className", type: "string", text: "Classes for the button" },
];

const NOTES: { icon: IconSvgElement; title: string; text: string }[] = [
  { icon: KeyboardWirelessIcon, title: "Keyboard", text: "Enter strikes a match for you, Enter again fires, Escape shakes it out. Screen readers hear each step." },
  { icon: SpeakerOnIcon, title: "Sound", text: "Made as it plays with Web Audio, modelled on real matches. Nothing plays until the first press." },
  { icon: SunIcon, title: "Theme", text: "Follows your page: a plain ivory box on light, printed black under the dark variant." },
  { icon: EyeOffIcon, title: "Reduced motion", text: "The strip scorches instead of burning away, and the box dims rather than turning over." },
  { icon: ThreeDObjectCubeIcon, title: "Room", text: "Flame, smoke and sparks reach 64px past its edges. Keep it out of containers that clip." },
  { icon: PencilScaleIcon, title: "Size", text: "48px tall, at least 256px wide. A longer label or a width class widens it." },
];

/* A small drawing of each step: the box, a match, and what happens. */

/** A match, head to the right. Lit, its flame stands up whichever way the match lies (`turn`). */
function MiniMatch({ lit, turn = 0, className }: { lit?: boolean; turn?: number; className?: string }) {
  return (
    <g className={className}>
      <rect x="0" y="-1.3" width="34" height="2.6" rx="1" className="fill-[#d9b88a] dark:fill-[#b89a70]" />
      <ellipse cx="35" cy="0" rx="3.8" ry="2.9" fill={lit ? "#3a1a12" : "#a8301c"} />
      {lit ? (
        <g transform={`rotate(${-90 - turn} 36 0)`}>
        <g className="flicker" style={{ transformOrigin: "36px 0px", transformBox: "view-box", animation: "flicker 0.9s ease-in-out infinite" }}>
          <path d="M36 -1.5C40.5 -2.5 46 -1 48.5 0S40.5 2.5 36 1.5Z" fill="#ff9a38" />
          <path d="M36.5 -0.7C39.5 -1.2 42.5 -0.6 44 0S39.5 1.2 36.5 0.7Z" fill="#fff0c4" />
        </g>
        </g>
      ) : null}
    </g>
  );
}

function MiniBox({ face = "a" }: { face?: "a" | "b" }) {
  return (
    <g>
      <rect x="40" y="40" width="100" height="22" rx="6" className="fill-[#efe6d6] stroke-[rgb(0_0_0/0.08)] dark:fill-[#211d19] dark:stroke-[rgb(255_255_255/0.08)]" strokeWidth="0.8" />
      <rect x="44" y="44" width="92" height="14" rx="3" fill={face === "a" ? "#5b3322" : "#6a3b28"} />
      <text x="90" y="53.3" textAnchor="middle" fontSize="5.4" letterSpacing="1" fontWeight="600" fill="#ecdcbf" className="font-sans">
        DEPLOY
      </text>
    </g>
  );
}

function Scene({ step }: { step: number }) {
  return (
    <svg viewBox="26 6 128 76" className="hiw-scene h-full w-full overflow-visible" aria-hidden>
      {step === 3 ? (
        <g className="hiw-turn" style={{ transformOrigin: "90px 51px", transformBox: "view-box" }}>
          <g className="hiw-face-a">
            <MiniBox face="a" />
          </g>
          <g className="hiw-face-b">
            <MiniBox face="b" />
          </g>
        </g>
      ) : (
        <g className={step === 2 ? "hiw-press" : undefined}>
          <MiniBox />
        </g>
      )}
      {step === 0 ? (
        <g transform="translate(130 18) rotate(150)">
          <g className="hiw-approach">
            <MiniMatch />
          </g>
        </g>
      ) : null}
      {step === 1 ? (
        <>
          <g transform="translate(152 44) rotate(172)">
            <g className="hiw-strike">
              <MiniMatch />
            </g>
          </g>
          {[
            [56, 46],
            [52, 52],
            [60, 55],
          ].map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r="1.1" fill="#ffb25e" className="hiw-spark" style={{ transformOrigin: `${x}px ${y}px`, transformBox: "view-box", animationDelay: `${k * 40}ms` }} />
          ))}
        </>
      ) : null}
      {step === 2 ? (
        <>
          <circle cx="90" cy="51" r="11" fill="none" stroke="var(--ember)" strokeWidth="1" className="hiw-ring" style={{ transformOrigin: "90px 51px", transformBox: "view-box" }} />
          <g transform="translate(132 20) rotate(146)">
            <MiniMatch lit turn={146} />
          </g>
        </>
      ) : null}
    </svg>
  );
}

/**
 * The four steps, each with a small drawing of it. Left alone the section plays through them
 * in turn; strike the box at the top of the page and it follows that instead.
 */
function HowItWorks({ status }: { status: Status }) {
  const ref = useRef<HTMLElement>(null);
  const [auto, setAuto] = useState(0);
  const [seen, setSeen] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const following = AT[status] !== undefined;
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  const playing = seen && !following && hover === null && !still;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setAuto((a) => (a + 1) % STEPS.length), STEP_MS);
    return () => window.clearInterval(id);
  }, [playing]);
  const at = hover ?? (following ? AT[status]! : auto);

  return (
    <Section id="how" title="How it works" note={following ? "following the box above" : "strike the box above to drive it"}>
      <Row>
        <ol ref={ref as React.RefObject<HTMLOListElement>} className="grid grid-cols-2 sm:grid-cols-4 [&>*]:border-line max-sm:[&>*:nth-child(-n+2)]:border-b [&>*:nth-child(odd)]:border-r sm:[&>*:nth-child(2)]:border-r">
          {STEPS.map(([title, text], i) => {
            const on = i === at;
            return (
              <li
                key={title}
                aria-current={on ? "step" : undefined}
                data-on={on}
                onPointerEnter={() => setHover(i)}
                onPointerLeave={() => setHover(null)}
                className="hiw group relative flex flex-col transition-colors duration-300 data-[on=true]:bg-field"
              >
                {/* How far through this step it is, when the section is playing on its own. */}
                <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] overflow-hidden">
                  {on ? (
                    <span
                      key={`${i}-${auto}-${following}`}
                      className={cn("block h-full origin-left", status === "lit" && following ? "bg-ember" : "bg-foreground")}
                      style={playing ? { animation: `hiw-bar ${STEP_MS}ms linear both` } : undefined}
                    />
                  ) : null}
                </span>
                <div className="h-[132px] px-4 pt-4">
                  <Scene step={i} />
                </div>
                <div className="px-5 pt-1 pb-6 sm:px-6">
                  <p className="font-mono text-[11px] text-subtle tabular-nums">0{i + 1}</p>
                  <h3 className={cn("mt-1.5 text-[14px] font-semibold tracking-[-0.015em] transition-colors duration-300", on ? "text-foreground" : "text-muted")}>{title}</h3>
                  <p className="mt-1 text-[13px] leading-[20px] text-subtle">{text}</p>
                </div>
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
      <Row inner="divide-y divide-line">
        {PROPS.map((p) => (
          <div
            key={p.name}
            className="group relative grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-0.5 px-5 py-2.5 transition-colors duration-150 hover:bg-well sm:grid-cols-[104px_minmax(0,1fr)_auto] sm:px-8"
          >
            <span aria-hidden className="absolute inset-y-2 left-0 w-[2px] origin-center scale-y-0 rounded-r-full bg-ember transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100" />
            <code className="font-mono text-[12.5px]">{p.name}</code>
            <span className="text-right font-mono text-[12px] sm:order-last">
              <span className="text-muted">{p.type}</span>
              {p.def ? <span className="text-subtle"> = {p.def}</span> : null}
            </span>
            <span className="col-span-2 text-[13px] text-subtle transition-colors duration-150 group-hover:text-muted sm:col-span-1">{p.text}</span>
          </div>
        ))}
      </Row>
      <Row inner="px-5 py-3 text-[12.5px] text-subtle sm:px-8">Any other button attribute passes through to the button.</Row>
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
              "group flex gap-4 border-line px-5 py-6 transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--field)_60%,transparent)] sm:px-8",
              i < NOTES.length - 1 && "border-b",
              i >= NOTES.length - 2 && "sm:border-b-0",
              i % 2 === 0 && "sm:border-r",
            )}
          >
            <IconBox
              icon={n.icon}
              className="group-hover:-translate-y-0.5 group-hover:border-[color-mix(in_srgb,var(--ember)_30%,transparent)] group-hover:text-ember group-hover:shadow-[0_3px_8px_-4px_color-mix(in_srgb,var(--ember)_50%,transparent)]"
            />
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
    <div className={cn("border-line px-5 py-5 sm:px-8", className)}>
      <p className="font-mono text-[10.5px] tracking-[0.07em] text-subtle uppercase">{label}</p>
      <div className="mt-2 grid gap-1 font-mono text-[12.5px]">{children}</div>
    </div>
  );
}

function FLink({ href, icon, children }: { href: string; icon?: IconSvgElement; children: ReactNode }) {
  return (
    <a href={href} {...away(href)} className="group/fl flex w-fit items-center gap-1.5">
      {icon ? <Icon icon={icon} size={13} className="text-subtle transition-[color,scale] duration-200 group-hover/fl:scale-110 group-hover/fl:text-foreground" /> : null}
      <span className="underline decoration-line underline-offset-4 transition-[text-decoration-color,color] duration-200 group-hover/fl:text-foreground group-hover/fl:decoration-[var(--ember)]">{children}</span>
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

/** Other things I've made, each with its link-preview picture. */
const ALSO = [
  { name: "Bubble Wrap", kind: "Button", href: "https://bubble-wrap-button.vercel.app", image: "https://bubble-wrap-button.vercel.app/og.png?v=2", text: "A confirm button you pop open. Featured on Vibrant Design." },
  { name: "Tamper Seal", kind: "Button", href: "https://tamper-seal-button.vercel.app", image: "https://tamper-seal-button.vercel.app/og.png", text: "Sealed shut until you peel the tape." },
  { name: "Hedwig at Home", kind: "Button", href: "https://hedwig-at-home.vercel.app", image: "https://hedwig-at-home.vercel.app/og.jpg", text: "An owl flies off with your invite and brings back the answer." },
];

const SOCIALS = [
  { href: X, icon: XComIcon, label: "X", tip: "Come say hi, I don't bite", wiggle: "group-hover/s:-rotate-[14deg]" },
  { href: "https://github.com/dhruxvsharma", icon: GithubIcon, label: "GitHub", tip: "Go on, steal my code", wiggle: "group-hover/s:rotate-[12deg]" },
  { href: LINKEDIN, icon: LinkedinIcon, label: "LinkedIn", tip: "Hire me before someone else does", wiggle: "group-hover/s:-translate-y-[2px] group-hover/s:scale-110" },
];

/**
 * My name, which falls apart if you touch it: the letters drop off the line, tumble, bounce on the
 * bottom of the cell and lie there in a heap for a moment, then hop back into place one at a time.
 */
function Name() {
  const ref = useRef<HTMLSpanElement>(null);
  const busy = useRef(false);
  const fall = () => {
    const el = ref.current!;
    if (busy.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    busy.current = true;
    const card = el.closest(".author")!.getBoundingClientRect();
    const letters = [...el.querySelectorAll<HTMLElement>(".name-ch")];
    let left = letters.length;
    letters.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const floor = card.bottom - 10 - r.bottom;
      const dx = (Math.random() - 0.5) * 46 + (i - letters.length / 2) * 1.5;
      const spin = (Math.random() - 0.5) * 140;
      const drop = 620 + Math.random() * 160;
      const hold = 650 + i * 55;
      const back = 480;
      const total = drop + hold + back;
      const at = (ms: number) => ms / total;
      const a = c.animate(
        [
          { transform: "translate(0,0) rotate(0deg)", offset: 0, easing: "cubic-bezier(0.3, 0, 0.3, 0)" },
          { transform: `translate(${dx * 0.1}px,-6px) rotate(${spin * 0.05}deg)`, offset: at(90), easing: "cubic-bezier(0.5, 0, 1, 0.6)" },
          // Down it goes, gathering speed, and lands.
          { transform: `translate(${dx * 0.75}px,${floor}px) rotate(${spin * 0.7}deg)`, offset: at(drop * 0.62), easing: "cubic-bezier(0, 0.5, 0.5, 1)" },
          // A bounce, then a smaller one.
          { transform: `translate(${dx * 0.9}px,${floor - 16}px) rotate(${spin * 0.88}deg)`, offset: at(drop * 0.78), easing: "cubic-bezier(0.5, 0, 1, 0.5)" },
          { transform: `translate(${dx}px,${floor}px) rotate(${spin}deg)`, offset: at(drop * 0.9), easing: "cubic-bezier(0, 0.5, 0.5, 1)" },
          { transform: `translate(${dx}px,${floor - 4}px) rotate(${spin}deg)`, offset: at(drop * 0.95), easing: "cubic-bezier(0.5, 0, 1, 0.5)" },
          { transform: `translate(${dx}px,${floor}px) rotate(${spin}deg)`, offset: at(drop) },
          // Lies there.
          { transform: `translate(${dx}px,${floor}px) rotate(${spin}deg)`, offset: at(drop + hold), easing: "cubic-bezier(0.3, 0, 0.6, 1)" },
          // Hops home in an arc, a little past, and settles.
          { transform: `translate(${dx * 0.45}px,${Math.min(-14, floor * 0.2 - 24)}px) rotate(${spin * 0.3}deg)`, offset: at(drop + hold + back * 0.5), easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
          { transform: "translate(0,2px) rotate(0deg)", offset: at(drop + hold + back * 0.85) },
          { transform: "translate(0,0) rotate(0deg)", offset: 1 },
        ],
        { duration: total, delay: i * 28 },
      );
      a.onfinish = () => {
        if (--left === 0) busy.current = false;
      };
    });
  };
  return (
    <span
      ref={ref}
      onPointerEnter={(e) => e.pointerType === "mouse" && fall()}
      onClick={fall}
      aria-label="Dhruv Sharma"
      className="relative z-10 block w-fit cursor-pointer whitespace-nowrap text-[17px] leading-6 font-semibold tracking-[-0.025em]"
    >
      {[..."Dhruv Sharma"].map((ch, i) => (
        <span key={i} aria-hidden className="name-ch inline-block will-change-transform">
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </span>
  );
}

/** Who made it: a face, a line, where to find me, and a signature. */
function Author() {
  return (
    <div className="author group/a relative overflow-hidden px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex items-start justify-between">
        <p className="font-mono text-[10.5px] tracking-[0.07em] text-subtle uppercase">Made by</p>
        <span aria-hidden className="signature -mt-1 -rotate-[5deg] font-hand text-[28px] leading-none font-medium">
          Dhruv
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-4">
        <img
          src="https://github.com/dhruxvsharma.png?size=112"
          alt=""
          width={52}
          height={52}
          loading="lazy"
          className="size-[52px] rounded-full bg-well shadow-[0_0_0_3px_var(--field),0_0_0_4px_var(--line),0_6px_16px_-6px_rgb(40_20_5/0.3)] transition-[rotate,scale] duration-500 ease-[cubic-bezier(0.3,1.5,0.5,1)] group-hover/a:-rotate-[6deg] group-hover/a:scale-[1.04]"
        />
        <div className="min-w-0 flex-1">
          <Name />
          <p className="mt-1 text-[13.5px] leading-5 text-pretty text-subtle">UX and product designer learning design engineering, with a soft spot for interfaces you can feel.</p>
        </div>
        <div className="flex items-center gap-1.5 max-sm:basis-full max-sm:border-t max-sm:border-line max-sm:pt-4">
          {SOCIALS.map((s) => (
            <Tip key={s.label} content={s.tip}>
              <a
                href={s.href}
                {...away(s.href)}
                aria-label={s.label}
                className="group/s grid size-9 place-items-center rounded-full border border-line bg-field text-muted transition-[color,border-color,background-color,scale] duration-200 hover:border-[color-mix(in_srgb,var(--ember)_40%,var(--line))] hover:text-foreground active:scale-[0.94]"
              >
                <Icon icon={s.icon} size={15} className={cn("transition-[rotate,translate,scale] duration-500 ease-[cubic-bezier(0.3,1.6,0.5,1)]", s.wiggle)} />
              </a>
            </Tip>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Another thing I've made, with its link-preview picture. */
function Also({ name, kind, href, image, text }: (typeof ALSO)[number]) {
  return (
    <a href={href} {...away(href)} className="group/also flex items-center gap-1 p-2.5 transition-[background-color] duration-200 hover:bg-well sm:flex-col sm:items-stretch sm:p-3">
      <span className="relative block aspect-[1200/630] w-[44%] shrink-0 overflow-hidden rounded-[8px] bg-well sm:w-auto">
        <img src={image} alt="" loading="lazy" className="size-full object-cover transition-[scale] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/also:scale-[1.03]" />
        <span aria-hidden className="absolute inset-0 rounded-[8px] shadow-[inset_0_0_0_1px_var(--line)]" />
      </span>
      <span className="flex min-w-0 flex-1 items-start justify-between gap-2 px-2.5 py-1 sm:px-1 sm:pt-3 sm:pb-1">
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-[14px] font-semibold tracking-[-0.015em]">
            {name}
            <span className="rounded-full bg-well px-1.5 py-px font-mono text-[10px] font-normal text-subtle">{kind}</span>
          </span>
          <span className="mt-1 block text-[12.5px] leading-[18px] text-pretty text-subtle">{text}</span>
        </span>
        <Icon icon={ArrowRightIcon} size={13} className="mt-1 shrink-0 text-faint transition-[translate,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/also:translate-x-0.5 group-hover/also:text-[var(--ember)]" />
      </span>
    </a>
  );
}

function Footer() {
  return (
    <footer>
      <Row>
        <Author />
      </Row>
      <Row inner="flex h-12 items-center px-5 sm:px-8">
        <p className="font-mono text-[10.5px] tracking-[0.07em] text-subtle uppercase">More from me</p>
      </Row>
      <Row inner="grid sm:grid-cols-3 max-sm:divide-y sm:divide-x divide-line">
        {ALSO.map((a) => (
          <Also key={a.name} {...a} />
        ))}
      </Row>
      <Row inner="grid grid-cols-2 sm:grid-cols-3">
        <Cell label="Built with" className="border-r max-sm:border-b">
          <span>React 19</span>
          <span>Tailwind CSS 4</span>
          <span className="text-subtle">motion, clsx, tailwind&#8209;merge</span>
        </Cell>
        <Cell label="Works with" className="max-sm:border-b sm:border-r">
          <span>Mouse and touch</span>
          <span>Keyboard</span>
          <span>Screen readers</span>
          <span>Reduced motion</span>
        </Cell>
        <Cell label="Say hello" className="max-sm:col-span-2">
          <FLink href={`${REPO}/issues`} icon={ChatIcon}>Open an issue</FLink>
          <FLink href={X} icon={XComIcon}>Message me on X</FLink>
          <FLink href={LINKEDIN} icon={LinkedinIcon}>Or on LinkedIn</FLink>
        </Cell>
      </Row>
      <Row className="border-b-0">
        <Wordmark />
        <div className="flex h-12 items-center justify-between border-t border-line px-5 text-[12.5px] text-subtle sm:px-8">
          <span>
            © 2026{" "}
            <a href="https://dhruxv.framer.website/" target="_blank" rel="me noopener" className="underline decoration-line underline-offset-4 transition-colors duration-200 hover:text-foreground">
              Dhruv Sharma
            </a>
          </span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0 })}
            className="group inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-[color,background-color,scale] duration-200 hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground active:scale-[0.97]"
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

/** The repo's real star count, from GitHub, kept for the visit. Nothing shows if it can't be had. */
function useStars() {
  const [stars, setStars] = useState<number | null>(() => {
    const kept = sessionStorage.getItem("stars");
    return kept === null ? null : Number(kept);
  });
  useEffect(() => {
    if (stars !== null) return;
    const ask = new AbortController();
    fetch("https://api.github.com/repos/dhruxvsharma/safety-match", { signal: ask.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((repo: { stargazers_count?: number } | null) => {
        if (typeof repo?.stargazers_count !== "number") return;
        sessionStorage.setItem("stars", String(repo.stargazers_count));
        setStars(repo.stargazers_count);
      })
      .catch(() => {});
    return () => ask.abort();
  }, [stars]);
  return stars;
}

/** Star on GitHub, with the count. The star fills in when you reach for it. */
function StarLink() {
  const stars = useStars();
  return (
    <Tip side="bottom" content="Star the repo on GitHub">
    <a
      href={REPO}
      {...away(REPO)}
      className="group flex h-8 items-center gap-2 rounded-full border border-line bg-field pr-1 pl-3 text-[12.5px] font-medium text-muted transition-[color,border-color,box-shadow,scale] duration-200 hover:border-[color-mix(in_srgb,var(--foreground)_22%,transparent)] hover:text-foreground hover:shadow-[0_2px_8px_-3px_rgb(0_0_0/0.14)] active:scale-[0.97]"
    >
      <Icon icon={GithubIcon} size={14} />
      <span>
        <span className="max-sm:hidden">Star on GitHub</span>
        <span className="sm:hidden">Star</span>
      </span>
      <span className="flex h-6 items-center gap-1 rounded-full bg-well pr-2 pl-1.5 font-mono text-[11.5px] tabular-nums">
        <span className="relative grid size-3.5 place-items-center">
          <Icon icon={StarIcon} size={13} className="transition-[opacity,scale] duration-300 group-hover:scale-50 group-hover:opacity-0" />
          <Icon
            icon={StarSolidIcon}
            size={13}
            className="absolute scale-50 text-ember opacity-0 transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-100 group-hover:opacity-100"
          />
        </span>
        {stars ? <span>{stars.toLocaleString("en")}</span> : null}
      </span>
    </a>
    </Tip>
  );
}

const NAV = [
  { id: "install", label: "Install" },
  { id: "playground", label: "Playground" },
  { id: "how", label: "How it works" },
  { id: "api", label: "API" },
];
const NAV_IDS = NAV.map((n) => n.id);

/**
 * The bar floats over the top of the column. Once you scroll it firms up, and a fuse along its
 * foot burns as you read down the page, a spark at its tip.
 */
function Header({ lit, dark, toggle }: { lit: boolean; dark: boolean; toggle: (e: MouseEvent) => void }) {
  const active = useActive(NAV_IDS);
  const bar = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const links = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [over, setOver] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [spot, setSpot] = useState<{ left: number; width: number } | null>(null);
  const target = over ?? active;

  // How far down the page you are, written straight to the bar so scrolling never re-renders.
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const room = document.documentElement.scrollHeight - innerHeight;
      const p = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0;
      bar.current?.style.setProperty("--p", p.toFixed(4));
      setScrolled(scrollY > 8);
    };
    const on = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(frame);
    };
  }, []);

  // The highlight slides to the section you're in, or the link you're over.
  useLayoutEffect(() => {
    const place = () => {
      const el = target ? links.current[target] : null;
      setSpot(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [target]);

  return (
    <header className="pointer-events-none sticky top-0 z-40 px-3 pt-3 sm:pt-4">
      <div
        ref={bar}
        className={cn(
          "pointer-events-auto relative mx-auto flex h-[52px] max-w-[768px] items-center gap-2 rounded-2xl border pr-2 pl-2.5 backdrop-blur-xl backdrop-saturate-150 transition-[background-color,border-color,box-shadow] duration-300 [--p:0]",
          scrolled
            ? "border-[color-mix(in_srgb,var(--foreground)_11%,transparent)] bg-[color-mix(in_srgb,var(--field)_86%,transparent)] shadow-[0_1px_1px_rgb(0_0_0/0.03),0_8px_24px_-12px_rgb(40_25_10/0.22)] dark:shadow-[0_1px_1px_rgb(0_0_0/0.3),0_10px_30px_-12px_rgb(0_0_0/0.7)]"
            : "border-line bg-[color-mix(in_srgb,var(--field)_55%,transparent)]",
        )}
      >
        <Tip side="bottom" content="Back to the top">
        <a
          href="#top"
          aria-label="Safety Match, back to the top"
          className="group flex h-9 items-center gap-2.5 rounded-xl pr-3 pl-1 text-[14px] font-semibold tracking-[-0.03em] transition-[background-color,scale] duration-200 hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)] active:scale-[0.98]"
        >
          <AppIcon
            lit={lit}
            className={cn(
              "size-8 rounded-[9px] transition-[rotate,scale,filter] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-rotate-[4deg] group-hover:scale-[1.04]",
              lit
                ? "drop-shadow-[0_0_8px_color-mix(in_srgb,var(--ember)_55%,transparent)]"
                : "drop-shadow-[0_1px_1.5px_rgb(40_20_5/0.22)]",
            )}
          />
          <span className="max-[380px]:sr-only">Safety Match</span>
        </a>
        </Tip>

        <span aria-hidden className="h-5 w-px bg-line max-md:hidden" />

        <nav ref={nav} aria-label="Sections" onPointerLeave={() => setOver(null)} className="relative flex items-center max-md:hidden">
          <span
            aria-hidden
            className={cn(
              "absolute top-1/2 h-8 -translate-y-1/2 rounded-[10px] bg-well transition-[left,width,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
              spot ? "opacity-100" : "opacity-0",
            )}
            style={spot ?? undefined}
          />
          {NAV.map((n) => (
            <a
              key={n.id}
              ref={(el) => {
                links.current[n.id] = el;
              }}
              href={`#${n.id}`}
              onPointerEnter={() => setOver(n.id)}
              onFocus={() => setOver(n.id)}
              onBlur={() => setOver(null)}
              aria-current={active === n.id ? "true" : undefined}
              className={cn(
                "relative flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium transition-colors duration-200",
                target === n.id ? "text-foreground" : "text-subtle",
              )}
            >
              {n.label}
              {/* The section you're in carries a small ember mark. */}
              <span
                aria-hidden
                className={cn("size-1 rounded-full bg-ember transition-[opacity,scale] duration-300", active === n.id ? "scale-100 opacity-100" : "scale-0 opacity-0")}
              />
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <StarLink />
          <Tip side="bottom" content={dark ? "Light mode" : "Dark mode"}>
            <button
              type="button"
              onClick={toggle}
              aria-label={dark ? "Switch to light" : "Switch to dark"}
              className="group grid size-9 place-items-center rounded-xl text-subtle transition-[color,background-color,scale] duration-200 hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground active:scale-90"
            >
              <span key={String(dark)} className="grid animate-[swap-in_260ms_cubic-bezier(0.16,1,0.3,1)]">
                <Icon
                  icon={dark ? SunIcon : MoonIcon}
                  size={16}
                  className={cn("transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]", dark ? "group-hover:rotate-45" : "group-hover:-rotate-[18deg]")}
                />
              </span>
            </button>
          </Tip>
        </div>

        {/* The fuse: how far down the page you've read, burning along the bar's foot. */}
        <span aria-hidden className="pointer-events-none absolute inset-x-4 -bottom-px h-px overflow-visible">
          <span
            className="absolute inset-0 origin-left bg-[linear-gradient(90deg,transparent,var(--ember)_30%,var(--ember))] transition-opacity duration-300"
            style={{ scale: "var(--p) 1", opacity: scrolled ? 1 : 0 }}
          />
          <span
            className="absolute top-1/2 size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffd29a] shadow-[0_0_6px_2px_color-mix(in_srgb,var(--ember)_70%,transparent)] transition-opacity duration-300"
            style={{ left: "calc(var(--p) * 100%)", opacity: scrolled ? 1 : 0 }}
          />
        </span>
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
        <Intro status={status} struck={struck} />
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
