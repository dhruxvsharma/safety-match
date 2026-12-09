"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type MatchState = "idle" | "lit" | "fired";

export interface SafetyMatchProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** The action, printed on the striker. */
  children?: React.ReactNode;
  /** How long a struck match burns, in ms, before it goes out on its own. */
  burnTime?: number;
  /** Fired the moment a match catches. */
  onStrike?: () => void;
  /** Fired when a lit match burns down, or is dropped, before it was used. */
  onBurnOut?: () => void;
}

/** Length of the matchstick, head to fingers, in px. */
const MATCH_LENGTH = 76;
/**
 * The head: a bead of red phosphorus paste the stick was dipped in, a little fuller
 * underneath where it hung to dry, with a neck that runs down onto the wood.
 */
const HEAD_PATH =
  "M-6.5 0.35C-6.6-2.3-4.6-4.35-1.1-4.45C2.1-4.55 4.3-3.95 5.9-3.05C7.1-2.55 8.3-2.45 10.4-2.42L10.4 2.42C8.7 2.47 7.4 2.75 6.2 3.35C4.6 4.35 2.5 5.05-0.9 4.95C-4.4 4.85-6.4 3.05-6.5 0.35Z";
/**
 * How far a burn front has got across the head, 0 to 1, `ms` after it set off: it races
 * out from where the head struck and slows as it reaches the far side.
 */
const spread = (ms: number, pace: number) => (ms <= 0 ? 0 : Math.min(1, 1.05 * (1 - Math.exp(-ms / pace))));
/**
 * Each stage of the burn: when it sets off after the strike, how quickly it spreads, how
 * soft its edge is. Glowing, cooling to ember red, scorched brown, black.
 */
const FRONTS = [
  { name: "glow", lag: 0, pace: 340, edge: 5 },
  { name: "ember", lag: 260, pace: 480, edge: 3.2 },
  { name: "scorch", lag: 560, pace: 560, edge: 3.6 },
  { name: "black", lag: 950, pace: 560, edge: 3 },
];
/**
 * Marks left by every match struck here before: pale scuffs where the grit was rubbed
 * back, dark streaks of paste, and the odd sooty smudge. Positions are fractions of the
 * striker's width and height, so they hold at any size.
 */
const OLD_MARKS: { x: number; y: number; length: number; tone: "pale" | "dark" | "soot"; tilt: number }[] = [
  { x: 0.08, y: 0.42, length: 0.34, tone: "pale", tilt: -0.6 },
  { x: 0.2, y: 0.55, length: 0.42, tone: "pale", tilt: 0.4 },
  { x: 0.36, y: 0.47, length: 0.3, tone: "pale", tilt: -0.3 },
  { x: 0.52, y: 0.6, length: 0.36, tone: "pale", tilt: 0.5 },
  { x: 0.6, y: 0.4, length: 0.3, tone: "pale", tilt: -0.4 },
  { x: 0.14, y: 0.5, length: 0.18, tone: "dark", tilt: 0.3 },
  { x: 0.44, y: 0.53, length: 0.22, tone: "dark", tilt: -0.2 },
  { x: 0.7, y: 0.48, length: 0.16, tone: "dark", tilt: 0.6 },
  { x: 0.3, y: 0.62, length: 0.1, tone: "dark", tilt: -0.5 },
  { x: 0.83, y: 0.52, length: 0.05, tone: "soot", tilt: 0 },
  { x: 0.24, y: 0.45, length: 0.04, tone: "soot", tilt: 0 },
];
/** Ink on rough card never lands solid: a little of the grit shows through the print. */
const INK_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><filter id="i" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="8" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -7 0 0 0 5.6"/></filter><rect width="90" height="90" filter="url(#i)"/></svg>',
)}")`;
const INK: React.CSSProperties = {
  maskImage: INK_MASK,
  maskSize: "90px 90px",
  WebkitMaskImage: INK_MASK,
  WebkitMaskSize: "90px 90px",
};
/** Grit scored along one direction: strands that break and pick up again. */
const SCRATCH_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="12"><filter id="s" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency="0.05 0.9" numOctaves="2" seed="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4.5 0 0 0 -1.6"/></filter><rect width="120" height="12" filter="url(#s)"/></svg>',
)}")`;
/** Paper grain for the sleeve: long soft fibres. */
const PAPER = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="p" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.25" numOctaves="3" seed="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.9  0 0 0 0.9 -0.36"/></filter><rect width="160" height="160" filter="url(#p)"/></svg>',
)}")`;
/** What the box says when something needs saying. Printed as briefly as a matchbox would. */
const HINTS = {
  /** Pressed without a lit match. */
  strike: "Strike to light",
  /** Pressed again, and again: the box gets a little more specific each time. */
  again: ["Strike to light", "Scrape it across", "Quick and firm"],
  /** Keep tapping past all that and the box gives up and strikes it for you. */
  fine: "Fine, I'll do it",
  /** Swung so hard the flame went out. */
  blown: "Blown out",
  /** Burnt down to the fingers. */
  burnt: "Burnt out",
};
/** The letterpress: ink pressed into the card, catching light on the lower lip of the dent. */
const PRESSED = "0 -0.5px 0 rgb(0 0 0 / 0.55), 0 0.75px 0 rgb(255 232 205 / 0.1)";
/** The demonstrated stroke: how long it all lasts, and the share of it spent moving. */
const TEACH_MS = 1600;
const TEACH_RUN = 0.34;
/**
 * Pressed with a lit match, the strip itself catches, burns through to nothing, and a
 * fresh strip slides in. In ms from the press: the heat takes a moment to catch, the
 * fire crosses the strip, the char behind it burns through, and the new strip arrives.
 */
const CATCH_MS = 260;
const SPREAD_MS = 1150;
const HOLE_AT = 560;
const HOLE_MS = 1700;
const RENEW_AT = HOLE_AT + HOLE_MS + 190;
const RENEW_MS = 620;
/**
 * The two fields the burn keys off, each a gradient falling away from the spot with
 * noise in it. The fire's is mostly distance, so it spreads as a ring with a wandering
 * edge; the burn-through's is mostly noise, so the char goes through in patches that
 * open and run together, sooner nearer the spot. Kept under 1, where filters clamp.
 */
const FIELDS = {
  burn: { freq: "0.07 0.11", octaves: 3, seed: 23, grad: 0.86, noise: 0.12 },
  hole: { freq: "0.05 0.085", octaves: 4, seed: 5, grad: 0.56, noise: 0.42 },
} as const;
/**
 * The layers of the burn, each a threshold on one of the fields: browning just ahead
 * of the fire, the hot edge, char behind it; then in the char, a rim of embers round
 * where it's burning through, and the hole. `soft` is the edge's width: px for the
 * fire, field units for the burn-through.
 */
const STRIP_LAYERS = [
  { name: "brown", field: "burn", soft: 16 },
  { name: "glow", field: "burn", soft: 2.6 },
  { name: "char", field: "burn", soft: 2.2 },
  { name: "rim", field: "hole", soft: 0.012 },
  { name: "hole", field: "hole", soft: 0.008 },
] as const;
/** Longest pause between taps that still counts them as one impatient run, in ms. */
const NUDGE_GAP = 3000;
/** Where along the strip's height the demonstrated stroke runs: under the print. */
const TEACH_LANE = 0.77;
/** Blisters raised on the paste as it scorches: x, y, size, tilt. */
const BLISTERS: [number, number, number, number][] = [
  [-4.6, -0.6, 0.55, 20],
  [-3.4, -2.6, 0.38, -30],
  [-1.9, -1.1, 0.48, 10],
  [-0.8, -3.3, 0.32, 40],
  [0.6, -1.8, 0.42, -15],
  [1.8, 0.2, 0.36, 25],
  [-2.6, 1.6, 0.46, -40],
  [-0.4, 2.7, 0.34, 5],
  [2.9, 2.2, 0.3, 30],
  [3.6, -1.4, 0.4, -20],
  [5.3, 0.6, 0.32, 15],
  [7, -1.1, 0.26, -10],
  [-4.9, 1.9, 0.3, 35],
  [0.3, 0.9, 0.28, -25],
];
/** Where the dip ended: a thin skin of paste running onto the wood, ragged at its edge. */
const COLLAR_PATH =
  "M9.6 -2.42H10.9C11.3 -1.9 11.1 -1.2 11.5 -0.6C11.8 0 11.3 0.7 11.7 1.3C11.9 1.8 11.4 2.2 11.2 2.42H9.6Z";
/** The stick: square-cut, its corners just softened, the far end sawn off flat. */
const STICK_PATH = `M2 -2.3H${MATCH_LENGTH + 1.4}Q${MATCH_LENGTH + 2} -2.3 ${MATCH_LENGTH + 2} -1.7V1.7Q${MATCH_LENGTH + 2} 2.3 ${MATCH_LENGTH + 1.4} 2.3H2Z`;
/** How the match is held: tilted down and to the right of its head, in degrees. */
const MATCH_ANGLE = 34;
/** How fast the head must cross the striker to catch, in px/ms. */
const STRIKE_SPEED = 0.75;
/** Above this, the head throws sparks without catching. */
const SPARK_SPEED = 0.32;
/** How far one stroke must travel before it can catch, in px. */
const STRIKE_DISTANCE = 28;
/** The striker sits inside the printed sleeve by this much. */
const INSET = 3;
/** Room around the button for sparks and smoke to fly into. */
const PAD = 64;
/** After the action fires, the striker rests for this long. */
const COOLDOWN = RENEW_AT + RENEW_MS;
/** A match balances about here, px from the head: the head is the heavy end. */
const BALANCE = 30;
/** A dropped match falls for this long, in s, fading out over the end of it. */
const FALL_S = 0.95;
/**
 * A fresh match is drawn from the box: it slides lengthwise into the fingers off the
 * box, then lifts to the hold, swinging into the grip. `ARRIVE_MS` is the whole move;
 * the rest are the shares of it each part takes, and how far it comes from.
 */
const ARRIVE_MS = 520;
/** How far back along the stick, towards the hand, the head starts, in px. */
const ARRIVE_SLIDE = 22;
/** And how far below its line, so it comes up in a slight curve rather than a ruled line. */
const ARRIVE_DROP = 5;
/** It comes in pointing a little further down, from the box, and swings up to the hold. */
const ARRIVE_TURN = 11;
/** Shares of the move: sliding in, fading in, and lifting off the box (start and end). */
const ARRIVE_SLIDE_END = 0.7;
const ARRIVE_FADE_END = 0.3;
const ARRIVE_LIFT = [0.18, 1] as const;
/** After the old match drops, the hand is empty this long before the next comes. */
const REFILL_MS = 200;
/** Pressing mid-arrival hurries the match into the hand this many times faster. */
const ARRIVE_HURRY = 4;
/** Waits longer than this show the system pointer, so the hand is never simply gone. */
const BARE_HAND_MS = 600;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** Most loose bits of flame (the strike's fireball, wisps off the tip) alive at once. */
const LICKS = 96;
/** Points along the flame's spine, root to tip. */
const SPINE = 9;
/** Above this speed through the air (px/s) the flame starts to struggle. */
const GALE = 900;
/** Eases 0 → 1 between `from` and `to`. */
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Where the paste ends and bare wood begins, along the stick. */
const NECK = 9;
/** The part of the burn spent on the head, before the wood takes over. */
const HEAD_SHARE = 0.3;
/**
 * How far the fire has eaten down the stick. While the head burns it works back through
 * the paste to the neck, heating the wood there; once the head is spent it carries on
 * down the wood without a pause.
 */
const creep = (burn: number) => {
  const woodRate = (MATCH_LENGTH * 0.72 - NECK) / (1 - HEAD_SHARE);
  if (burn >= HEAD_SHARE) return NECK + (burn - HEAD_SHARE) * woodRate;
  // Easing in from a standstill, and arriving at the neck already at the wood's pace,
  // so there's no lurch where one hands over to the other.
  const span = HEAD_SHARE - 0.1;
  const power = (woodRate * span) / NECK;
  return NECK * Math.pow(clamp((burn - 0.1) / span, 0, 1), power);
};
/** A crack in the charcoal: across the grain, rarely all the way, never quite square. */
type Crack = { x: number; tilt: number; top: number; bottom: number };
/** Each match chars its own way. */
const crackle = (): Crack[] => {
  const cracks: Crack[] = [];
  for (let x = 10 + Math.random() * 1.5; x < MATCH_LENGTH; x += 1.6 + Math.random() * 2.8) {
    const across = Math.random();
    cracks.push({
      x,
      tilt: (Math.random() - 0.5) * 1.6,
      top: across < 0.45 ? -0.1 - Math.random() * 0.6 : -1,
      bottom: across > 0.55 ? 0.1 + Math.random() * 0.6 : 1,
    });
  }
  return cracks;
};
/** 0 below `from`, 1 above `to`, a straight ramp between. */
const ramp = (value: number, from: number, to: number) => clamp((value - from) / (to - from), 0, 1);
/**
 * The colour of something burning at a given heat, 0 (barely glowing) to 1 (white-hot):
 * deep red, red-orange, orange, yellow, then nearly white.
 */
const HEAT: [number, number, number, number][] = [
  [0, 70, 12, 6],
  [0.12, 150, 32, 10],
  [0.3, 228, 82, 22],
  [0.5, 255, 146, 46],
  [0.72, 255, 206, 110],
  [0.88, 255, 236, 178],
  [1, 255, 250, 232],
];
const heatColor = (heat: number) => {
  const h = clamp(heat, 0, 1);
  for (let i = 1; i < HEAT.length; i++) {
    const [h1, r1, g1, b1] = HEAT[i];
    if (h <= h1) {
      const [h0, r0, g0, b0] = HEAT[i - 1];
      const t = (h - h0) / (h1 - h0);
      return `${Math.round(r0 + (r1 - r0) * t)}, ${Math.round(g0 + (g1 - g0) * t)}, ${Math.round(b0 + (b1 - b0) * t)}`;
    }
  }
  return "255, 250, 232";
};
/** How wide the flame is along its length: a rounded base, full low down, drawn to a point. */
const flameWidth = (u: number) => Math.pow(Math.sin(Math.PI * Math.min(1, (u + 0.14) / 1.14)), 0.7) * (1 - 0.5 * u);

/** A spark falls from the strike; an ember floats up off the flame, wavering. */
/** `flake`: a bit of glowing charcoal that drops off the burnt stick and tumbles down. */
/** `ash`: a flake of burnt paper lifting off the strip, `size` across. */
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
  ember: boolean;
  wobble: number;
  flake?: boolean;
  ash?: boolean;
  size?: number;
};
/**
 * A loose bit of flame: the fireball of a strike, or a wisp torn off the tip. It has
 * no fuel, so it only cools: from `heat` down to nothing over its life.
 */
type Lick = { x: number; y: number; vx: number; vy: number; r0: number; age: number; life: number; heat: number };
/**
 * A spent match let go of: a copy of the match, tumbling about its balance point as it
 * falls away. `heat` is the coal left on its end, which glows and smokes as it falls.
 */
type Fallen = {
  el: SVGSVGElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  age: number;
  alpha: number;
  heat: number;
  tip: number;
  smokeDue: number;
  /** The copy's own glowing parts, and how bright each was when it was let go. */
  embers: { node: Element; base: number }[];
  heat0: number;
  /** Whether the coal is still over the effect canvases. */
  inReach: boolean;
  /** How much the rushing air is brightening the coal. */
  fanned: number;
  tipX: number;
  tipY: number;
};
/** A point on the flame's spine. */
type Node = { x: number; y: number; vx: number; vy: number };
/** Smoke. `tint` is its colour; `curl` sets how it wavers as it rises. */
type Puff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  grow: number;
  life: number;
  age: number;
  alpha: number;
  tint: string;
  curl: number;
};


/** A used box: a few old scuffs from earlier strikes, worn into the grit. */
function wear(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = "round";
  // Hairline scratches: the canvas is drawn at device pixels, so widths scale by dpr.
  const dpr = w / Math.max(1, canvas.offsetWidth || w);
  for (let i = 0; i < 9; i++) {
    const y = h * (0.3 + Math.random() * 0.45);
    const x = w * (0.15 + Math.random() * 0.55);
    const len = w * (0.04 + Math.random() * 0.12);
    ctx.strokeStyle = `rgba(226, 204, 184, ${0.025 + Math.random() * 0.04})`;
    ctx.lineWidth = (0.35 + Math.random() * 0.4) * dpr;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * h * 0.06);
    ctx.stroke();
  }
}

export const SafetyMatch = React.forwardRef<HTMLButtonElement, SafetyMatchProps>(
  (
    {
      children = "Light",
      burnTime = 8000,
      onStrike,
      onBurnOut,
      onClick,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onPointerEnter,
      onPointerLeave,
      onKeyDown,
      onBlur,
      className,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const reduceMotion = useReducedMotion() ?? false;
    const rawId = React.useId();
    const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

    const [state, setState] = React.useState<MatchState>("idle");
    const [hint, setHint] = React.useState(false);
    const [hintText, setHintText] = React.useState(HINTS.strike);
    const hintTimerRef = React.useRef<number | undefined>(undefined);
    // Bumped on every showing, so a new hint rolls in even if one is already up.
    const [hintShow, setHintShow] = React.useState(0);
    const hintRef = React.useRef<HTMLSpanElement | null>(null);
    const wordRef = React.useRef<HTMLSpanElement | null>(null);
    const pressRef = React.useRef<HTMLSpanElement | null>(null);
    const windowRef = React.useRef<HTMLSpanElement | null>(null);
    const chevronRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    // What the print is showing: the label, a hint, or the prompt to press once it's lit.
    // Pressed, the prompt stays put while the strip burns. Once it's gone the label turns
    // back to the word out of sight, ready on the fresh strip.
    const [renewing, setRenewing] = React.useState(false);
    const showing: "word" | "hint" | "press" = hint
      ? "hint"
      : state === "lit" || (state === "fired" && !renewing)
        ? "press"
        : "word";
    const shownRef = React.useRef(showing);
    const nudgesRef = React.useRef(0);
    const lastNudgeRef = React.useRef(0);
    const teachRef = React.useRef<HTMLSpanElement | null>(null);
    const stateRef = React.useRef<MatchState>("idle");
    const go = (next: MatchState) => {
      stateRef.current = next;
      setState(next);
    };

    const buttonRef = React.useRef<HTMLButtonElement | null>(null);
    const strikerRef = React.useRef<HTMLSpanElement | null>(null);
    const streakRef = React.useRef<HTMLCanvasElement | null>(null);
    const fxRef = React.useRef<HTMLCanvasElement | null>(null);
    const matchRef = React.useRef<SVGSVGElement | null>(null);
    const charRef = React.useRef<SVGPathElement | null>(null);
    const emberRef = React.useRef<SVGGElement | null>(null);
    const browningRef = React.useRef<SVGRectElement | null>(null);
    const unburntRef = React.useRef<SVGPathElement | null>(null);
    const hotCracksRef = React.useRef<SVGPathElement | null>(null);
    const coldCracksRef = React.useRef<SVGPathElement | null>(null);
    const burntRef = React.useRef<SVGGElement | null>(null);
    /** The burn's fronts across the head: glowing, scorched, black. */
    const frontRefs = React.useRef<(SVGFEComponentTransferElement | null)[]>([]);
    const incandescentRef = React.useRef<SVGGElement | null>(null);
    const headEmbersRef = React.useRef<SVGPathElement | null>(null);
    const cracksRef = React.useRef<SVGPathElement | null>(null);
    const nearShadowRef = React.useRef<SVGGElement | null>(null);
    const farShadowRef = React.useRef<SVGGElement | null>(null);
    const flameRef = React.useRef<HTMLCanvasElement | null>(null);
    const flameShadowRef = React.useRef<SVGGElement | null>(null);
    const ashRef = React.useRef<SVGPathElement | null>(null);
    const ashFadeRef = React.useRef<SVGLinearGradientElement | null>(null);
    const ringRef = React.useRef<HTMLSpanElement | null>(null);
    const rimRef = React.useRef<SVGEllipseElement | null>(null);
    const warmRef = React.useRef<SVGRectElement | null>(null);
    const glowRef = React.useRef<HTMLSpanElement | null>(null);
    const scorchRef = React.useRef<HTMLSpanElement | null>(null);
    const burnRef = React.useRef<HTMLSpanElement | null>(null);
    const burnGlowRef = React.useRef<SVGGElement | null>(null);
    const emberRimRef = React.useRef<SVGGElement | null>(null);
    const renewEdgeRef = React.useRef<HTMLSpanElement | null>(null);
    const burnReachRef = React.useRef<SVGRadialGradientElement | null>(null);
    const burnFrontRefs = React.useRef<(SVGFEComponentTransferElement | null)[]>([]);
    const coalsRef = React.useRef<SVGGElement | null>(null);
    const labelRef = React.useRef<HTMLSpanElement | null>(null);
    const timersRef = React.useRef<number[]>([]);
    /** The animation loop from the latest render. */
    const frameRef = React.useRef<(now: number) => void>(() => {});

    /** Everything the animation loop reads and writes, outside React. */
    const sim = React.useRef({
      /** Whether a match should be in the hand at all. */
      present: false,
      /** Not before this time: a fresh match takes a beat to come out of the box. */
      readyAt: 0,
      alpha: 0,
      over: false,
      pointerType: "mouse",
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      lastT: 0,
      /** Smoothed horizontal speed, px/ms: swings the match and leans the flame. */
      vx: 0,
      speed: 0,
      angle: MATCH_ANGLE,
      angleVel: 0,
      pressed: false,
      /** Eased 0 → 1 as the match goes from held above the box to pressed against it. */
      press: 0,
      /** Eased 0 → 1 as the head blackens after it catches. */
      headChar: 0,
      /** How long the head has been burning, ms: drives its flare, scorch and blackening. */
      headAge: 0,
      /** How hot the burning edge of the wood is: 1 while lit, dying slowly after. */
      emberHeat: 0,
      woodSeed: Math.random() * 10,
      cracks: crackle(),
      moved: 0,
      stroke: 0,
      lit: false,
      litAt: 0,
      burn: 0,
      spent: false,
      shakeAt: 0,
      /** A fresh match being brought up into the fingers, from `readyAt`. */
      arriving: false,
      /** How far through its arrival it is, 0 to 1. */
      arriveP: 0,
      /** The wait for this match is a long one: show the system pointer meanwhile. */
      longWait: false,
      /** The system pointer is showing. */
      bare: false,
      flash: 0,
      /** The strip burning: where it caught (in the strip's own px), when, and how far the fire must go. */
      stripBurn: null as null | { x: number; y: number; t0: number; reach: number; w: number; h: number; seated?: boolean },
      /** Flames licking up off the burning edge. */
      blaze: [] as Lick[],
      fallen: [] as Fallen[],
      blazeDue: 0,
      fumeDue: 0,
      ashDue: 0,
      flashX: 0,
      flashY: 0,
      lastPuff: 0,
      streakAt: -1e9,
      frameT: 0,
      frameDt: 1 / 60,
      raf: 0,
      auto: null as null | { fromX: number; toX: number; y: number; t0: number; duration: number },
      sparks: [] as Spark[],
      licks: [] as Lick[],
      /** The flame's size as drawn: eases up and down, so it never pops in or out. */
      flameSize: 0,
      /** Where the flame's root is: it slides after the burning edge, never jumps. */
      rootX: 0,
      rootY: 0,
      /** How fast the root is moving through the air, px/s. */
      rootVX: 0,
      rootVY: 0,
      /** How far down the stick the root sits. */
      rootAlong: 1,
      spine: Array.from({ length: SPINE }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })) as Node[],
      /** How hard the air is pulling at the flame; past 1 it blows out. */
      strain: 0,
      /** Light the head brings to the grit (0..1), and the glints its movement stirs up. */
      rake: 0,
      glint: 0,
      glintX: 0,
      glintY: 0,
      /** Fractional wisps owed to the tip, carried between frames. */
      wispDue: 0,
      puffs: [] as Puff[],
    });

    const setButtonRef = (node: HTMLButtonElement | null) => {
      buttonRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };

    const later = (fn: () => void, ms: number) => {
      timersRef.current.push(window.setTimeout(fn, ms));
    };

    // Size the canvases to the button, at the screen's pixel density.
    React.useLayoutEffect(() => {
      const button = buttonRef.current;
      const striker = strikerRef.current;
      if (!button || !striker) return;
      const fit = () => {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        for (const canvas of [fxRef.current, flameRef.current]) {
          if (!canvas) continue;
          canvas.width = Math.round((button.offsetWidth + PAD * 2) * dpr);
          canvas.height = Math.round((button.offsetHeight + PAD * 2) * dpr);
        }
        const streak = streakRef.current;
        if (streak) {
          const w = Math.round(striker.offsetWidth * dpr);
          const h = Math.round(striker.offsetHeight * dpr);
          if (streak.width !== w || streak.height !== h) {
            streak.width = w;
            streak.height = h;
            wear(streak);
          }
        }
      };
      fit();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(fit);
      observer.observe(button);
      return () => observer.disconnect();
    }, []);

    React.useEffect(() => {
      const timers = timersRef.current;
      const s = sim.current;
      return () => {
        if (s.raf) cancelAnimationFrame(s.raf);
        s.raf = 0;
        timers.forEach((timer) => window.clearTimeout(timer));
      };
    }, []);

    /** The head drags across the grit and leaves pale scratches behind it. */
    const scratch = (x0: number, y0: number, x1: number, y1: number, speed: number) => {
      const canvas = streakRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const dpr = canvas.width / Math.max(1, strikerRef.current?.offsetWidth ?? 1);
      const ox = INSET;
      const oy = INSET;
      ctx.lineCap = "round";
      // A slow drag presses hard and scores deeper; a fast one skims. Each pass is a
      // couple of hairline scratches, broken where the grit didn't take the mark.
      const weight = clamp(1.2 - speed * 0.6, 0.35, 1.1);
      for (let i = 0; i < 2; i++) {
        if (Math.random() < 0.25) continue;
        const jitter = (i - 0.5) * 0.9 + (Math.random() - 0.5) * 0.6;
        ctx.strokeStyle = `rgba(226, 204, 186, ${(0.05 + Math.random() * 0.07) * weight})`;
        ctx.lineWidth = (0.35 + Math.random() * 0.45) * dpr;
        ctx.beginPath();
        ctx.moveTo((x0 - ox) * dpr, (y0 - oy + jitter) * dpr);
        ctx.lineTo((x1 - ox) * dpr, (y1 - oy + jitter) * dpr);
        ctx.stroke();
      }
      sim.current.streakAt = performance.now();
    };

    const spark = (x: number, y: number, count: number, spread = 1, dirX = 0) => {
      if (reduceMotion) return;
      const s = sim.current;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4 * spread;
        const v = 90 + Math.random() * 260;
        s.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * v - dirX * 120,
          vy: Math.sin(angle) * v,
          life: 0.25 + Math.random() * 0.35,
          age: 0,
          ember: false,
          wobble: 0,
        });
      }
    };

    /** Embers: specks of glowing ash carried up by the heat, wavering as they cool. */
    const ember = (x: number, y: number, count: number, spread = 1) => {
      if (reduceMotion) return;
      const s = sim.current;
      for (let i = 0; i < count; i++) {
        s.sparks.push({
          x: x + (Math.random() - 0.5) * 4 * spread,
          y,
          vx: (Math.random() - 0.5) * 34 * spread,
          vy: -(26 + Math.random() * 44) * spread,
          life: 0.7 + Math.random() * 0.9,
          age: 0,
          ember: true,
          wobble: Math.random() * Math.PI * 2,
        });
      }
    };

    const puff = (x: number, y: number, count: number, size = 1, vx = 0, vy = 0, tint = "205, 200, 194") => {
      if (reduceMotion) return;
      const s = sim.current;
      for (let i = 0; i < count; i++) {
        s.puffs.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y - Math.random() * 6,
          vx: (Math.random() - 0.5) * 14 + vx,
          vy: -18 - Math.random() * 26 + vy,
          r: (3 + Math.random() * 4) * size,
          grow: (10 + Math.random() * 12) * size,
          life: 0.9 + Math.random() * 0.8,
          age: 0,
          alpha: (0.16 + Math.random() * 0.1) * size,
          tint,
          curl: Math.random() * Math.PI * 2,
        });
      }
    };

    /** A rolling fireball of fresh flame: the head flaring as it catches. */
    const burst = (x: number, y: number, count: number, power: number) => {
      if (reduceMotion) return;
      const s = sim.current;
      for (let i = 0; i < count; i++) {
        if (s.licks.length >= LICKS) s.licks.shift();
        // Blown outward from the head, braked hard by the air, then carried up:
        // a ball that blooms and billows rather than a spray.
        const angle = Math.random() * Math.PI * 2;
        const v = (40 + Math.random() * 90) * power;
        s.licks.push({
          x: x + Math.cos(angle) * 2,
          y: y - 2 + Math.sin(angle) * 2,
          vx: Math.cos(angle) * v + clamp(s.vx * 40, -40, 40),
          vy: Math.sin(angle) * v * 0.7 - 30 * power,
          r0: (6 + Math.random() * 6) * power,
          age: 0,
          life: 0.3 + Math.random() * 0.3,
          heat: 1,
        });
      }
    };

    /** Where the flame sits: the head, then creeping down the stick as it burns. */
    const burnPoint = () => {
      const s = sim.current;
      const a = (s.angle * Math.PI) / 180;
      const along = creep(s.burn) + 1;
      return { x: s.x + Math.cos(a) * along, y: s.y + Math.sin(a) * along };
    };

    const kick = () => {
      const s = sim.current;
      if (!s.raf) s.raf = requestAnimationFrame((now) => frameRef.current(now));
    };

    const freshMatch = (delay: number) => {
      const s = sim.current;
      s.lit = false;
      s.spent = false;
      s.burn = 0;
      s.alpha = 0;
      s.readyAt = performance.now() + delay;
      s.arriving = !reduceMotion;
      s.arriveP = 0;
      s.longWait = delay > BARE_HAND_MS;
      // It comes in turned down from the box: start it there, so the swing up is its own.
      if (!reduceMotion) {
        s.angle = MATCH_ANGLE + ARRIVE_TURN;
        s.angleVel = 0;
      }
      s.headChar = 0;
      s.headAge = 0;
      s.emberHeat = 0;
      s.woodSeed = Math.random() * 10;
      s.cracks = crackle();
    };

    /**
     * Let go of the match: it falls away, trailing smoke if it was burning. The next
     * comes `refill` ms later.
     */
    const dropMatch = (refill = REFILL_MS) => {
      const s = sim.current;
      const match = matchRef.current;
      const button = buttonRef.current;
      if (match && button && s.alpha > 0.05) {
        const ghost = match.cloneNode(true) as SVGSVGElement;
        // The copy keeps its own clips and gradients: the live match's are about to
        // reset for the next one.
        const suffix = `-fallen${Math.round(performance.now())}`;
        ghost.querySelectorAll("[id]").forEach((node) => node.setAttribute("id", node.id + suffix));
        ghost.querySelectorAll("*").forEach((node) => {
          for (const name of ["fill", "stroke", "filter", "clip-path", "mask"]) {
            const value = node.getAttribute(name);
            if (value?.includes("url(#")) node.setAttribute(name, value.replace(/url\(#([^)]+)\)/, `url(#$1${suffix})`));
          }
        });
        ghost.style.opacity = String(s.alpha);
        button.appendChild(ghost);
        if (reduceMotion) {
          const fade = ghost.animate([{ opacity: s.alpha }, { opacity: 0 }], { duration: 200 });
          fade.finished.then(
            () => ghost.remove(),
            () => ghost.remove(),
          );
        } else {
          // Out of the fingers, off the box: its shadow lifts away at once.
          ghost.querySelectorAll("[data-shadow]").forEach((node) =>
            node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-out", fill: "forwards" }),
          );
          // Let go with the flick's momentum: carried along with the hand, tossed up a
          // touch, and turning over, faster the harder it was moving.
          const a = (s.angle * Math.PI) / 180;
          const side = s.vx >= 0 ? 1 : -1;
          const hand = clamp(s.vx * 1000, -320, 320);
          s.fallen.push({
            el: ghost,
            x: s.x + Math.cos(a) * BALANCE,
            y: s.y + Math.sin(a) * BALANCE,
            vx: hand * 0.45 + side * (18 + Math.random() * 22),
            vy: -(70 + Math.random() * 40),
            angle: s.angle,
            spin: side * (200 + Math.random() * 160 + Math.abs(hand) * 0.6),
            age: 0,
            alpha: s.alpha,
            heat: s.lit ? 1 : s.emberHeat,
            tip: s.spent || s.lit ? creep(s.burn) + 1 : 0,
            smokeDue: 0,
            embers: Array.from(ghost.querySelectorAll("[data-ember]")).map((node) => ({
              node,
              base: parseFloat(node.getAttribute("opacity") ?? "0") || 0,
            })),
            heat0: Math.max(0.01, s.lit ? 1 : s.emberHeat),
            fanned: 1,
            inReach: true,
            tipX: s.x,
            tipY: s.y,
          });
          kick();
        }
      }
      if (s.lit) puff(burnPoint().x, burnPoint().y, 3, 0.8);
      freshMatch(refill);
    };

    /** Stand the flame up straight at the root, at rest. */
    const plantFlame = (x: number, y: number) => {
      const s = sim.current;
      s.rootX = x;
      s.rootY = y;
      s.rootAlong = 1;
      s.rootVX = 0;
      s.rootVY = 0;
      s.strain = 0;
      s.spine.forEach((node, i) => {
        node.x = x;
        node.y = y - i * 2;
        node.vx = 0;
        node.vy = 0;
      });
    };

    /** Swung too hard: the air tears the flame off and it's gone in a trail of smoke. */
    const blowOut = () => {
      const s = sim.current;
      s.lit = false;
      s.spent = true;
      s.strain = 0;
      s.spine.forEach((node, i) => {
        if (i % 2) puff(node.x, node.y, 1, 0.55, node.vx * 0.25, node.vy * 0.25);
      });
      go("idle");
      onBurnOut?.();
      showHint(HINTS.blown);
      later(() => {
        if (sim.current.spent) dropMatch();
      }, 900);
    };

    const ignite = (now: number) => {
      const s = sim.current;
      if (s.lit || stateRef.current === "fired") return;
      s.lit = true;
      s.litAt = now;
      s.burn = 0;
      s.flash = 1;
      s.flashX = s.x;
      s.flashY = s.y;
      plantFlame(s.x, s.y);
      spark(s.x, s.y, 22, 1.3, s.vx);
      burst(s.x, s.y, 22, 1);
      ember(s.x, s.y - 6, 9, 1.3);
      // The sulphur goes up in a pale, choking puff.
      puff(s.x, s.y - 4, 7, 1.35, 0, -10, "238, 236, 228");
      // A ring of light runs out across the box.
      if (!reduceMotion) {
        const ring = ringRef.current;
        if (ring) {
          ring.style.setProperty("--rx", `${(s.x - INSET).toFixed(1)}px`);
          ring.style.setProperty("--ry", `${(s.y - INSET).toFixed(1)}px`);
          ring.animate(
            [
              { opacity: 0.95, transform: "scale(0.25)" },
              { opacity: 0.5, transform: "scale(1)", offset: 0.4 },
              { opacity: 0, transform: "scale(1.9)" },
            ],
            { duration: 620, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
          );
        }
      }
      go("lit");
      nudgesRef.current = 0;
      // The print warms as the light comes up, then settles.
      if (!reduceMotion) {
        labelRef.current?.animate([{ color: "#ecdcbf" }, { color: "#ffcf8a", offset: 0.22 }, { color: "#ecdcbf" }], {
          duration: 1100,
          easing: "ease-out",
        });
      }
      onStrike?.();
      kick();
    };

    const burnOut = () => {
      const s = sim.current;
      const point = burnPoint();
      s.lit = false;
      s.spent = true;
      puff(point.x, point.y, 4, 0.9);
      go("idle");
      onBurnOut?.();
      showHint(HINTS.burnt);
      later(() => {
        if (sim.current.spent) dropMatch();
      }, 650);
    };

    /** Shake the match out: a flick of the wrist and the flame is gone. */
    const shakeOut = (then: () => void) => {
      const s = sim.current;
      s.shakeAt = performance.now();
      later(() => {
        const point = burnPoint();
        sim.current.lit = false;
        sim.current.spent = true;
        puff(point.x, point.y, 4, 0.9);
        later(then, 260);
      }, reduceMotion ? 0 : 300);
    };

    const putOut = () => {
      if (!sim.current.lit) return;
      go("idle");
      onBurnOut?.();
      shakeOut(() => dropMatch());
    };

    const fire = (event: React.MouseEvent<HTMLButtonElement>) => {
      const s = sim.current;
      const point = burnPoint();
      onClick?.(event);
      go("fired");
      // The flame touches the strip and it gives under the press. The heat browns a spot
      // and draws pale fumes off it, then it catches with a soft whoomp, and fire runs out
      // through the strip, the print and all. The char behind burns through in patches,
      // ringed with embers, flakes of ash lifting off, until there's nothing left; then
      // a fresh strip slides in. Most of it runs in the frame loop, off `stripBurn`.
      const button = buttonRef.current;
      const striker = strikerRef.current;
      const w = striker?.offsetWidth ?? 0;
      const h = striker?.offsetHeight ?? 0;
      const cx = clamp(point.x - INSET, 0, w);
      const cy = clamp(point.y - INSET, 0, h);
      const label = labelRef.current;
      if (label) label.style.textShadow = PRESSED;
      if (reduceMotion) {
        s.flash = 0.9;
        s.flashX = point.x;
        s.flashY = point.y;
        const scorch = scorchRef.current;
        scorch?.style.setProperty("--sx", `${cx}px`);
        scorch?.style.setProperty("--sy", `${cy}px`);
        scorch?.animate([{ opacity: 0.85 }, { opacity: 0.85, offset: 0.5 }, { opacity: 0 }], { duration: 2400 });
        // The next match is in hand as the box takes presses again.
        const pressedAt = performance.now();
        shakeOut(() => dropMatch(Math.max(REFILL_MS, pressedAt + 2400 - performance.now())));
        later(() => go("idle"), 2400);
        kick();
        return;
      }
      s.flash = 0.35;
      s.flashX = point.x;
      s.flashY = point.y;
      spark(point.x, point.y, 5, 0.8);
      // The fire has to reach the farthest corner.
      const reach = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy)) + 4;
      const thisBurn = { x: cx, y: cy, t0: performance.now(), reach, w, h };
      s.stripBurn = thisBurn;
      s.fumeDue = 0;
      s.blazeDue = 0;
      s.ashDue = 0;
      const gradient = burnReachRef.current;
      gradient?.setAttribute("cx", cx.toFixed(1));
      gradient?.setAttribute("cy", cy.toFixed(1));
      gradient?.setAttribute("r", reach.toFixed(1));
      for (const transfer of burnFrontRefs.current) {
        for (const fn of Array.from(transfer?.children ?? []).slice(0, 3)) fn.setAttribute("intercept", "-200");
      }
      const layer = burnRef.current;
      if (layer) {
        layer.style.opacity = "1";
        layer.style.clipPath = "";
      }
      // It gives under the press, at the spot, and springs back.
      if (button) {
        button.style.transformOrigin = `${point.x}px ${point.y}px`;
        button.animate(
          [
            { scale: "1", translate: "0 0" },
            { scale: "0.985", translate: "0 1.5px", offset: 0.18 },
            { scale: "1.006", translate: "0 -0.5px", offset: 0.5 },
            { scale: "1", translate: "0 0" },
          ],
          { duration: 480, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" },
        );
      }
      // It catches: a soft whoomp of flame off the spot, light ringing out across the
      // grit, and the firelight spilling out round the box while it burns.
      later(() => {
        if (s.stripBurn !== thisBurn) return;
        s.flash = 0.75;
        burst(point.x, point.y, 10, 0.75);
        spark(point.x, point.y, 10, 1.1);
        ember(point.x, point.y - 4, 6, 1.1);
        const ring = ringRef.current;
        if (ring) {
          ring.style.setProperty("--rx", `${cx.toFixed(1)}px`);
          ring.style.setProperty("--ry", `${cy.toFixed(1)}px`);
          ring.animate(
            [
              { opacity: 0.8, transform: "scale(0.3)" },
              { opacity: 0.4, transform: "scale(1.2)", offset: 0.45 },
              { opacity: 0, transform: "scale(2.2)" },
            ],
            { duration: 640, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
          );
        }
        if (button) {
          const resting = getComputedStyle(button).boxShadow;
          const lit = (a: number, b: number) =>
            `${resting === "none" ? "" : `${resting}, `}0 0 ${b}px 2px rgb(255 130 45 / ${a}), 0 0 6px rgb(255 190 110 / ${a * 0.8})`;
          button.animate(
            [
              { boxShadow: resting },
              { boxShadow: lit(0.4, 24), offset: 0.12 },
              { boxShadow: lit(0.34, 22), offset: 0.5 },
              { boxShadow: lit(0.12, 14), offset: 0.8 },
              { boxShadow: resting },
            ],
            { duration: HOLE_AT + HOLE_MS - CATCH_MS, easing: "ease-out" },
          );
        }
      }, CATCH_MS);
      // Once the middle of the strip is gone, the label turns back to the word out of sight.
      later(() => {
        if (s.stripBurn === thisBurn) setRenewing(true);
      }, HOLE_AT + HOLE_MS * 0.75);
      // The next match waits for the fresh strip: it slides into the fingers as the strip
      // knocks home, and is in hand as the box takes presses again.
      const pressedAt = performance.now();
      shakeOut(() => dropMatch(Math.max(REFILL_MS, pressedAt + COOLDOWN - ARRIVE_MS * 0.55 - performance.now())));
      later(() => {
        go("idle");
        setRenewing(false);
      }, COOLDOWN);
      kick();
    };

    /** Keyboard: the match strikes itself across the box. */
    const autoStrike = () => {
      const button = buttonRef.current;
      if (!button) return;
      const s = sim.current;
      const w = button.offsetWidth;
      const h = button.offsetHeight;
      s.present = true;
      s.readyAt = 0;
      s.arriving = false;
      s.x = INSET + 22;
      s.y = h * 0.6;
      s.lastX = s.x;
      s.lastY = s.y;
      s.alpha = Math.max(s.alpha, 0.01);
      s.auto = { fromX: s.x, toX: w * 0.58, y: s.y, t0: performance.now() + 200, duration: reduceMotion ? 1 : 190 };
      kick();
    };

    const showHint = (text: string = HINTS.strike) => {
      setHintText(text);
      setHint(true);
      setHintShow((n) => n + 1);
      // A second press restarts the hold rather than being cut short by the first.
      window.clearTimeout(hintTimerRef.current);
      hintTimerRef.current = window.setTimeout(() => setHint(false), 1700 + text.length * 20);
      timersRef.current.push(hintTimerRef.current);
    };

    // The print rolls like a band of type behind a window: what was showing rolls up and
    // away and the next comes up from below to settle in its place. Whole words, so it
    // always reads as print. A fresh hint over an old one rolls in again.
    React.useLayoutEffect(() => {
      const before = shownRef.current;
      shownRef.current = showing;
      const lines = { word: wordRef.current, hint: hintRef.current, press: pressRef.current };
      const leaving = lines[before];
      const coming = lines[showing];
      // The window takes the width of whatever it's showing, so what sits either side
      // makes room for a longer line and closes back in after.
      const frame = windowRef.current;
      if (frame && coming && before !== showing) {
        const trim = parseFloat(getComputedStyle(coming).marginRight) || 0;
        frame.style.width = `${coming.offsetWidth + trim}px`;
        if (showing === "word") {
          const settled = window.setTimeout(() => {
            if (shownRef.current === "word") frame.style.width = "";
          }, 400);
          timersRef.current.push(settled);
        }
      }
      if (!leaving || !coming || reduceMotion) return;
      if (before === showing && showing !== "hint") return;
      const settle = { duration: 460, easing: "cubic-bezier(0.2, 1.3, 0.35, 1)", fill: "backwards" as const };
      const leave = { duration: 220, easing: "cubic-bezier(0.55, 0, 0.8, 0.4)" };
      const above = { translate: "0 -19px", opacity: 0.4 };
      const below = { translate: "0 19px", opacity: 0.4 };
      const home = { translate: "0 0", opacity: 1 };
      if (before !== showing) leaving.animate([home, above], leave);
      coming.animate([below, home], { ...settle, delay: before === showing ? 0 : 90 });
    }, [showing, hintShow, reduceMotion]);

    // Lit, the chevrons either side lean in at the words, slowly, like a held breath.
    // They keep it up for as long as they're showing, so pressing doesn't jolt them.
    const leaning = showing === "press";
    React.useEffect(() => {
      if (!leaning || reduceMotion) return;
      const leans = chevronRefs.current.map((chevron, i) =>
        chevron?.animate([{ translate: "0 0" }, { translate: `${i === 0 ? 1.5 : -1.5}px 0` }, { translate: "0 0" }], {
          duration: 1300,
          iterations: Infinity,
          easing: "ease-in-out",
        }),
      );
      return () => leans.forEach((lean) => lean?.cancel());
    }, [leaning, reduceMotion]);

    /**
     * Pressed without a light: the box shows you how. A streak of friction-heat runs
     * along the strip from where the head is, spitting a spark or two and leaving a pale
     * scuff behind it, and the hint rolls in above it.
     */
    const teach = () => {
      const s = sim.current;
      const striker = strikerRef.current;
      const w = striker?.offsetWidth ?? 0;
      const h = striker?.offsetHeight ?? 0;
      const x = clamp(s.x - INSET, 10, w - 10);
      const dir: 1 | -1 = x < w / 2 ? 1 : -1;
      const reach = Math.min(w * 0.66, (dir > 0 ? w - x : x) - 10);
      // Taps only count as a run if they keep coming.
      const now = performance.now();
      if (now - lastNudgeRef.current > NUDGE_GAP) nudgesRef.current = 0;
      lastNudgeRef.current = now;
      nudgesRef.current += 1;
      if (nudgesRef.current >= HINTS.again.length + 2 && !s.auto) {
        // The easter egg: tap on long enough and the box loses patience.
        nudgesRef.current = 0;
        showHint(HINTS.fine);
        later(() => {
          if (!sim.current.lit && !sim.current.spent && stateRef.current !== "fired") autoStrike();
        }, reduceMotion ? 0 : 420);
        return;
      }
      showHint(HINTS.again[Math.min(nudgesRef.current - 1, HINTS.again.length - 1)]);
      const stroke = teachRef.current;
      if (!stroke || reduceMotion || reach < 30) return;
      const lane = h * TEACH_LANE;
      stroke.style.left = `${dir > 0 ? x : x - reach}px`;
      stroke.style.top = `${lane}px`;
      stroke.style.width = `${reach}px`;
      stroke.style.transform = dir > 0 ? "" : "scaleX(-1)";
      const [scuff, comet, glow, head] = Array.from(stroke.children) as HTMLElement[];
      for (const part of [scuff, comet, glow, head]) part.getAnimations().forEach((a) => a.cancel());
      const run = "cubic-bezier(0.3, 0.5, 0.25, 1)";
      const timing = { duration: TEACH_MS, fill: "none" as const };
      const go = `${reach}px`;
      head.animate(
        [
          { translate: "0 0", opacity: 0, easing: run },
          { translate: "0 0", opacity: 1, offset: 0.03, easing: run },
          { translate: `${go} 0`, opacity: 1, offset: TEACH_RUN },
          { translate: `${go} 0`, opacity: 0, offset: TEACH_RUN + 0.16 },
          { translate: `${go} 0`, opacity: 0 },
        ],
        timing,
      );
      // The tail is drawn out as the head picks up speed, and catches up once it stops.
      for (const tail of [comet, glow]) {
        tail.animate(
          [
            { translate: "0 0", scale: "0.15 1", opacity: 0, easing: run },
            { translate: "0 0", scale: "0.15 1", opacity: 1, offset: 0.03, easing: run },
            { translate: `${go} 0`, scale: "1 1", opacity: 1, offset: TEACH_RUN, easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
            { translate: `${go} 0`, scale: "0 1", opacity: 0.6, offset: TEACH_RUN + 0.14 },
            { translate: `${go} 0`, scale: "0 1", opacity: 0 },
          ],
          timing,
        );
      }
      scuff.animate(
        [
          { clipPath: "inset(0 100% 0 0)", opacity: 1, easing: run },
          { clipPath: "inset(0 0 0 0)", opacity: 1, offset: TEACH_RUN },
          { clipPath: "inset(0 0 0 0)", opacity: 0.85, offset: 0.55 },
          { clipPath: "inset(0 0 0 0)", opacity: 0 },
        ],
        timing,
      );
      // A spark or two off the grit as it passes.
      const along = (u: number) => 1 - Math.pow(1 - u, 2.2);
      for (const u of [0.22, 0.5, 0.8]) {
        later(() => {
          spark(INSET + x + dir * reach * along(u), INSET + lane, 1 + Math.round(Math.random()), 0.55, dir);
          kick();
        }, TEACH_MS * TEACH_RUN * u);
      }
    };

    /**
     * The burnt part of the stick. Behind the burning edge the wood turns to charcoal:
     * it shrinks and goes thin and wavy, splits across the grain, and greys over with
     * ash where it burnt first. The edge itself is ragged, ahead on the upper face
     * where the flame licks, and glows, with fire running a little way up the grain.
     */
    const drawWood = (charLength: number, now: number) => {
      const s = sim.current;
      const front = 2 + charLength;
      const seed = s.woodSeed;
      const showing = charLength > 0.5;
      // The ragged edge, top to bottom: it shifts as it eats in.
      const edge: [number, number][] = [];
      for (let k = 0; k <= 6; k++) {
        const y = -2.4 + (k / 6) * 4.8;
        const jag = 0.55 * Math.sin(k * 2.3 + s.burn * 37 + seed) + 0.32 * Math.sin(k * 5.1 + s.burn * 61 + seed * 2);
        edge.push([front + 1.4 - k * 0.45 + jag, y]);
      }
      const unburnt = unburntRef.current;
      if (unburnt) {
        const points = edge.map(([x, y]) => `${x.toFixed(2)} ${(y * 1.3).toFixed(2)}`).join(" L");
        unburnt.setAttribute("d", showing ? `M${points} L${MATCH_LENGTH + 4} 3.2 L${MATCH_LENGTH + 4} -3.2Z` : `M-10 -4H${MATCH_LENGTH + 4}V4H-10Z`);
      }
      // Shrunken and warped behind the edge.
      const thin = (x: number) => 0.58 + 0.42 * smooth(front - 17, front - 0.5, x);
      const warp = (x: number) => 0.45 * Math.sin(x * 0.42 + seed) * (1 - smooth(front - 16, front - 2, x));
      let outline = "";
      if (showing) {
        const tops: string[] = [];
        const bottoms: string[] = [];
        for (let x = 3; x < edge[0][0] - 0.6; x += 1.2) {
          const h = 2.3 * thin(x);
          // Charcoal is lumpy, not ruled.
          const lump = 0.12 * Math.sin(x * 2.7 + seed * 3);
          tops.push(`${x.toFixed(2)} ${(warp(x) - h + lump).toFixed(2)}`);
          bottoms.unshift(`${x.toFixed(2)} ${(warp(x) + h - lump).toFixed(2)}`);
        }
        const edgeIn = edge.map(([x, y]) => `${(x - 0.2).toFixed(2)} ${(y * 0.96).toFixed(2)}`);
        outline = `M${[...tops, ...edgeIn, ...bottoms].join(" L")}Z`;
      }
      charRef.current?.setAttribute("d", outline);
      ashRef.current?.setAttribute("d", outline);
      ashFadeRef.current?.setAttribute("x2", Math.max(4, front - 7).toFixed(2));

      // Cracks across the charcoal: glowing near the edge, black once cold.
      let hot = "";
      let cold = "";
      if (showing) {
        for (const crack of s.cracks) {
          const depth = front - crack.x;
          if (depth < 1.4) continue;
          const h = 2.3 * thin(crack.x);
          const c = warp(crack.x);
          const y0 = c + crack.top * h;
          const y1 = c + crack.bottom * h;
          const segment = `M${(crack.x - crack.tilt * crack.top).toFixed(2)} ${y0.toFixed(2)}L${(crack.x + 0.25).toFixed(2)} ${(c + (y0 - c) * 0.3).toFixed(2)}L${(crack.x - crack.tilt * crack.bottom).toFixed(2)} ${y1.toFixed(2)}`;
          if (depth < 7) hot += segment;
          else cold += segment;
        }
      }
      hotCracksRef.current?.setAttribute("d", hot);
      coldCracksRef.current?.setAttribute("d", cold);

      // The burning edge, with fire creeping up the grain ahead of it.
      const flicker = reduceMotion ? 1 : 0.78 + 0.14 * Math.sin(now / 61) + 0.08 * Math.sin(now / 23 + seed);
      let rim = "";
      if (showing) {
        rim = `M${edge.map(([x, y]) => `${(x - 0.3).toFixed(2)} ${(y * 0.92).toFixed(2)}`).join(" L")}`;
        if (s.lit) {
          for (const k of [1, 4]) {
            const [x, y] = edge[k];
            const reach = 0.5 + 2.2 * (0.5 + 0.5 * Math.sin(now / (150 + k * 40) + k + seed));
            rim += `M${(x - 0.3).toFixed(2)} ${(y * 0.6).toFixed(2)}L${(x + reach).toFixed(2)} ${(y * 0.6 + 0.08).toFixed(2)}`;
          }
        }
      }
      emberRef.current?.setAttribute("opacity", showing ? (s.emberHeat * flicker).toFixed(3) : "0");
      emberRef.current?.querySelectorAll("path").forEach((n) => n.setAttribute("d", rim));
      hotCracksRef.current?.setAttribute("opacity", (s.emberHeat * (0.55 + 0.45 * flicker)).toFixed(3));
      // The wood ahead of the edge browns and blisters before it catches.
      browningRef.current?.setAttribute("x", (front - 1.5).toFixed(2));
      browningRef.current?.setAttribute("opacity", showing ? smooth(NECK * 0.3, NECK + 3, charLength).toFixed(3) : "0");

      // Bits of glowing charcoal flake off and drop; a cooling edge smokes.
      if (!reduceMotion && showing) {
        const a = (s.angle * Math.PI) / 180;
        const at = (lx: number) => ({ x: s.x + Math.cos(a) * lx, y: s.y + Math.sin(a) * lx });
        if (s.lit && charLength > NECK + 6 && Math.random() < sim.current.frameDt * 1.6) {
          const spot = at(front - 2 - Math.random() * 6);
          sim.current.sparks.push({
            x: spot.x,
            y: spot.y + 1,
            vx: (Math.random() - 0.5) * 18 + s.vx * 30,
            vy: 6 + Math.random() * 14,
            life: 0.7 + Math.random() * 0.5,
            age: 0,
            ember: false,
            wobble: Math.random() * Math.PI * 2,
            flake: true,
          });
        }
        if (!s.lit && charLength > NECK && s.emberHeat > 0.15 && now - s.lastPuff > 170) {
          s.lastPuff = now;
          const spot = at(front);
          puff(spot.x, spot.y - 2, 1, 0.32);
        }
      }
    };

    const frame = (now: number) => {
      const s = sim.current;
      s.raf = 0;
      const dt = s.frameT ? clamp((now - s.frameT) / 1000, 0.001, 0.05) : 1 / 60;
      s.frameT = now;
      s.frameDt = dt;
      const button = buttonRef.current;
      if (!button) return;

      // Keyboard strike: sweep the head across the striker.
      if (s.auto && now >= s.auto.t0) {
        const p = clamp((now - s.auto.t0) / s.auto.duration, 0, 1);
        const eased = p * p * (3 - 2 * p);
        const x = s.auto.fromX + (s.auto.toX - s.auto.fromX) * eased;
        s.pressed = true;
        s.vx = (x - s.x) / Math.max(1, dt * 1000);
        scratch(s.x, s.y, x, s.y + 1, 1.2);
        if (p > 0.4) spark(x, s.y, 1, 0.8, 1);
        s.x = x;
        if (p >= 1) {
          s.auto = null;
          s.pressed = false;
          ignite(now);
        }
      }

      // A fresh match on its way in. Walk off and it's simply there when you come back;
      // press and it hurries into the hand.
      if (s.arriving) {
        if (!s.present) s.arriving = false;
        else if (now >= s.readyAt) {
          s.arriveP = Math.min(1, s.arriveP + ((dt * 1000) / ARRIVE_MS) * (s.pressed ? ARRIVE_HURRY : 1));
          if (s.arriveP >= 1) s.arriving = false;
        }
      }
      const arriveK = s.arriving ? s.arriveP : 1;
      const ready = s.present && now >= s.readyAt;
      if (s.arriving && ready) {
        // Fades in while it's still low and moving, so it never sits there fully drawn.
        const f = clamp(arriveK / ARRIVE_FADE_END, 0, 1);
        s.alpha = f * f * (3 - 2 * f);
      } else {
        s.alpha += ((ready ? 1 : 0) - s.alpha) * Math.min(1, dt * 16);
      }
      // A long wait with nothing in hand (the strip burning) gives the pointer back, until
      // the next match's head comes in to take its place.
      const bare = s.present && s.longWait && s.pointerType === "mouse" && s.alpha < 0.5 && !disabled;
      if (!bare && s.alpha >= 0.5) s.longWait = false;
      if (bare !== s.bare) {
        s.bare = bare;
        const button = buttonRef.current;
        if (button) button.style.cursor = bare ? "default" : "";
      }
      s.vx *= Math.pow(0.02, dt);

      // The match swings on the fingers like a short pendulum.
      let targetAngle = MATCH_ANGLE + clamp(s.vx * 10, -18, 18) - (s.pressed && !s.lit ? 12 : 0);
      // Arriving, it's turned down towards the box, and let go to swing up into the grip
      // partway through the slide, so the pendulum carries it through and settles it.
      if (arriveK < 1) {
        const t = clamp(arriveK / (ARRIVE_SLIDE_END * 0.45), 0, 1);
        targetAngle += ARRIVE_TURN * (1 - t) * (1 - t);
      }
      if (s.shakeAt && now - s.shakeAt < 300 && !reduceMotion) {
        targetAngle += Math.sin((now - s.shakeAt) / 22) * 26;
      }
      if (reduceMotion) {
        s.angle = targetAngle;
      } else {
        s.angleVel += ((targetAngle - s.angle) * 260 - s.angleVel * 18) * dt;
        s.angle += s.angleVel * dt;
      }

      // Burning down.
      let size = 0;
      if (s.lit) {
        const age = now - s.litAt;
        // Wood doesn't burn at an even pace: it catches in spurts, runs along a good
        // stretch of grain, stalls on a dense one. Held head-down, the flame sits under
        // fresh wood and races; head-up it has to work its way down.
        const tilt = 1.2 - 0.45 * Math.sin((s.angle * Math.PI) / 180);
        const spurt = reduceMotion ? 1 : 0.7 + 0.45 * (0.5 + 0.5 * Math.sin(now / 610 + s.woodSeed)) + 0.15 * Math.sin(now / 173);
        s.burn = clamp(s.burn + ((dt * 1000) / burnTime) * (s.burn < HEAD_SHARE ? 1 : spurt * tilt), 0, 1);
        if (s.burn >= 1) {
          burnOut();
        } else {
          // The sulphur flares, gutters for a moment as it hands over to the wood,
          // then the wood takes and the flame settles.
          // Timed on the head's own burn: it gutters as the paste is spent and turns to
          // coal, just before the wood at the neck catches.
          const ha = s.headAge;
          const flare = reduceMotion
            ? 1
            : 1 + 0.55 * Math.exp(-ha / 160) - 0.28 * Math.exp(-(((ha - 1250) / 300) ** 2));
          const grow = Math.min(1, age / 80);
          const dying = s.burn > 0.82 ? 1 - ((s.burn - 0.82) / 0.18) * 0.75 : 1;
          size = grow * flare * dying;
        }
      }

      // Draw the match.
      const match = matchRef.current;
      if (match) {
        s.press += ((s.pressed ? 1 : 0) - s.press) * Math.min(1, dt * (reduceMotion ? 60 : 16));
        // A fresh one is drawn from the box rather than appearing where the last one was:
        // it slides lengthwise into the fingers, head last, on a slight curve up, and
        // lifts off the box to the hold as it comes. The head always lands on the pointer.
        const a = (s.angle * Math.PI) / 180;
        let dx = 0;
        let dy = 0;
        let held = 1;
        if (arriveK < 1) {
          const u = clamp(arriveK / ARRIVE_SLIDE_END, 0, 1);
          const along = ARRIVE_SLIDE * (1 - u) ** 3;
          const below = ARRIVE_DROP * (1 - u) ** 2;
          dx = Math.cos(a) * along - Math.sin(a) * below;
          dy = Math.sin(a) * along + Math.cos(a) * below;
          const l = clamp((arriveK - ARRIVE_LIFT[0]) / (ARRIVE_LIFT[1] - ARRIVE_LIFT[0]), 0, 1);
          held = l * l * (3 - 2 * l);
        }
        // Held up off the box it is a touch nearer the eye; pressed down, it meets the grit.
        // A fresh match starts down on the box like a pressed one, and rises from there.
        const height = Math.max(s.press, 1 - held);
        const scale = 1.035 - 0.035 * height;
        match.style.opacity = s.alpha.toFixed(3);
        match.style.transform = `translate(${(s.x + dx).toFixed(2)}px, ${(s.y + dy).toFixed(2)}px) rotate(${s.angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        // Light from above and to the left: the shadow falls down and right, long and soft
        // while the match is held up, short and dark once it's down on the box, so a fresh
        // match's shadow peels away from it as it lifts.
        // It is drawn inside the rotated match, so turn the offset back into its frame.
        const place = (node: SVGGElement | null, ox: number, oy: number, opacity: number) => {
          if (!node) return;
          const lx = ox * Math.cos(a) + oy * Math.sin(a);
          const ly = -ox * Math.sin(a) + oy * Math.cos(a);
          node.setAttribute("transform", `translate(${lx.toFixed(2)} ${ly.toFixed(2)})`);
          node.setAttribute("opacity", opacity.toFixed(3));
        };
        const p = height;
        place(farShadowRef.current, 4.5 - 3 * p, 8 - 5.5 * p, 0.42 * (1 - p) + 0.12);
        place(nearShadowRef.current, 1 + 0.6 * (1 - p), 1.6 + 1.2 * (1 - p), 0.18 + 0.42 * p);
      }
      const charLength = s.lit || s.spent ? creep(s.burn) : 0;
      s.emberHeat = s.lit ? s.emberHeat + (1 - s.emberHeat) * Math.min(1, dt * 6) : s.emberHeat * Math.exp(-dt / 0.9);
      drawWood(charLength, now);
      // The head burns from where it struck the box, outwards. Every spot on it goes
      // through the same stages in order, never back: red paste, glowing orange as it
      // catches, scorched brown with blisters, black char, a last few glowing embers.
      // Each stage is a front that spreads through the same ragged field, a little
      // behind the one before, so the colours flow into each other.
      const burning = s.lit || s.spent;
      // The head keeps the same clock as the rest of the burn: a match set to burn
      // longer chars its head more slowly too.
      if (burning) s.headAge = reduceMotion ? 1e5 : s.headAge + dt * 1000 * (8000 / burnTime);
      const ha = s.headAge;
      const reach = FRONTS.map(({ lag, pace }) => (burning ? spread(ha - lag, pace) : 0));
      FRONTS.forEach(({ edge }, i) => {
        const transfer = frontRefs.current[i];
        if (!transfer) return;
        // The field runs from about 0.1 (far side) to 1.4 (the strike point): sweep the
        // threshold across it, from above the top to below the bottom.
        const threshold = 1.55 - reach[i] * (1.55 + 1 / edge + 0.25);
        const intercept = (-edge * threshold).toFixed(3);
        for (const fn of Array.from(transfer.children).slice(0, 3)) fn.setAttribute("intercept", intercept);
      });
      s.headChar = reach[3];
      // The glowing paste flickers, and dims as the char closes over it.
      incandescentRef.current?.setAttribute(
        "opacity",
        (burning ? (s.lit ? 0.88 + 0.12 * Math.sin(now / 41) * Math.sin(now / 67 + 1) : 0.75) : 0).toFixed(3),
      );
      // Embers in the char: glowing spots that breathe, then go out one by one.
      headEmbersRef.current?.setAttribute(
        "opacity",
        (burning
          ? reach[3] *
              (s.lit ? 1 - ramp(s.burn, HEAD_SHARE + 0.05, HEAD_SHARE + 0.4) : 1 - ramp(ha, 2600, 4200)) *
              (0.65 + 0.35 * Math.sin(now / 95) * Math.sin(now / 57 + 2))
          : 0
        ).toFixed(3),
      );
      burntRef.current?.setAttribute("opacity", burning ? "1" : "0");
      cracksRef.current?.setAttribute(
        "opacity",
        s.lit ? (s.headChar * (1 - s.burn) * (0.5 + 0.25 * Math.sin(now / 90) + Math.random() * 0.12)).toFixed(3) : "0",
      );

      // The flame. It is light, not paint: drawn as soft glows that add up where they
      // overlap, coloured by heat, white-yellow low in the body cooling to a red,
      // see-through tip. Its shape comes from a short spine anchored at the burning
      // wood: heat pulls each point up, the air holds it back, so a moving match bends
      // its flame back, stretches it thin at speed and lets it swing upright again.
      const breath = reduceMotion
        ? 1
        : 1 + 0.06 * Math.sin(now / 113) + 0.045 * Math.sin(now / 53 + 1.3) + 0.025 * Math.sin(now / 27 + 0.4);
      if (s.lit) {
        // The root is fixed to the match, but slides along the stick after the ragged
        // burning edge rather than jumping with it.
        const a = (s.angle * Math.PI) / 180;
        s.rootAlong += (creep(s.burn) + 1 - s.rootAlong) * Math.min(1, dt * 30);
        const nx = s.x + Math.cos(a) * s.rootAlong;
        const ny = s.y + Math.sin(a) * s.rootAlong;
        s.rootVX = s.rootVX * 0.6 + ((nx - s.rootX) / dt) * 0.4;
        s.rootVY = s.rootVY * 0.6 + ((ny - s.rootY) / dt) * 0.4;
        s.rootX = nx;
        s.rootY = ny;
      } else {
        s.rootVX = 0;
        s.rootVY = 0;
      }
      // Rushing through the air strains the flame; let it rest and it recovers.
      const wind = Math.hypot(s.rootVX, s.rootVY);
      if (s.lit && !reduceMotion && now - s.litAt > 700) s.strain += (dt * Math.max(0, wind - GALE)) / 420;
      s.strain *= Math.exp(-dt * 1.0);
      const gutter = 1 - 0.55 * Math.min(1, s.strain);
      // Pressed against the box, the flame is smothered a little.
      const squash = 1 - 0.28 * s.press;
      const target = s.lit ? size * gutter * squash : 0;
      s.flameSize += (target - s.flameSize) * Math.min(1, dt * (target > s.flameSize ? 14 : 6));
      if (s.flameSize < 0.005) s.flameSize = 0;
      const fs = s.flameSize;
      if (s.lit && s.strain > 1) blowOut();

      // The spine: each point hangs above the one below it, pulled up by heat and
      // held back by the air. A few sub-steps keep it steady at any frame rate.
      const spine = s.spine;
      // Never let a bad number poison the flame: if anything went non-finite (a lost
      // frame, a stray event), stand it back up at the match.
      if (!Number.isFinite(s.angle)) {
        s.angle = MATCH_ANGLE;
        s.angleVel = 0;
      }
      if (!spine.every((node) => Number.isFinite(node.x + node.y + node.vx + node.vy)) || !Number.isFinite(s.rootX + s.rootY)) {
        plantFlame(s.x, s.y);
      }
      const height = 35 * Math.max(fs, 0.05) * (0.94 + 0.06 * breath);
      const seg = height / (SPINE - 1);
      spine[0].x = s.rootX;
      spine[0].y = s.rootY - 2;
      if (reduceMotion) {
        spine.forEach((node, i) => {
          node.x = s.rootX;
          node.y = s.rootY - 2 - i * seg;
        });
      } else {
        const steps = 3;
        const h = dt / steps;
        for (let step = 0; step < steps; step++) {
          for (let i = 1; i < SPINE; i++) {
            const node = spine[i];
            const below = spine[i - 1];
            const u = i / (SPINE - 1);
            // Turbulence: waves running up the flame, stronger towards the tip.
            const sway =
              2.6 * fs * u * (0.6 * Math.sin(now * 0.011 - i * 0.8 + s.woodSeed) + 0.4 * Math.sin(now * 0.026 - i * 1.7));
            const tx = below.x + sway;
            const ty = below.y - seg;
            const stiffness = 1500 - 500 * u;
            node.vx += ((tx - node.x) * stiffness - node.vx * 34) * h;
            node.vy += ((ty - node.y) * stiffness - node.vy * 34) * h;
            node.x += node.vx * h;
            node.y += node.vy * h;
            // A flame stretches, but never into a whip: it can only pull so far from the
            // point below it before it drags that point along.
            const dx = node.x - below.x;
            const dy = node.y - below.y;
            const d = Math.hypot(dx, dy);
            const most = seg * 2 + 0.3;
            if (d > most) {
              node.x = below.x + (dx / d) * most;
              node.y = below.y + (dy / d) * most;
            }
          }
        }
      }
      let length = 0;
      for (let i = 1; i < SPINE; i++) length += Math.hypot(spine[i].x - spine[i - 1].x, spine[i].y - spine[i - 1].y);
      // Stretched by the air, the flame goes thinner, as a real one does.
      const thin = 1 / Math.sqrt(Math.max(1, length / Math.max(1, height)));
      /** A point along the spine, u from 0 (root) to 1 (tip), smoothly between the nodes. */
      const along = (u: number) => {
        const f = clamp(u, 0, 1) * (SPINE - 1);
        const i = Math.min(SPINE - 2, Math.floor(f));
        const t = f - i;
        const p0 = spine[Math.max(0, i - 1)];
        const p1 = spine[i];
        const p2 = spine[i + 1];
        const p3 = spine[Math.min(SPINE - 1, i + 2)];
        const t2 = t * t;
        const t3 = t2 * t;
        const cr = (a: number, b: number, c: number, d: number) =>
          0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        return { x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y) };
      };
      const tip = spine[SPINE - 1];

      // The tip sheds wisps that cool and vanish; faster through the air, more of them.
      if (s.lit && fs > 0.15 && !reduceMotion) {
        s.wispDue += dt * (7 + wind / 160) * fs;
        while (s.wispDue >= 1) {
          s.wispDue -= 1;
          if (s.licks.length >= LICKS) s.licks.shift();
          const from = along(0.78 + Math.random() * 0.2);
          s.licks.push({
            x: from.x + (Math.random() - 0.5) * 2,
            y: from.y,
            vx: tip.vx * 0.5 + (Math.random() - 0.5) * 16,
            vy: Math.min(0, tip.vy * 0.5) - 22 - Math.random() * 20,
            r0: (2.2 + Math.random() * 2.4) * fs,
            age: 0,
            life: 0.18 + Math.random() * 0.22,
            heat: 0.42 + Math.random() * 0.12,
          });
        }
      }
      for (const p of s.licks) {
        p.age += dt;
        p.vx *= Math.pow(p.heat > 0.9 ? 0.004 : 0.2, dt);
        p.vy *= Math.pow(p.heat > 0.9 ? 0.02 : 0.5, dt);
        p.vy -= 70 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      s.licks = s.licks.filter((p) => p.age < p.life);

      const flameCanvas = flameRef.current;
      const fctx = flameCanvas?.getContext("2d");
      if (flameCanvas && fctx) {
        const dpr = flameCanvas.width / (button.offsetWidth + PAD * 2);
        fctx.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
        fctx.globalCompositeOperation = "source-over";
        fctx.clearRect(-PAD, -PAD, flameCanvas.width / dpr, flameCanvas.height / dpr);
        fctx.globalCompositeOperation = "lighter";
        const blob = (x: number, y: number, r: number, color: string, alpha: number, softness = 0.55) => {
          if (!(r > 0.2) || !(alpha > 0.003) || !Number.isFinite(x + y + r)) {
            if (process.env.NODE_ENV !== "production" && !Number.isFinite(x + y + r)) console.warn("matchbox: bad blob", x, y, r);
            return;
          }
          const g = fctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(${color}, ${alpha})`);
          g.addColorStop(softness, `rgba(${color}, ${alpha * 0.45})`);
          g.addColorStop(1, `rgba(${color}, 0)`);
          fctx.fillStyle = g;
          fctx.beginPath();
          fctx.arc(x, y, r, 0, Math.PI * 2);
          fctx.fill();
        };
        // The coal on the end of a dropped match, fanned by the fall.
        for (const f of s.fallen) {
          if (f.heat < 0.04 || f.tip <= 0 || !f.inReach) continue;
          const glow = Math.min(1, f.heat0 * f.fanned * 0.6) * (1 - smooth(FALL_S * 0.45, FALL_S, f.age));
          blob(f.tipX, f.tipY, 6, heatColor(0.5 * glow), 0.4 * glow, 0.4);
        }
        // The strip's own flames, licking up off the burning edge.
        for (const p of s.blaze) {
          const t = p.age / p.life;
          blob(p.x, p.y, p.r0 * (0.7 + 0.5 * t), heatColor(p.heat * (1 - t * 0.75)), 0.36 * Math.pow(1 - t, 1.3), 0.45);
          blob(p.x, p.y + 1, p.r0 * 0.45, heatColor(Math.min(1, p.heat + 0.25)), 0.25 * (1 - t), 0.4);
        }
        const age = s.lit ? now - s.litAt : Infinity;
        // Striking: the sulphur goes off in a blue-white flash, bigger than the flame
        // will ever be, and gone in a blink.
        if (age < 220 && !reduceMotion) {
          const k = age / 220;
          const r = 9 + 30 * Math.sqrt(k);
          blob(s.rootX, s.rootY - 2, r, "255, 252, 240", 0.9 * Math.pow(1 - k, 1.5), 0.3);
          blob(s.rootX, s.rootY - 1, r * 0.62, "150, 172, 255", 0.42 * (1 - k), 0.4);
        }
        if (fs > 0.01) {
          const W = 8.6 * fs * thin;
          // The head fizzing as the paste burns: a hot, sputtering ball that dies back
          // as the wood takes over.
          const fizz = reduceMotion ? 0 : Math.exp(-age / 260);
          if (fizz > 0.02) {
            const jitter = 0.85 + Math.random() * 0.3;
            blob(spine[0].x, spine[0].y - 2, W * 1.7 * fizz * jitter + 2, "255, 238, 190", 0.55 * fizz, 0.45);
            if (Math.random() < fizz * 0.9) {
              // Bits of burning paste spit out of it.
              s.sparks.push({
                x: spine[0].x + (Math.random() - 0.5) * 4,
                y: spine[0].y - 2,
                vx: (Math.random() - 0.5) * 220,
                vy: -60 - Math.random() * 140,
                life: 0.1 + Math.random() * 0.2,
                age: 0,
                ember: false,
                wobble: 0,
              });
            }
          }
          // The air around it, lit: a wide warm glow, a closer hotter one.
          const mid = along(0.3);
          blob(mid.x, mid.y, 44 * fs * breath, "255, 116, 36", 0.2 * Math.min(1, fs), 0.25);
          blob(mid.x, mid.y + 2, 18 * fs * breath, "255, 168, 70", 0.22 * Math.min(1, fs), 0.4);
          // The flame wraps the head: a hot ball around the root, mostly hidden behind it.
          blob(spine[0].x, spine[0].y - 1, W * 1.2, heatColor(0.82), 0.5 * Math.min(1, fs), 0.5);
          // The faint blue cup at the root, where the gas meets the air before it burns,
          // with a violet edge where it is thinnest.
          blob(spine[0].x, spine[0].y + 0.8, W * 0.95, "60, 96, 255", 0.26, 0.5);
          blob(spine[0].x, spine[0].y + 1.6, W * 1.15, "128, 80, 255", 0.1, 0.5);
          const samples = 28;
          // The tip forks now and then, two tongues splitting and closing.
          const fork = reduceMotion ? 0 : Math.pow(Math.max(0, Math.sin(now * 0.0043 + s.woodSeed * 3)), 3);
          // A thin crimson mantle round the outside: what's left of the heat at the edge.
          for (let j = 4; j <= samples; j += 2) {
            const u = j / samples;
            const c = along(u);
            blob(c.x, c.y, W * flameWidth(u) * 1.9, "196, 38, 14", 0.07 * (1 - u * 0.4), 0.5);
          }
          // The body: orange to red, flickering more at its edges than at its heart.
          for (let j = 0; j <= samples; j++) {
            const u = j / samples;
            const c = along(u);
            const edge = reduceMotion ? 0 : 1.3 * u * Math.sin(now * 0.021 + u * 7 + s.woodSeed);
            const flicker = reduceMotion ? 1 : 0.8 + 0.2 * Math.sin(now * 0.037 + u * 17 + s.woodSeed);
            const r = W * flameWidth(u) * 1.35;
            const color = heatColor(0.7 - 0.58 * Math.pow(u, 0.9));
            const a = 0.38 * flicker * (1 - 0.3 * u);
            const split = fork * ramp(u, 0.58, 1) * W * 0.55;
            if (split > 0.3) {
              blob(c.x + edge - split, c.y, r * 0.8, color, a * 0.7);
              blob(c.x + edge + split, c.y + split * 0.4, r * 0.8, color, a * 0.7);
            } else {
              blob(c.x + edge, c.y, r, color, a);
            }
          }
          // The heart: low in the flame, yellow going to white, and a hair of dark just
          // above the root before the light starts.
          for (let j = 0; j <= samples; j++) {
            const u = 0.07 + (j / samples) * 0.5;
            const c = along(u);
            const fade = ramp(u, 0.07, 0.13) * (1 - ramp(u, 0.32, 0.57));
            blob(c.x, c.y, W * flameWidth(u) * 0.66, heatColor(0.99 - 0.38 * u), 0.58 * fade, 0.6);
          }
          // Glowing soot motes, carried up through the flame.
          if (!reduceMotion && age > 320 && Math.random() < dt * 12 * fs) {
            const from = along(0.15 + Math.random() * 0.35);
            s.sparks.push({
              x: from.x + (Math.random() - 0.5) * W * 0.6,
              y: from.y,
              vx: (Math.random() - 0.5) * 10,
              vy: -90 - Math.random() * 70,
              life: 0.16 + Math.random() * 0.34,
              age: 0,
              ember: true,
              wobble: Math.random() * Math.PI * 2,
            });
          }
        }
        // Loose flame: the strike's fireball, wisps off the tip.
        for (const p of s.licks) {
          const t = p.age / p.life;
          const heat = p.heat * (1 - t * 0.9);
          blob(p.x, p.y, p.r0 * (0.65 + 0.55 * t), heatColor(heat), (p.heat > 0.9 ? 0.46 : 0.24) * Math.pow(1 - t, 1.2), 0.45);
        }
      }

      // The match's own shadow, thrown by the flame: away from the light, faint, warm-dark.
      const flameShadow = flameShadowRef.current;
      if (flameShadow) {
        const a = (s.angle * Math.PI) / 180;
        const mid = along(0.35);
        const cx = s.x + Math.cos(a) * 38;
        const cy = s.y + Math.sin(a) * 38;
        const d = Math.hypot(cx - mid.x, cy - mid.y) || 1;
        const ox = ((cx - mid.x) / d) * 3.2;
        const oy = ((cy - mid.y) / d) * 3.2 + 1;
        flameShadow.setAttribute(
          "transform",
          `translate(${(ox * Math.cos(a) + oy * Math.sin(a)).toFixed(2)} ${(-ox * Math.sin(a) + oy * Math.cos(a)).toFixed(2)})`,
        );
        flameShadow.setAttribute("opacity", clamp(fs * breath * 0.5, 0, 0.6).toFixed(3));
      }

      // Firelight catches the top of the burnt head, on the side facing the flame.
      const rim = rimRef.current;
      if (rim) {
        const a = (s.angle * Math.PI) / 180;
        rim.setAttribute("cx", (-Math.sin(a) * 4.6).toFixed(2));
        rim.setAttribute("cy", (-Math.cos(a) * 4.5).toFixed(2));
        rim.setAttribute("transform", `rotate(${(-s.angle).toFixed(1)} ${(-Math.sin(a) * 4.6).toFixed(2)} ${(-Math.cos(a) * 4.5).toFixed(2)})`);
        rim.setAttribute("opacity", clamp(fs * breath * 0.55, 0, 0.6).toFixed(3));
      }

      // The strip burning, off two fields that fall away from the spot (see FIELDS):
      // each layer is a threshold on one, swept as time goes on.
      const burn = s.stripBurn;
      if (burn) {
        const age = now - burn.t0;
        const fire = age - CATCH_MS;
        const outer = burn.reach * (1 + FIELDS.burn.noise / FIELDS.burn.grad);
        // Slow to take hold, then away, easing off as it runs out of strip.
        const spread = (t: number) => {
          if (t <= 0) return 0;
          const k = clamp(t / SPREAD_MS, 0, 1);
          return 3 + outer * k * k * (3 - 2 * k);
        };
        // Before it catches, the heat browns a spot.
        const heatSpot = 15 * Math.sqrt(smooth(0, CATCH_MS, age));
        const radii: Record<string, number> = {
          brown: Math.max(heatSpot, fire > 0 ? spread(fire) + 12 : 0),
          glow: spread(fire),
          char: Math.max(0, spread(fire) - 2.6),
        };
        // Paced so the char goes at a steady rate: most of the field sits mid-range, so a
        // plain ease would take nearly all of it in a rush in the middle.
        const u = clamp((age - HOLE_AT) / HOLE_MS, 0, 1);
        const through = 0.6 * u + 0.4 * u * u * (3 - 2 * u);
        const top = FIELDS.hole.grad + FIELDS.hole.noise * 0.75;
        const holeAt = age <= HOLE_AT ? 9 : top - (top + 0.02) * through;
        STRIP_LAYERS.forEach(({ name, field, soft }, i) => {
          const transfer = burnFrontRefs.current[i];
          if (!transfer) return;
          let threshold: number;
          let slope: number;
          if (field === "burn") {
            const r = radii[name];
            threshold = r <= 0.5 ? 9 : FIELDS.burn.grad * (1 - r / burn.reach) + FIELDS.burn.noise / 2;
            slope = burn.reach / (soft * FIELDS.burn.grad);
          } else {
            threshold = name === "rim" ? holeAt - 0.022 : holeAt;
            slope = 1 / soft;
          }
          const intercept = (-slope * threshold).toFixed(2);
          for (const fn of Array.from(transfer.children).slice(0, 3)) {
            fn.setAttribute("slope", slope.toFixed(2));
            fn.setAttribute("intercept", intercept);
          }
        });
        // The hot edge flickers and goes out when the fire runs out of strip; the embers
        // round the holes breathe, and go out as the last of it goes.
        const flick = 0.82 + 0.18 * Math.sin(now / 47) * Math.sin(now / 73 + 1.3);
        burnGlowRef.current?.setAttribute(
          "opacity",
          ((1 - smooth(CATCH_MS + SPREAD_MS - 150, CATCH_MS + SPREAD_MS + 250, age)) * flick).toFixed(3),
        );
        emberRimRef.current?.setAttribute(
          "opacity",
          ((1 - smooth(HOLE_AT + HOLE_MS - 300, HOLE_AT + HOLE_MS + 120, age)) * (0.7 + 0.3 * flick)).toFixed(3),
        );
        coalsRef.current?.setAttribute(
          "opacity",
          (smooth(CATCH_MS + 300, CATCH_MS + SPREAD_MS, age) * (1 - smooth(HOLE_AT + HOLE_MS * 0.4, HOLE_AT + HOLE_MS * 0.9, age)) * flick).toFixed(3),
        );

        if (!reduceMotion && age < RENEW_AT) {
          const around = (d: number) => {
            const theta = Math.random() * Math.PI * 2;
            const x = burn.x + Math.cos(theta) * d;
            const y = burn.y + Math.sin(theta) * d;
            return x > 1 && x < burn.w - 1 && y > 1 && y < burn.h - 1 ? { x: x + INSET, y: y + INSET, dir: Math.cos(theta) } : null;
          };
          // Fumes first: the heat draws a thin pale thread of smoke off the spot.
          if (age < CATCH_MS + 140) {
            s.fumeDue += dt * 30;
            for (; s.fumeDue >= 1; s.fumeDue -= 1) {
              // Out from under the head, curling away to either side of it.
              const side = Math.random() < 0.5 ? -1 : 1;
              puff(burn.x + INSET + side * (3 + Math.random() * heatSpot * 0.5), burn.y + INSET - 2, 1, 0.46, side * (6 + Math.random() * 8), -6, "238, 232, 224");
            }
          }
          if (fire > 0 && fire < SPREAD_MS) {
            // Flames standing up off the edge, and warm grey smoke rolling off it.
            s.blazeDue += dt * 80;
            for (; s.blazeDue >= 1; s.blazeDue -= 1) {
              const at = around(radii.glow - 1);
              if (!at) continue;
              if (s.blaze.length > 70) s.blaze.shift();
              s.blaze.push({
                x: at.x,
                y: at.y,
                vx: (Math.random() - 0.5) * 12 + at.dir * 8,
                vy: -24 - Math.random() * 34,
                r0: 2.6 + Math.random() * 3.4,
                age: 0,
                life: 0.24 + Math.random() * 0.3,
                heat: 0.48 + Math.random() * 0.24,
              });
              if (Math.random() < 0.07) spark(at.x, at.y, 1, 0.5, -at.dir);
            }
            s.fumeDue += dt * 20;
            for (; s.fumeDue >= 1; s.fumeDue -= 1) {
              const at = around(Math.max(0, radii.glow - 5));
              if (at) puff(at.x, at.y - 3, 1, 0.55 + Math.random() * 0.25, at.dir * 4, -6, "160, 148, 138");
            }
          }
          if (through > 0 && through < 1) {
            // Where it burns through, flakes of ash lift off on the heat and a last
            // grey smoke goes up.
            s.ashDue += dt * 30 * (1 - through * 0.5);
            for (; s.ashDue >= 1; s.ashDue -= 1) {
              const at = around(burn.reach * (0.1 + through) * (0.55 + Math.random() * 0.5));
              if (!at) continue;
              s.sparks.push({
                x: at.x,
                y: at.y,
                vx: (Math.random() - 0.5) * 18,
                vy: -(16 + Math.random() * 38),
                life: 0.9 + Math.random() * 1,
                age: 0,
                ember: false,
                wobble: Math.random() * Math.PI * 2,
                ash: true,
                size: 0.8 + Math.random() * 1.5,
              });
              if (Math.random() < 0.3) puff(at.x, at.y - 2, 1, 0.5, 0, -4, "128, 120, 114");
            }
          }
        }

        // The fresh strip slides in over the empty slot, print and all, its edge
        // shading the dark it's sliding over.
        const strip = strikerRef.current;
        const print = labelRef.current;
        const layer = burnRef.current;
        const edge = renewEdgeRef.current;
        if (age >= RENEW_AT && age <= COOLDOWN) {
          const v = clamp((age - RENEW_AT) / RENEW_MS, 0, 1);
          // Ease out with a slight overshoot: it runs a hair past home and seats.
          const settle = 1 + 1.4 * Math.pow(v - 1, 3) + 0.4 * Math.pow(v - 1, 2);
          const at = burn.w * (1 - settle);
          if (!burn.seated && v > 0.71 && button) {
            burn.seated = true;
            button.animate(
              [{ translate: "0 0" }, { translate: "-1px 0", offset: 0.3 }, { translate: "0 0" }],
              { duration: 260, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" },
            );
          }
          const shown = (x: number, pad: number) =>
            `polygon(${-pad}px ${-pad}px, ${x.toFixed(1)}px ${-pad}px, ${x.toFixed(1)}px calc(100% + ${pad}px), ${-pad}px calc(100% + ${pad}px))`;
          if (strip) {
            strip.style.translate = `${at.toFixed(1)}px 0`;
            strip.style.clipPath = shown(burn.w - at + 1, 2);
          }
          if (print) {
            print.style.translate = `${at.toFixed(1)}px 0`;
            print.style.clipPath = shown(burn.w - (print.offsetLeft - INSET) - at, 12);
          }
          if (layer) layer.style.clipPath = shown(at, 0);
          if (edge) {
            edge.style.opacity = "1";
            edge.style.translate = `${(at - 12).toFixed(1)}px 0`;
          }
        }
        if (age > COOLDOWN + 30) {
          s.stripBurn = null;
          for (const el of [strip, print]) {
            if (!el) continue;
            el.style.translate = "";
            el.style.clipPath = "";
          }
          if (layer) {
            layer.style.opacity = "0";
            layer.style.clipPath = "";
          }
          if (edge) edge.style.opacity = "0";
          coalsRef.current?.setAttribute("opacity", "0");
        }
      }
      for (const p of s.blaze) {
        p.age += dt;
        p.vx *= Math.pow(0.3, dt);
        p.vy -= 50 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      s.blaze = s.blaze.filter((p) => p.age < p.life);

      // Dropped matches: they fall, tumbling about their balance point, and fall away
      // from the box, so they shrink a little as they go. A coal on the end glows as the
      // air rushes past it, and leaves a thread of smoke hanging where it's been.
      for (const f of s.fallen) {
        f.age += dt;
        f.vy += 980 * dt;
        f.vx *= Math.pow(0.55, dt);
        f.spin *= Math.pow(0.75, dt);
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.angle += f.spin * dt;
        const scale = 1 - 0.16 * smooth(0, FALL_S, f.age);
        const a = (f.angle * Math.PI) / 180;
        const headX = f.x - Math.cos(a) * BALANCE * scale;
        const headY = f.y - Math.sin(a) * BALANCE * scale;
        f.tipX = headX + Math.cos(a) * f.tip * scale;
        f.tipY = headY + Math.sin(a) * f.tip * scale;
        f.el.style.opacity = (f.alpha * (1 - smooth(FALL_S * 0.45, FALL_S, f.age))).toFixed(3);
        f.el.style.transform = `translate(${headX.toFixed(2)}px, ${headY.toFixed(2)}px) rotate(${f.angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        f.heat *= Math.exp(-dt / 0.7);
        // The coal brightens in the rush of air, flickering, as it cools.
        f.fanned = (f.heat / f.heat0) * (1.4 + Math.hypot(f.vx, f.vy) / 420) * (0.85 + 0.15 * Math.sin(f.age * 40 + f.spin));
        for (const { node, base } of f.embers) node.setAttribute("opacity", clamp(base * f.fanned, 0, 1).toFixed(3));
        // Smoke only where the canvas reaches, so a puff is never cut off at its edge.
        f.inReach = f.tipY < button.offsetHeight + PAD - 14 && f.tipX > -PAD + 14 && f.tipX < button.offsetWidth + PAD - 14;
        if (f.heat > 0.06 && f.tip > 0 && f.inReach) {
          f.smokeDue += dt * 34 * f.heat;
          for (; f.smokeDue >= 1; f.smokeDue -= 1) {
            puff(f.tipX, f.tipY, 1, 0.3 + 0.35 * f.heat, -f.vx * 0.08, -f.vy * 0.06, "190, 184, 178");
          }
        }
        if (f.age >= FALL_S) f.el.remove();
      }
      s.fallen = s.fallen.filter((f) => f.age < FALL_S);

      // The flame lights the box and the print on it.
      // Unlit, the match over the box is like tilting it to the lamp: the grit's relief
      // comes up in a soft pool around the head, and a few grains of glass wink as the
      // head moves. Still, they settle. Lit, the flame's own light takes over.
      // Pressed down onto the box, the head shades the spot it's lighting.
      const striker = strikerRef.current;
      if (striker) {
        const near = s.over && !s.lit && !s.spent && stateRef.current !== "fired" && onStriker(s.x, s.y) ? s.alpha : 0;
        s.rake += (near - s.rake) * Math.min(1, dt * (near > s.rake ? 7 : 4));
        const moved = Math.hypot(s.x - s.glintX, s.y - s.glintY) / Math.max(dt, 0.001);
        s.glintX = s.x;
        s.glintY = s.y;
        const stir = near * clamp((moved - 40) / 520, 0, 1);
        s.glint = Math.max(stir, s.glint * Math.exp(-dt / 0.22));
        striker.style.setProperty("--hx", `${(s.x - INSET).toFixed(1)}px`);
        striker.style.setProperty("--hy", `${(s.y - INSET).toFixed(1)}px`);
        striker.style.setProperty("--rake", (s.rake * 0.42 * (1 - 0.35 * s.press)).toFixed(3));
        striker.style.setProperty("--glint", (s.glint * s.rake * 0.6).toFixed(3));
      }
      const glow = glowRef.current;
      const lightAt = along(0.3);
      if (glow) {
        glow.style.setProperty("--gx", `${(lightAt.x - INSET).toFixed(1)}px`);
        glow.style.setProperty("--gy", `${(lightAt.y - INSET).toFixed(1)}px`);
        glow.style.opacity = clamp(fs * 0.85 * breath + s.flash * 0.9, 0, 1).toFixed(3);
      }
      const label = labelRef.current;
      if (label && stateRef.current !== "fired") {
        const near = 1 - clamp(Math.abs(lightAt.x - button.offsetWidth / 2) / 110, 0, 1);
        const lit = fs * breath * near;
        label.style.textShadow =
          lit > 0.01 ? `${PRESSED}, 0 0 ${(4 + 6 * lit).toFixed(1)}px rgb(255 150 60 / ${(0.5 * lit).toFixed(3)})` : PRESSED;
      }

      // Smoke off the tip: a thin thread when calm, thicker and dragged along when
      // the flame is being pulled about.
      const smokeEvery = 120 - 70 * Math.min(1, s.strain + wind / 2400);
      if (s.lit && fs > 0.3 && now - s.lastPuff > smokeEvery) {
        s.lastPuff = now;
        puff(tip.x + (Math.random() - 0.5) * 3, tip.y - 3, 1, 0.42 + 0.3 * Math.min(1, s.strain), tip.vx * 0.3, Math.min(0, tip.vy * 0.2));
      }

      // Firelight on the wood just below the flame.
      const warm = warmRef.current;
      if (warm) {
        warm.setAttribute("x", (1 + charLength).toFixed(2));
        warm.setAttribute("opacity", clamp(fs * breath * 0.75, 0, 1).toFixed(3));
      }

      // Sparks, smoke and the strike flash.
      const fx = fxRef.current;
      const ctx = fx?.getContext("2d");
      if (fx && ctx) {
        const dpr = fx.width / (button.offsetWidth + PAD * 2);
        ctx.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
        ctx.clearRect(-PAD, -PAD, fx.width / dpr, fx.height / dpr);
        for (const p of s.puffs) {
          p.age += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(0.4, dt);
          // Smoke never rises straight: it wavers, more as it thins.
          p.x += Math.sin(p.age * 2.6 + p.curl) * (4 + 8 * (p.age / p.life)) * dt;
          p.r += p.grow * dt;
          const a = p.alpha * (1 - p.age / p.life);
          if (a <= 0) continue;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, `rgba(${p.tint}, ${a})`);
          g.addColorStop(0.6, `rgba(${p.tint}, ${a * 0.4})`);
          g.addColorStop(1, `rgba(${p.tint}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        s.puffs = s.puffs.filter((p) => p.age < p.life);
        ctx.lineCap = "round";
        for (const p of s.sparks) {
          p.age += dt;
          const t = p.age / p.life;
          if (p.ash) {
            // Lifted on the heat, then it loses it and drifts down, turning over as it
            // goes. Some leave the strip still glowing at the edge.
            p.vy += (p.age < 0.35 ? -40 : 30) * dt;
            p.vy *= Math.pow(0.45, dt);
            p.vx += Math.sin(p.age * 5 + p.wobble) * 38 * dt;
            p.vx *= Math.pow(0.4, dt);
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (t >= 1) continue;
            const size = p.size ?? 1;
            const turn = Math.abs(Math.cos(p.age * 5.5 + p.wobble));
            const a = (t < 0.08 ? t / 0.08 : 1 - (t - 0.08) / 0.92) * 0.8;
            const hot = p.wobble > 4.4 ? Math.max(0, 1 - p.age / 0.45) : 0;
            const pale = p.wobble < 2.2 ? 0 : 1;
            const r = Math.round((pale ? 168 : 70) + (255 - (pale ? 168 : 70)) * hot);
            const g = Math.round((pale ? 160 : 64) + (150 - (pale ? 160 : 64)) * hot);
            const b = Math.round((pale ? 152 : 60) + (60 - (pale ? 152 : 60)) * hot);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
            ctx.fillRect(p.x - size / 2, p.y - (size * Math.max(0.25, turn)) / 2, size, size * Math.max(0.25, turn));
            continue;
          }
          if (p.flake) {
            // Tumbles down, glowing out as it goes.
            p.vy += 260 * dt;
            p.vx *= Math.pow(0.3, dt);
            p.x += p.vx * dt + Math.sin(p.age * 14 + p.wobble) * 8 * dt;
            p.y += p.vy * dt;
            if (t >= 1) continue;
            const glow = Math.max(0, 1 - t * 1.8);
            const spin = Math.abs(Math.sin(p.age * 11 + p.wobble));
            ctx.fillStyle = `rgba(${Math.round(60 + 195 * glow)}, ${Math.round(40 + 110 * glow)}, ${Math.round(30 + 10 * glow)}, ${1 - t})`;
            ctx.fillRect(p.x - 0.7, p.y - 0.35 - spin * 0.35, 1.4, 0.7 + spin * 0.7);
            continue;
          }
          if (p.ember) {
            // Carried up on the heat, drifting side to side, slowing as it cools.
            p.vy += -18 * dt;
            p.vy *= Math.pow(0.45, dt);
            p.vx += Math.sin(p.age * 7 + p.wobble) * 70 * dt;
            p.vx *= Math.pow(0.25, dt);
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (t >= 1) continue;
            const flicker = 0.75 + 0.25 * Math.sin(p.age * 31 + p.wobble * 5);
            const a = (t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9) * flicker;
            ctx.fillStyle = `rgba(255, ${Math.round(150 - t * 70)}, 40, ${0.22 * a})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255, ${Math.round(214 - t * 110)}, ${Math.round(120 - t * 90)}, ${a})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 0.75 * (1 - t * 0.5), 0, Math.PI * 2);
            ctx.fill();
            continue;
          }
          p.vy += 820 * dt;
          p.vx *= Math.pow(0.3, dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (t >= 1) continue;
          // A white-hot speck cooling to orange, with only a short streak behind it.
          const fade = 1 - t;
          ctx.strokeStyle = `rgba(255, ${Math.round(196 - t * 90)}, ${Math.round(110 - t * 80)}, ${0.55 * fade})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.006, p.y - p.vy * 0.006);
          ctx.stroke();
          ctx.fillStyle = `rgba(255, ${Math.round(248 - t * 70)}, ${Math.round(214 - t * 150)}, ${fade})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 0.85 * (1 - t * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        s.sparks = s.sparks.filter((p) => p.age < p.life);
        if (s.flash > 0.01) {
          const g = ctx.createRadialGradient(s.flashX, s.flashY, 0, s.flashX, s.flashY, 30);
          g.addColorStop(0, `rgba(255, 250, 230, ${0.9 * s.flash})`);
          g.addColorStop(0.4, `rgba(255, 196, 100, ${0.35 * s.flash})`);
          g.addColorStop(1, "rgba(255, 140, 40, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(s.flashX, s.flashY, 30, 0, Math.PI * 2);
          ctx.fill();
          s.flash *= Math.exp(-dt * 7);
        } else {
          s.flash = 0;
        }
      }

      // Fresh scratches fade into the grit over a few seconds, leaving a ghost.
      const streak = streakRef.current;
      const sctx = streak?.getContext("2d");
      const scratching = now - s.streakAt < 7000;
      if (streak && sctx && scratching) {
        sctx.globalCompositeOperation = "destination-out";
        sctx.fillStyle = `rgba(0, 0, 0, ${1 - Math.exp(-dt / 2.2)})`;
        sctx.fillRect(0, 0, streak.width, streak.height);
        sctx.globalCompositeOperation = "source-over";
      }

      const busy =
        s.present ||
        s.alpha > 0.01 ||
        s.lit ||
        s.auto !== null ||
        s.sparks.length > 0 ||
        s.puffs.length > 0 ||
        s.flash > 0 ||
        s.licks.length > 0 ||
        s.flameSize > 0 ||
        s.rake > 0.005 ||
        s.stripBurn !== null ||
        s.fallen.length > 0 ||
        s.blaze.length > 0 ||
        s.glint > 0.005 ||
        scratching;
      if (busy) s.raf = requestAnimationFrame((t) => frameRef.current(t));
    };
    React.useLayoutEffect(() => {
      frameRef.current = frame;
    });

    const local = (event: React.PointerEvent) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const touch = event.pointerType === "touch";
      // Under a finger the head would be hidden: it sits up and to the left of it.
      return {
        x: event.clientX - rect.left - (touch ? 16 : 0),
        y: event.clientY - rect.top - (touch ? 30 : 0),
      };
    };

    const onStriker = (x: number, y: number) => {
      const button = buttonRef.current;
      if (!button) return false;
      return x > INSET && x < button.offsetWidth - INSET && y > INSET - 4 && y < button.offsetHeight - INSET + 4;
    };

    const handlePointerEnter = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerEnter?.(event);
      const s = sim.current;
      s.pointerType = event.pointerType;
      if (disabled || event.pointerType === "touch") return;
      s.over = true;
      const p = local(event);
      s.x = p.x;
      s.y = p.y;
      s.lastX = p.x;
      s.lastY = p.y;
      s.lastT = performance.now();
      s.present = true;
      kick();
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(event);
      const s = sim.current;
      if (disabled || s.auto) return;
      if (event.pointerType === "touch" && !s.pressed) return;
      const now = performance.now();
      const p = local(event);
      const dx = p.x - s.lastX;
      const dy = p.y - s.lastY;
      const dist = Math.hypot(dx, dy);
      const dtMs = Math.max(1, now - s.lastT);
      s.speed = s.speed * 0.55 + (dist / dtMs) * 0.45;
      s.vx = s.vx * 0.6 + (dx / dtMs) * 0.4;
      s.moved += dist;
      if (s.pressed && !s.lit && !s.spent && !s.arriving && stateRef.current !== "fired" && now >= s.readyAt && onStriker(p.x, p.y)) {
        scratch(s.lastX, s.lastY, p.x, p.y, s.speed);
        s.stroke = s.speed > 0.2 ? s.stroke + dist : s.stroke * 0.5;
        if (s.speed > SPARK_SPEED && Math.random() < (s.speed - SPARK_SPEED) * 1.6) {
          spark(p.x, p.y, 1 + Math.round(Math.random() * 2), 0.9, dx > 0 ? 1 : -1);
        }
        if (s.stroke > STRIKE_DISTANCE && s.speed > STRIKE_SPEED) {
          s.x = p.x;
          s.y = p.y;
          ignite(now);
        }
      }
      s.x = p.x;
      s.y = p.y;
      s.lastX = p.x;
      s.lastY = p.y;
      s.lastT = now;
      kick();
    };

    const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(event);
      if (disabled) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const s = sim.current;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const p = local(event);
      s.pointerType = event.pointerType;
      s.pressed = true;
      s.moved = 0;
      s.stroke = 0;
      s.speed = 0;
      s.lastX = p.x;
      s.lastY = p.y;
      s.lastT = performance.now();
      if (event.pointerType === "touch") {
        s.present = true;
        if (!s.lit) {
          s.x = p.x;
          s.y = p.y;
        }
      }
      kick();
    };

    const endPress = (event: React.PointerEvent<HTMLButtonElement>) => {
      const s = sim.current;
      s.pressed = false;
      // On touch an unlit match goes back in the box once the finger lifts.
      if (event.pointerType === "touch" && !s.lit) {
        later(() => {
          if (!sim.current.lit && !sim.current.pressed) sim.current.present = false;
          kick();
        }, 900);
      }
    };

    const handlePointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(event);
      const s = sim.current;
      if (event.pointerType === "touch") return;
      s.over = false;
      if (s.lit) {
        // Wander off with a lit match and you drop it.
        go("idle");
        onBurnOut?.();
        dropMatch();
      }
      s.present = false;
      kick();
    };

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      const s = sim.current;
      if (stateRef.current === "fired" || disabled) {
        event.preventDefault();
        return;
      }
      if (event.detail === 0) {
        // Keyboard: Enter strikes a match, and Enter again with it lit fires.
        if (s.lit) fire(event);
        else {
          event.preventDefault();
          if (!s.auto) autoStrike();
        }
        return;
      }
      if (s.lit && s.moved < 10) {
        fire(event);
        return;
      }
      event.preventDefault();
      if (!s.lit && s.moved < 4) teach();
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(event);
      if (event.key === "Escape" && sim.current.lit) {
        event.preventDefault();
        putOut();
      }
    };

    const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
      onBlur?.(event);
      const s = sim.current;
      if (!s.over && !s.lit && s.pointerType !== "touch") {
        s.present = false;
        kick();
      }
    };

    const lit = state === "lit";

    return (
      <button
        ref={setButtonRef}
        type={type}
        disabled={disabled}
        data-state={state}
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          endPress(event);
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          endPress(event);
        }}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={cn(
          "group/match relative isolate inline-flex h-12 min-w-64 touch-none items-center justify-center rounded-[13.5px] px-6 outline-none select-none",
          // The box's printed sleeve: black ink on card, with a soft light from above.
          "bg-[radial-gradient(120%_100%_at_50%_0%,rgb(255_255_255/0.07),transparent_60%),linear-gradient(to_bottom,#24211f,#131110)]",
          "shadow-[0_0_0_1px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.1),0_1px_1px_rgb(0_0_0/0.16),0_2px_4px_-1px_rgb(0_0_0/0.12),0_8px_16px_-6px_rgb(0_0_0/0.2)]",
          "dark:shadow-[0_0_0_1px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.1),0_1px_1px_rgb(0_0_0/0.3),0_2px_4px_-1px_rgb(0_0_0/0.25),0_8px_16px_-6px_rgb(0_0_0/0.35)]",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-none",
          className,
        )}
        {...props}
      >
        {/* The sleeve's print: paper grain, a fine cream rule just inside the edge with a
            dot at each end, and the corners rubbed back to the grey card underneath. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[13.5px] opacity-25 mix-blend-soft-light"
          style={{ backgroundImage: PAPER, backgroundSize: "160px 160px" }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-[1.25px] rounded-[12.25px] border-[0.5px] border-[#e8d6b4]/[0.16]"
        />
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-[2.5px] size-[1.5px] -translate-y-1/2 rounded-full bg-[#e8d6b4]/25" />
        <span aria-hidden className="pointer-events-none absolute top-1/2 right-[2.5px] size-[1.5px] -translate-y-1/2 rounded-full bg-[#e8d6b4]/25" />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[13.5px] [background:radial-gradient(7px_5px_at_1px_1px,rgb(150_140_130/0.22),transparent),radial-gradient(9px_6px_at_calc(100%-1px)_calc(100%-1px),rgb(150_140_130/0.18),transparent),radial-gradient(6px_4px_at_calc(100%-2px)_1px,rgb(150_140_130/0.12),transparent)]"
        />

        {/* The striker: red phosphorus and powdered glass, glued to the side of the box. */}
        <span
          ref={strikerRef}
          aria-hidden
          className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-[10.5px] bg-[linear-gradient(to_bottom,#5e3424,#4c2a1d_55%,#3d2118)] shadow-[inset_0_1px_2px_rgb(0_0_0/0.65),inset_0_-1px_0_rgb(255_225_200/0.07),0_0_0_0.5px_rgb(240_220_190/0.14),0_1px_0_rgb(255_240_220/0.05)]"
        >
          <svg className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              {/* Coarse and raised: grit you can feel, lit from above so every grain
                  throws a little shadow. */}
              <filter id={`${id}-grit`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                {/* Uneven coating: the phosphorus went on a little thicker in places. */}
                <feTurbulence type="fractalNoise" baseFrequency="0.035 0.06" numOctaves="2" seed="4" result="patch" />
                <feColorMatrix in="patch" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.04  0 0 0 0 0.02  1.2 0 0 0 -0.5" result="mottle" />
                {/* The grains themselves, as a height map. */}
                <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="11" result="noise" />
                <feDiffuseLighting in="noise" surfaceScale="1.1" diffuseConstant="1" lightingColor="#fff" result="relief">
                  <feDistantLight azimuth="250" elevation="52" />
                </feDiffuseLighting>
                {/* Keep only the shading: dark on the grains' far sides, light on the near. */}
                <feColorMatrix in="relief" type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.02  0 0 0 0 0.01  -1.7 0 0 0 1.02" result="shade" />
                <feColorMatrix in="relief" type="matrix" values="0 0 0 0 1  0 0 0 0 0.86  0 0 0 0 0.74  1.1 0 0 0 -0.96" result="lit" />
                {/* Now and then a grain of glass catches the light. */}
                <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.98  0 0 0 0 0.88  0 0 0 0 0.78  -14 0 0 0 3.1" result="glass" />
                <feComponentTransfer in="glass" result="glints">
                  <feFuncA type="linear" slope="0.12" />
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode in="mottle" />
                  <feMergeNode in="shade" />
                  <feMergeNode in="lit" />
                  <feMergeNode in="glints" />
                </feMerge>
              </filter>
              {/* The same grit lit low and raking, so its relief stands up. Only the lit faces
                  are kept, in a warm lamplight cream. */}
              <filter id={`${id}-rake`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="11" result="noise" />
                <feDiffuseLighting in="noise" surfaceScale="1.6" diffuseConstant="1" lightingColor="#fff" result="relief">
                  <feDistantLight azimuth="250" elevation="30" />
                </feDiffuseLighting>
                <feColorMatrix in="relief" type="matrix" values="0 0 0 0 1  0 0 0 0 0.86  0 0 0 0 0.7  2.4 0 0 0 -1.25" result="lit" />
                <feColorMatrix in="relief" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.03  0 0 0 0 0.01  -2.4 0 0 0 1.05" result="shade" />
                <feMerge>
                  <feMergeNode in="shade" />
                  <feMergeNode in="lit" />
                </feMerge>
              </filter>
              {/* Only the highest grains: a few points of glass, never a dusting. */}
              <filter id={`${id}-glint`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="11" result="noise" />
                <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.74  -30 0 0 0 7.35" result="points" />
                {/* Each one a hard point with a small warm bloom, so it twinkles, not specks. */}
                <feGaussianBlur in="points" stdDeviation="1.1" result="bloom" />
                <feColorMatrix in="bloom" type="matrix" values="0 0 0 0 1  0 0 0 0 0.72  0 0 0 0 0.42  0 0 0 2.2 0" result="warm" />
                <feMerge>
                  <feMergeNode in="warm" />
                  <feMergeNode in="points" />
                </feMerge>
              </filter>
              {/* A faint diagonal hatch printed under the coating, the way striker strips are. */}
              <pattern id={`${id}-hatch`} width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
                <rect width="1" height="3.2" fill="#1b0d08" />
              </pattern>
              {/* Worn away along the middle, where matches have been struck. */}
              <linearGradient id={`${id}-wear`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="1" />
                <stop offset="0.3" stopColor="#fff" stopOpacity="0.5" />
                <stop offset="0.5" stopColor="#fff" stopOpacity="0.08" />
                <stop offset="0.72" stopColor="#fff" stopOpacity="0.5" />
                <stop offset="1" stopColor="#fff" stopOpacity="1" />
              </linearGradient>
              <mask id={`${id}-wearmask`}>
                <rect width="100%" height="100%" fill={`url(#${id}-wear)`} />
              </mask>
              <filter id={`${id}-scuff`} x="-10%" y="-200%" width="120%" height="500%">
                <feGaussianBlur stdDeviation="1.2 0.5" />
              </filter>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${id}-hatch)`} opacity="0.5" mask={`url(#${id}-wearmask)`} />
            <rect width="100%" height="100%" filter={`url(#${id}-grit)`} />
            {/* Old strikes. */}
            <g filter={`url(#${id}-scuff)`}>
              {OLD_MARKS.map((mark, i) =>
                mark.tone === "soot" ? (
                  <ellipse
                    key={i}
                    cx={`${mark.x * 100}%`}
                    cy={`${mark.y * 100}%`}
                    rx="10"
                    ry="3"
                    fill="#0c0604"
                    opacity="0.22"
                  />
                ) : (
                  <line
                    key={i}
                    x1={`${mark.x * 100}%`}
                    y1={`${mark.y * 100}%`}
                    x2={`${(mark.x + mark.length) * 100}%`}
                    y2={`${mark.y * 100 + mark.tilt * 4}%`}
                    stroke={mark.tone === "pale" ? "#e9c7a6" : "#1a0b06"}
                    strokeOpacity={mark.tone === "pale" ? 0.09 : 0.32}
                    strokeWidth={mark.tone === "pale" ? 2.6 : 1}
                    strokeLinecap="round"
                  />
                ),
              )}
            </g>
          </svg>
          {/* The grit under the match head, lit low so its relief stands up... */}
          <svg
            className="absolute inset-0 h-full w-full [mask-image:radial-gradient(84px_34px_at_var(--hx,-200px)_var(--hy,-200px),#000,rgb(0_0_0/0.4)_45%,transparent)]"
            style={{ opacity: "var(--rake, 0)" }}
            aria-hidden
          >
            <rect width="100%" height="100%" filter={`url(#${id}-rake)`} />
          </svg>
          {/* ...and a few grains of glass winking as it moves across. */}
          <svg
            className="absolute inset-0 h-full w-full mix-blend-screen [mask-image:radial-gradient(44px_24px_at_var(--hx,-200px)_var(--hy,-200px),transparent_14%,#000_30%,rgb(0_0_0/0.5)_60%,transparent)]"
            style={{ opacity: "var(--glint, 0)" }}
            aria-hidden
          >
            <rect width="100%" height="100%" filter={`url(#${id}-glint)`} />
          </svg>
          <canvas ref={streakRef} className="absolute inset-0 h-full w-full" />
          {/* The stroke the box demonstrates: a pale scuff, a tapering streak of friction
              heat, its glow, and a bright point at the front. Drawn running rightwards;
              mirrored for a stroke to the left. */}
          <span ref={teachRef} aria-hidden className="pointer-events-none absolute h-[12px] -translate-y-1/2 [transform-origin:50%_50%]">
            <span
              className="absolute inset-x-0 top-1/2 h-[6px] -translate-y-1/2 opacity-0 [background:linear-gradient(to_bottom,transparent,rgb(240_214_190/0.5)_35%,rgb(246_226_206/0.62)_55%,rgb(240_214_190/0.4)_75%,transparent)]"
              style={{
                maskImage: `linear-gradient(to right, transparent, #000 22%, #000 86%, transparent), ${SCRATCH_MASK}`,
                WebkitMaskImage: `linear-gradient(to right, transparent, #000 22%, #000 86%, transparent), ${SCRATCH_MASK}`,
                maskSize: "100% 100%, 120px 6px",
                WebkitMaskSize: "100% 100%, 120px 6px",
                maskComposite: "intersect",
                WebkitMaskComposite: "source-in",
              }}
            />
            <span className="absolute top-[calc(50%-1.5px)] right-full h-[3px] w-[72px] opacity-0 mix-blend-screen [transform-origin:100%_50%] [clip-path:polygon(0_46%,100%_0,100%_100%,0_54%)] [background:linear-gradient(to_right,transparent,rgb(255_120_50/0.35)_45%,rgb(255_190_120/0.85)_82%,rgb(255_246_228))]" />
            <span className="absolute top-[calc(50%-5px)] right-full h-[10px] w-[60px] rounded-full opacity-0 mix-blend-screen blur-[3px] [transform-origin:100%_50%] [background:linear-gradient(to_right,transparent,rgb(255_140_60/0.4))]" />
            <span className="absolute top-[calc(50%-7px)] -left-[7px] size-[14px] rounded-full opacity-0 mix-blend-screen [background:radial-gradient(circle,rgb(255_250_238)_0_14%,rgb(255_206_140/0.7)_26%,rgb(255_140_60/0.2)_50%,transparent_70%)]" />
          </span>
          {/* Scorch where the flame touched the box. */}
          <span
            ref={scorchRef}
            className="absolute inset-0 opacity-0 [background:radial-gradient(circle_at_var(--sx,50%)_var(--sy,50%),rgb(10_5_3/0.9),rgb(20_10_6/0.55)_9px,transparent_24px)]"
          />
          {/* Firelight on the grit. */}
          {/* The flash of a strike, running out across the grit. */}
          <span
            ref={ringRef}
            className="absolute inset-0 opacity-0 mix-blend-screen [transform-origin:var(--rx,50%)_var(--ry,50%)] [background:radial-gradient(circle_at_var(--rx,50%)_var(--ry,50%),transparent_18px,rgb(255_214_150/0.5)_30px,rgb(255_150_70/0.22)_44px,transparent_64px)]"
          />
          <span
            ref={glowRef}
            className="absolute inset-0 opacity-0 mix-blend-screen [background:radial-gradient(circle_at_var(--gx,50%)_var(--gy,50%),rgb(255_170_80/0.55),rgb(255_120_40/0.18)_38px,transparent_90px)]"
          />
        </span>

        {/* The print: the word set in spaced capitals between two small rules, the way a
            matchbox label is set. A hint takes its place for a moment when there's
            something to say, and the rules step aside to make room. */}
        <span
          ref={labelRef}
          className="relative z-[1] flex items-center gap-[7px] text-[14px] leading-none font-semibold tracking-[0.14em] text-[#ecdcbf] uppercase tabular-nums"
          style={{ textShadow: PRESSED }}
        >
          <span
            aria-hidden
            className={cn(
              "relative flex items-center gap-[5px] transition-[opacity,translate]",
              hint ? "-translate-x-2 opacity-0 duration-200 ease-in" : "delay-100 duration-300 ease-out",
            )}
          >
            <span
              className={cn(
                "flex items-center gap-[5px] transition-opacity",
                showing === "press" ? "opacity-0 duration-150 ease-in" : "delay-150 duration-300 ease-out",
              )}
            >
              <span className="h-px w-4 bg-gradient-to-r from-transparent to-current opacity-40" />
              <span className="size-[3px] rotate-45 bg-current opacity-55" />
            </span>
            {/* Lit: a chevron pointing in at the words. */}
            <span
              className={cn(
                "absolute top-1/2 right-0 -mt-[3.5px] transition-[opacity,translate]",
                showing === "press"
                  ? "translate-x-0 opacity-80 delay-150 duration-300 ease-out"
                  : "-translate-x-[3px] opacity-0 duration-150 ease-in",
              )}
            >
              <span ref={(node) => { chevronRefs.current[0] = node; }} className="block">
                <svg width="5" height="7" viewBox="0 0 5 7" fill="none" className="block">
                  <path d="M1 1l3 2.5L1 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
          </span>
          {/* A one-line window the print rolls through. */}
          <span
            ref={windowRef}
            className="relative -my-[3px] py-[3px] transition-[width] duration-300 ease-[cubic-bezier(0.3,0.7,0.2,1)] [overflow-x:visible] [overflow-y:clip]"
          >
            {/* The trailing tracking would push the word off centre; pull it back. */}
            <span ref={wordRef} className={cn("-mr-[0.14em] block", showing !== "word" && "opacity-0")} style={INK}>
              {children}
            </span>
            <span
              ref={hintRef}
              aria-hidden
              className={cn("absolute top-[3px] left-1/2 -mr-[0.14em] whitespace-nowrap [transform:translateX(-50%)]", showing !== "hint" && "opacity-0")}
              style={INK}
            >
              {hintText}
            </span>
            {/* Lit: what to do next, in the label's own words where it has them. */}
            <span
              ref={pressRef}
              aria-hidden
              className={cn("absolute top-[3px] left-1/2 -mr-[0.14em] whitespace-nowrap [transform:translateX(-50%)]", showing !== "press" && "opacity-0")}
              style={INK}
            >
              {typeof children === "string" ? `Press to ${children}` : "Press now"}
            </span>
          </span>
          <span
            aria-hidden
            className={cn(
              "relative flex items-center gap-[5px] transition-[opacity,translate]",
              hint ? "translate-x-2 opacity-0 duration-200 ease-in" : "delay-100 duration-300 ease-out",
            )}
          >
            <span
              className={cn(
                "flex items-center gap-[5px] transition-opacity",
                showing === "press" ? "opacity-0 duration-150 ease-in" : "delay-150 duration-300 ease-out",
              )}
            >
              <span className="size-[3px] rotate-45 bg-current opacity-55" />
              <span className="h-px w-4 bg-gradient-to-l from-transparent to-current opacity-40" />
            </span>
            {/* Lit: a chevron pointing in at the words. */}
            <span
              className={cn(
                "absolute top-1/2 left-0 -mt-[3.5px] transition-[opacity,translate]",
                showing === "press"
                  ? "translate-x-0 opacity-80 delay-150 duration-300 ease-out"
                  : "translate-x-[3px] opacity-0 duration-150 ease-in",
              )}
            >
              <span ref={(node) => { chevronRefs.current[1] = node; }} className="block">
                <svg width="5" height="7" viewBox="0 0 5 7" fill="none" className="block -scale-x-100">
                  <path d="M1 1l3 2.5L1 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
          </span>
        </span>
        {/* The strip burning, over the print and all, and the empty slot it leaves. */}
        <span ref={burnRef} aria-hidden className="pointer-events-none absolute inset-[3px] z-[1] overflow-hidden rounded-[10.5px] opacity-0">
          <svg className="absolute inset-0 h-full w-full">
            <defs>
              <radialGradient ref={burnReachRef} id={`${id}-stripreach`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">
                <stop offset="0" stopColor="#fff" />
                <stop offset="1" stopColor="#000" />
              </radialGradient>
              {STRIP_LAYERS.map(({ name, field }, i) => (
                <React.Fragment key={name}>
                  <filter id={`${id}-strip${name}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency={FIELDS[field].freq}
                      numOctaves={FIELDS[field].octaves}
                      seed={FIELDS[field].seed}
                      result="raw"
                    />
                    <feColorMatrix in="raw" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="noise" />
                    <feComposite
                      in="SourceGraphic"
                      in2="noise"
                      operator="arithmetic"
                      k2={FIELDS[field].grad}
                      k3={FIELDS[field].noise}
                      result="field"
                    />
                    <feComponentTransfer
                      ref={(node) => {
                        burnFrontRefs.current[i] = node;
                      }}
                      in="field"
                    >
                      <feFuncR type="linear" slope="10" intercept="-200" />
                      <feFuncG type="linear" slope="10" intercept="-200" />
                      <feFuncB type="linear" slope="10" intercept="-200" />
                      <feFuncA type="linear" slope="0" intercept="1" />
                    </feComponentTransfer>
                  </filter>
                  <mask id={`${id}-strip${name}mask`} x="0" y="0" width="100%" height="100%">
                    <rect width="100%" height="100%" fill={`url(#${id}-stripreach)`} filter={`url(#${id}-strip${name})`} />
                  </mask>
                </React.Fragment>
              ))}
              {/* Grey ash mottling the char. */}
              <filter id={`${id}-stripash`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.09 0.16" numOctaves="3" seed="31" />
                <feColorMatrix type="matrix" values="0 0 0 0 0.4  0 0 0 0 0.37  0 0 0 0 0.34  -3.2 0 0 0 1.75" />
              </filter>
              {/* Coals: bright points with a glow round them. */}
              <filter id={`${id}-stripcoals`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves="2" seed="9" />
                <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 0.42  0 0 0 0 0.1  14 0 0 0 -10.6" result="spots" />
                <feGaussianBlur in="spots" stdDeviation="1.4" result="bloom" />
                <feMerge>
                  <feMergeNode in="bloom" />
                  <feMergeNode in="spots" />
                </feMerge>
              </filter>
              <filter id={`${id}-stripbloom`} x="-10%" y="-50%" width="120%" height="200%">
                <feGaussianBlur stdDeviation="2.2" />
              </filter>
              <linearGradient id={`${id}-charface`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#24120b" />
                <stop offset="0.5" stopColor="#140805" />
                <stop offset="1" stopColor="#0b0403" />
              </linearGradient>
              {/* The slot the strip leaves: the dark inside of the box, shaded under the lip. */}
              <linearGradient id={`${id}-void`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#020101" />
                <stop offset="0.3" stopColor="#0a0605" />
                <stop offset="0.75" stopColor="#0d0807" />
                <stop offset="1" stopColor="#050303" />
              </linearGradient>
            </defs>
            {/* Browning, ahead of the fire and in the spot before it catches. */}
            <rect width="100%" height="100%" fill="#2e1309" opacity="0.62" mask={`url(#${id}-stripbrownmask)`} />
            {/* The hot edge, with its glow. */}
            <g ref={burnGlowRef} opacity="0">
              <g filter={`url(#${id}-stripbloom)`} opacity="0.9">
                <rect width="100%" height="100%" fill="#ff7a24" mask={`url(#${id}-stripglowmask)`} />
              </g>
              <rect width="100%" height="100%" fill="#ffc874" mask={`url(#${id}-stripglowmask)`} />
            </g>
            {/* Char behind it, mottled with ash, coals in it; then burning through. */}
            <g mask={`url(#${id}-stripcharmask)`}>
              <rect width="100%" height="100%" fill={`url(#${id}-charface)`} />
              <rect width="100%" height="100%" filter={`url(#${id}-stripash)`} opacity="0.35" />
              <g ref={coalsRef} opacity="0">
                <rect width="100%" height="100%" filter={`url(#${id}-stripcoals)`} />
              </g>
              <g ref={emberRimRef} opacity="0">
                <g filter={`url(#${id}-stripbloom)`} opacity="0.85">
                  <rect width="100%" height="100%" fill="#ff5a14" mask={`url(#${id}-striprimmask)`} />
                </g>
                <rect width="100%" height="100%" fill="#ff9a40" opacity="0.85" mask={`url(#${id}-striprimmask)`} />
              </g>
              <rect width="100%" height="100%" fill={`url(#${id}-void)`} mask={`url(#${id}-stripholemask)`} />
            </g>
          </svg>
          {/* The fresh strip's edge, shading the dark as it slides in. */}
          <span
            ref={renewEdgeRef}
            className="absolute inset-y-0 left-0 w-[12px] opacity-0 [background:linear-gradient(to_right,transparent,rgb(0_0_0/0.6))]"
          />
        </span>
        <span className="sr-only">
          {lit ? "Match lit. Press now to go ahead, or Escape to put it out." : "Strike a match across the box to light it first."}
        </span>
        <span className="sr-only" aria-live="polite">
          {hint ? hintText : ""}
        </span>

        {/* The match in your hand. Its head is the pointer. */}
        <svg
          ref={matchRef}
          aria-hidden
          width="1"
          height="1"
          className="pointer-events-none absolute top-0 left-0 z-[3] overflow-visible opacity-0"
          style={{ transformOrigin: "0 0" }}
        >
          <defs>
            {/* A square stick seen a little from above: a lit top face, a crisp edge, a shaded side. */}
            <linearGradient id={`${id}-wood`} x1="0" y1="-2.3" x2="0" y2="2.3" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#f7e8c8" />
              <stop offset="0.1" stopColor="#efdcb5" />
              <stop offset="0.46" stopColor="#e6cfa1" />
              <stop offset="0.5" stopColor="#ead4a8" />
              <stop offset="0.57" stopColor="#d3ae7b" />
              <stop offset="0.88" stopColor="#c29862" />
              <stop offset="1" stopColor="#9a6f40" />
            </linearGradient>
            {/* Aspen: long fibres that catch the light as ridges, colour streaks along them,
                and the odd short dark pore. */}
            <filter id={`${id}-grain`} x="0" y="-10%" width="100%" height="120%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.03 0.8" numOctaves="4" seed="7" result="noise" />
              <feDiffuseLighting in="noise" surfaceScale="0.15" diffuseConstant="1.03" lightingColor="#fff" result="relief">
                <feDistantLight azimuth="250" elevation="58" />
              </feDiffuseLighting>
              <feComposite in="SourceGraphic" in2="relief" operator="arithmetic" k1="1.06" result="lit" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.44  0 0 0 0 0.24  1.8 0 0 0 -1.02" result="streaks" />
              <feTurbulence type="fractalNoise" baseFrequency="0.3 2.4" numOctaves="1" seed="21" result="poreNoise" />
              <feColorMatrix in="poreNoise" type="matrix" values="0 0 0 0 0.32  0 0 0 0 0.19  0 0 0 0 0.08  9 0 0 0 -6.2" result="pores" />
              <feMerge result="wood">
                <feMergeNode in="lit" />
                <feMergeNode in="streaks" />
                <feMergeNode in="pores" />
              </feMerge>
              <feComposite in="wood" in2="SourceGraphic" operator="in" />
            </filter>
            {/* The head is a bead of gritty paste, lit as a real surface: its height is the
                bead's own rounded shape plus fine grain, so light and a broken, matte sheen
                fall across it the way they would on the real thing. */}
            <filter id={`${id}-paste`} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="dome" />
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="3" result="noise" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.07 0 0 0 0" result="bumps" />
              <feComposite in="dome" in2="bumps" operator="arithmetic" k2="1" k3="1" result="height" />
              <feDiffuseLighting in="height" surfaceScale="2.6" diffuseConstant="1.2" lightingColor="#fff" result="diffuse">
                <feDistantLight azimuth="235" elevation="50" />
              </feDiffuseLighting>
              <feComposite in="SourceGraphic" in2="diffuse" operator="arithmetic" k1="1.02" result="shaded" />
              <feSpecularLighting in="height" surfaceScale="2.6" specularConstant="0.55" specularExponent="10" lightingColor="#ffe3d6" result="spec">
                <fePointLight x="-7" y="-10" z="16" />
              </feSpecularLighting>
              <feComposite in="spec" in2="SourceAlpha" operator="in" result="sheen" />
              <feComposite in="shaded" in2="sheen" operator="arithmetic" k2="1" k3="0.42" result="glazed" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 0.8  0 0 0 0 0.7  10 0 0 0 -7.5" result="grit" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.24  0 0 0 0 0.04  0 0 0 0 0.03  -7 0 0 0 2.45" result="pits" />
              <feMerge result="paste">
                <feMergeNode in="glazed" />
                <feMergeNode in="pits" />
                <feMergeNode in="grit" />
              </feMerge>
              <feComposite in="paste" in2="SourceGraphic" operator="in" />
            </filter>
            {/* Burnt paste: black and bumpy, flecked with grey ash, with only a dull sheen. */}
            <filter id={`${id}-ash`} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceAlpha" stdDeviation="2.8" result="dome" />
              <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="3" seed="9" result="noise" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.16 0 0 0 0" result="bumps" />
              <feComposite in="dome" in2="bumps" operator="arithmetic" k2="1" k3="1" result="height" />
              <feSpecularLighting in="height" surfaceScale="3" specularConstant="0.32" specularExponent="7" lightingColor="#c9bcb4" result="spec">
                <fePointLight x="-7" y="-10" z="16" />
              </feSpecularLighting>
              <feComposite in="spec" in2="SourceAlpha" operator="in" result="sheen" />
              <feComposite in="SourceGraphic" in2="sheen" operator="arithmetic" k2="1" k3="0.5" result="lit" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.56  0 0 0 0 0.52  0 0 0 0 0.5  2 0 0 0 -1.3" result="flecks" />
              <feMerge result="char">
                <feMergeNode in="lit" />
                <feMergeNode in="flecks" />
              </feMerge>
              <feComposite in="char" in2="SourceGraphic" operator="in" />
            </filter>
            {/* Cooling paste: a dense scatter of hot specks. */}
            <filter id={`${id}-coals`} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="11" result="noise" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  9 0 0 0 -5.1" result="spots" />
              <feGaussianBlur in="spots" stdDeviation="0.2" result="soft" />
              <feComposite in="SourceGraphic" in2="soft" operator="in" />
            </filter>
            {/* Glowing spots in the char: only the hottest of a fine noise shows. */}
            <filter id={`${id}-embers`} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed="5" result="noise" />
              <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  14 0 0 0 -9.3" result="spots" />
              <feGaussianBlur in="spots" stdDeviation="0.18" result="soft" />
              <feComposite in="SourceGraphic" in2="soft" operator="in" />
            </filter>
            <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.6" />
            </filter>
            <filter id={`${id}-near`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="0.9" />
            </filter>
            <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="0.6" />
            </filter>
            {/* Lit from the upper left: a warm red body, darker where it turns away. */}
            <radialGradient id={`${id}-head`} cx="-2.4" cy="-2.2" r="11" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#dc4a2e" />
              <stop offset="0.3" stopColor="#bd2c1b" />
              <stop offset="0.62" stopColor="#951e13" />
              <stop offset="0.9" stopColor="#66130c" />
              <stop offset="1" stopColor="#4c0d08" />
            </radialGradient>
            {/* Light bounced up off the box onto the underside of the bead. */}
            <linearGradient id={`${id}-bounce`} x1="0" y1="1.5" x2="0" y2="5" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#d8743e" stopOpacity="0" />
              <stop offset="1" stopColor="#e08a50" stopOpacity="0.5" />
            </linearGradient>
            {/* White-hot paste, the instant it goes off. */}
            <radialGradient id={`${id}-hot`} cx="-3.6" cy="3.2" r="13" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#ffe9a0" />
              <stop offset="0.14" stopColor="#ffb238" />
              <stop offset="0.45" stopColor="#ff7f1f" />
              <stop offset="1" stopColor="#e2511a" />
            </radialGradient>
            {/* Cooling from the glow: deep ember red, darker where it's thinnest. */}
            <radialGradient id={`${id}-ember`} cx="-2.4" cy="-2.2" r="11" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#7c2a12" />
              <stop offset="0.5" stopColor="#58190b" />
              <stop offset="1" stopColor="#350d06" />
            </radialGradient>
            {/* Scorched paste: a warm, dark brown going towards black. */}
            <radialGradient id={`${id}-scorch`} cx="-2.4" cy="-2.2" r="11" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#5e2412" />
              <stop offset="0.5" stopColor="#3f170b" />
              <stop offset="1" stopColor="#220b05" />
            </radialGradient>
            <radialGradient id={`${id}-burnt`} cx="-2.4" cy="-2.2" r="11" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#3b322e" />
              <stop offset="0.4" stopColor="#1f1816" />
              <stop offset="1" stopColor="#090706" />
            </radialGradient>
            {/* The burn field: highest where the head struck the box, falling away across
                it, broken up by noise so the burn spreads in tongues and patches. */}
            <radialGradient id={`${id}-reach`} cx="-3.6" cy="3.2" r="15" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff" />
              <stop offset="1" stopColor="#000" />
            </radialGradient>
            {FRONTS.map(({ name }, i) => (
              <React.Fragment key={name}>
                <filter
                  id={`${id}-${name}front`}
                  filterUnits="userSpaceOnUse"
                  x="-9"
                  y="-7"
                  width="23"
                  height="14"
                  colorInterpolationFilters="sRGB"
                >
                  <feTurbulence type="fractalNoise" baseFrequency="0.38" numOctaves="3" seed="17" result="raw" />
                  <feColorMatrix in="raw" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="noise" />
                  <feComposite in="SourceGraphic" in2="noise" operator="arithmetic" k2="1" k3="0.55" result="field" />
                  <feComponentTransfer
                    ref={(node) => {
                      frontRefs.current[i] = node;
                    }}
                    in="field"
                  >
                    <feFuncR type="linear" slope={FRONTS[i].edge} intercept="-20" />
                    <feFuncG type="linear" slope={FRONTS[i].edge} intercept="-20" />
                    <feFuncB type="linear" slope={FRONTS[i].edge} intercept="-20" />
                    <feFuncA type="linear" slope="0" intercept="1" />
                  </feComponentTransfer>
                </filter>
                <mask id={`${id}-${name}mask`} maskUnits="userSpaceOnUse" x="-9" y="-7" width="23" height="14">
                  <rect x="-9" y="-7" width="23" height="14" fill={`url(#${id}-reach)`} filter={`url(#${id}-${name}front)`} />
                </mask>
              </React.Fragment>
            ))}
            {/* Charred wood: rounded and shrunken, a dull sheen on top. */}
            <linearGradient id={`${id}-char`} x1="0" y1="-2.1" x2="0" y2="2.1" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#3a2c25" />
              <stop offset="0.3" stopColor="#1a1310" />
              <stop offset="1" stopColor="#060404" />
            </linearGradient>
            <linearGradient id={`${id}-browning`}>
              <stop offset="0" stopColor="#3b2414" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#7a4a24" stopOpacity="0.6" />
              <stop offset="1" stopColor="#a8743e" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${id}-warm`}>
              <stop offset="0" stopColor="#ff9a3c" stopOpacity="0.9" />
              <stop offset="0.35" stopColor="#ff7a24" stopOpacity="0.35" />
              <stop offset="1" stopColor="#ff6a10" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${id}-under`}>
              <path d={HEAD_PATH} transform="translate(0 0)" />
            </clipPath>
            {/* Only the wood the fire hasn't reached. */}
            <clipPath id={`${id}-unburnt`}>
              <path ref={unburntRef} d={`M-10 -4H${MATCH_LENGTH + 4}V4H-10Z`} />
            </clipPath>
            {/* Ash greys the charcoal where it burnt first, near the head. */}
            <linearGradient ref={ashFadeRef} id={`${id}-ashfade`} x1="3" y1="0" x2="4" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#a39992" stopOpacity="0.42" />
              <stop offset="0.55" stopColor="#7a716b" stopOpacity="0.18" />
              <stop offset="1" stopColor="#5d5550" stopOpacity="0" />
            </linearGradient>
            <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="1.1" />
            </filter>
            <clipPath id={`${id}-stick`}>
              <path d={STICK_PATH} />
            </clipPath>
          </defs>

          {/* Shadows: a soft one thrown far while held up, a tight one where it meets the box. */}
          <g ref={farShadowRef} data-shadow opacity="0" filter={`url(#${id}-soft)`} fill="#000">
            <path d={STICK_PATH} />
            <path d={HEAD_PATH} />
          </g>
          <g ref={nearShadowRef} data-shadow opacity="0" filter={`url(#${id}-near)`} fill="#000">
            <path d={STICK_PATH} />
            <path d={HEAD_PATH} />
          </g>
          {/* Thrown by the flame itself, away from it. */}
          <g ref={flameShadowRef} opacity="0" filter={`url(#${id}-soft)`} fill="#160602">
            <path d={STICK_PATH} />
            <path d={HEAD_PATH} />
          </g>

          {/* The stick. */}
          <g clipPath={`url(#${id}-unburnt)`}>
          <path d={STICK_PATH} fill={`url(#${id}-wood)`} filter={`url(#${id}-grain)`} />
          <g clipPath={`url(#${id}-stick)`}>
            {/* A few darker grain lines and a knot, each its own length. */}
            <path d={`M15 -1.2 C30 -1.05 46 -1.3 ${MATCH_LENGTH - 9} -1.1`} stroke="#9c6c38" strokeOpacity="0.3" strokeWidth="0.35" fill="none" />
            <path d="M27 1.25 C38 1.1 50 1.4 61 1.2" stroke="#7f5528" strokeOpacity="0.32" strokeWidth="0.4" fill="none" />
            <path d={`M44 0.6 C54 0.5 63 0.75 ${MATCH_LENGTH} 0.65`} stroke="#7f5528" strokeOpacity="0.22" strokeWidth="0.3" fill="none" />
            <path d="M33 -0.55 C37 -0.5 40 -0.7 43 -0.6" stroke="#8a5d2c" strokeOpacity="0.25" strokeWidth="0.22" fill="none" />
            <ellipse cx="51" cy="-1.5" rx="1.6" ry="0.5" fill="#7f5126" opacity="0.32" />
            <ellipse cx="51" cy="-1.5" rx="0.7" ry="0.2" fill="#5e3a19" opacity="0.4" />
            {/* The edges: a bright arris on top, a crisp line where the top face turns
                into the side, and a dark line under it all. */}
            <path d={`M3 -2.05H${MATCH_LENGTH + 1.2}`} stroke="#fff6e2" strokeOpacity="0.55" strokeWidth="0.3" fill="none" />
            <path d={`M3 0.45H${MATCH_LENGTH + 1.4}`} stroke="#7a5228" strokeOpacity="0.18" strokeWidth="0.5" fill="none" filter={`url(#${id}-blur)`} />
            <path d={`M3 2.1H${MATCH_LENGTH + 1.4}`} stroke="#5a3818" strokeOpacity="0.38" strokeWidth="0.4" fill="none" />
            {/* A nick in the edge and a lifted fibre, where the stick was split from the block. */}
            <path d="M38 -2.3 L39.1 -1.75 L40.6 -2.3Z" fill="#b8874f" opacity="0.7" />
            <path d="M58 2.3 C60 1.9 62.5 2.05 64 2.3" fill="#8c6131" opacity="0.6" />
            {/* The sawn end: end grain, rougher and darker, with its growth rings. */}
            <rect x={MATCH_LENGTH + 0.4} y="-2.3" width="1.6" height="4.6" fill="#7a5129" opacity="0.65" filter={`url(#${id}-grain)`} />
            <path
              d={`M${MATCH_LENGTH + 0.9} -2.1Q${MATCH_LENGTH + 1.7} 0 ${MATCH_LENGTH + 0.9} 2.1M${MATCH_LENGTH + 1.4} -1.9Q${MATCH_LENGTH + 2.1} 0 ${MATCH_LENGTH + 1.4} 1.9`}
              stroke="#4f3216"
              strokeOpacity="0.45"
              strokeWidth="0.18"
              fill="none"
            />
            {/* The head shades the wood just behind it. */}
            <ellipse cx="11.2" cy="0.7" rx="4.2" ry="3" fill="#2a1006" opacity="0.38" filter={`url(#${id}-near)`} />
            <rect ref={browningRef} x="0" y="-2.3" width="12" height="4.6" fill={`url(#${id}-browning)`} opacity="0" filter={`url(#${id}-grain)`} />
          </g>
          </g>
          {/* Charcoal. */}
          <path ref={charRef} d="" fill={`url(#${id}-char)`} filter={`url(#${id}-ash)`} />
          <path ref={ashRef} d="" fill={`url(#${id}-ashfade)`} filter={`url(#${id}-ash)`} />
          <path ref={coldCracksRef} d="" stroke="#030202" strokeWidth="0.3" strokeOpacity="0.85" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path ref={hotCracksRef} data-ember d="" stroke="#ff6d24" strokeWidth="0.4" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0" />
          {/* The burning edge: a wide soft glow, a hot line, a white-hot thread. */}
          <g ref={emberRef} data-ember opacity="0" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="" stroke="#ff5a14" strokeWidth="2.8" opacity="0.6" filter={`url(#${id}-glow)`} />
            <path d="" stroke="#ff9a36" strokeWidth="0.9" />
            <path d="" stroke="#fff0b8" strokeWidth="0.32" />
          </g>
          <rect ref={warmRef} x="1" y="-2.3" width="24" height="4.6" fill={`url(#${id}-warm)`} opacity="0" style={{ mixBlendMode: "screen" }} />

          {/* The head. */}
          <path d={COLLAR_PATH} fill="#7a1710" opacity="0.92" filter={`url(#${id}-near)`} />
          <path d={HEAD_PATH} fill={`url(#${id}-head)`} filter={`url(#${id}-paste)`} />
          <g clipPath={`url(#${id}-under)`}>
            {/* Turned away from the light, the underside deepens; below that, a rim of
                warm light bounced back off the box. */}
            <ellipse cx="1.2" cy="4.2" rx="8.5" ry="2.6" fill="#3a0704" opacity="0.5" filter={`url(#${id}-blur)`} />
            <path d={HEAD_PATH} fill={`url(#${id}-bounce)`} />
            {/* A soft, broad sheen: matte paste, not glossy plastic. */}
            <ellipse cx="-2.4" cy="-2.6" rx="3.4" ry="1.35" transform="rotate(-10 -2.4 -2.6)" fill="#ffd2c0" opacity="0.2" filter={`url(#${id}-near)`} />
          </g>
          {/* Catching: the paste glows white-hot to orange where the burn has reached. */}
          <g ref={incandescentRef} opacity="0" mask={`url(#${id}-glowmask)`}>
            <path d={HEAD_PATH} fill={`url(#${id}-hot)`} filter={`url(#${id}-paste)`} />
            <path d={COLLAR_PATH} fill="#c8481a" filter={`url(#${id}-blur)`} />
          </g>
          {/* Cooling: the glow sinks to a deep ember red. */}
          <g mask={`url(#${id}-embermask)`}>
            <path d={HEAD_PATH} fill={`url(#${id}-ember)`} filter={`url(#${id}-paste)`} />
            <path d={COLLAR_PATH} fill="#4e150a" filter={`url(#${id}-blur)`} />
            {/* Still alive underneath: hot specks all through it. */}
            <path d={HEAD_PATH} fill="#ff8a2c" filter={`url(#${id}-coals)`} opacity="0.9" />
          </g>
          {/* Scorched: dark brown, blistering. */}
          <g mask={`url(#${id}-scorchmask)`}>
            <path d={HEAD_PATH} fill={`url(#${id}-scorch)`} filter={`url(#${id}-paste)`} />
            <path d={COLLAR_PATH} fill="#3a1408" filter={`url(#${id}-blur)`} />
            {BLISTERS.map(([x, y, r, tilt], i) => (
              <g key={i} transform={`rotate(${tilt} ${x} ${y})`}>
                <ellipse cx={x + r * 0.25} cy={y + r * 0.3} rx={r * 1.05} ry={r * 0.8} fill="#0d0302" opacity="0.6" filter={`url(#${id}-blur)`} />
                <ellipse cx={x} cy={y} rx={r} ry={r * 0.75} fill="#4a1a0b" />
                <ellipse cx={x - r * 0.3} cy={y - r * 0.28} rx={r * 0.45} ry={r * 0.28} fill="#c98a62" opacity="0.38" filter={`url(#${id}-blur)`} />
              </g>
            ))}
          </g>
          {/* Burnt: black and flecked with ash, cracks glowing while it burns. */}
          <g ref={burntRef} opacity="0">
            <g mask={`url(#${id}-blackmask)`}>
              <path d={HEAD_PATH} fill={`url(#${id}-burnt)`} filter={`url(#${id}-ash)`} />
              <path d={COLLAR_PATH} fill="#120c0a" filter={`url(#${id}-blur)`} />
              <path ref={headEmbersRef} data-ember d={HEAD_PATH} fill="#ff7a26" filter={`url(#${id}-embers)`} opacity="0" />
            </g>
            <g clipPath={`url(#${id}-under)`}>
              <ellipse ref={rimRef} cx="0" cy="-3.6" rx="5" ry="1" fill="#ff9a48" opacity="0" filter={`url(#${id}-blur)`} />
            </g>
            <path
              ref={cracksRef}
              d="M-5.2 0.4Q-4.1 0.1-3.5 0.9T-1.9 1.3M0.4 -3.6Q1.1 -2.6 2.3 -2.5T3.4 -1.2M1.2 3.7Q1.6 2.9 2.9 2.7M-2.2 -2.9Q-1.6 -2.1-0.6 -2.3"
              stroke="#ff7a2e"
              strokeWidth="0.32"
              filter={`url(#${id}-blur)`}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              opacity="0"
            />
          </g>
        </svg>

        {/* The flame: behind the match, so the black head sits inside it. It is light,
            so it brightens what is under it rather than painting over it. */}
        <canvas
          ref={flameRef}
          aria-hidden
          className="pointer-events-none absolute z-[2]"
          style={{ left: -PAD, top: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)` }}
        />

        {/* Sparks, smoke and flashes, free to fly past the button's edge. */}
        <canvas
          ref={fxRef}
          aria-hidden
          className="pointer-events-none absolute z-[5]"
          style={{ left: -PAD, top: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)` }}
        />
      </button>
    );
  },
);
SafetyMatch.displayName = "SafetyMatch";

export default SafetyMatch;
