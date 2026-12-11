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
  /** Play its sounds: the scrape, the flare, the flame, the strip burning. On by default. */
  sound?: boolean;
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
/**
 * The box's covers carry a paper label, printed the way Indian matchbox labels were:
 * two inks, cream and a brown-black, letterpressed on stock the brown of the strip, and pasted onto the
 * card a little short of the folds. The same label both sides, set the same way: a lamp
 * either side of the name on the front, a lotus either side of the small print on the
 * back. The press leaves its mark: the ink stands up off the paper, and the trellis and
 * the panels are pressed into it.
 */
/** The strip's own colours: the label is printed in the phosphorus brown and the button's cream. */
const LABEL = { stock: "#5e3424", field: "#3f2117", cream: "#ecdcbf", ink: "#1f0e08", marigold: "#e3a23b" };
const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
/**
 * The ground behind the name: a block-printed trellis pressed into the paper, so each
 * line catches a little light along its lower lip and holds shadow along its upper,
 * a raised spot of ink at each crossing.
 */
const TRELLIS = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8"><g fill="none" stroke-width=".55"><path d="M0 4.5L4 .5 8 4.5 4 8.5z" stroke="rgb(255,215,190)" stroke-opacity=".14"/><path d="M0 4L4 0 8 4 4 8z" stroke="#2e160d" stroke-opacity=".75"/></g><g><circle cx="4" cy="4.35" r=".75" fill="#1f0e08" fill-opacity=".55"/><circle cx="4" cy="4" r=".7" fill="#7a4632"/><circle cx="3.8" cy="3.8" r=".28" fill="#a8705a"/></g></svg>`,
);
/** Fine fibre in the paper, under the grain: it gives the ink something to sit in. */
const FIBRE = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><filter id="f" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency="1.4 0.55" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.16  0 0 0 0 0.04  0 0 0 0 0.02  0 0 0 1.1 -0.45"/></filter><rect width="90" height="90" filter="url(#f)"/></svg>`,
);
/**
 * The lettering: one face, one size and one weight both sides, in sentence case, outlined
 * from Geist (SIL Open Font License 1.1) with its own kerning, so it's set the same
 * everywhere. Font units, 1000 to the em, baseline at 0.
 */
const LETTERING = {
  front: { width: 7210, d: "M336 16Q254 16 193 -15Q132 -46 96 -100Q61 -155 55 -227L145 -233Q156 -154 204 -111Q253 -68 338 -68Q412 -68 454 -96Q495 -125 495 -180Q495 -213 480 -238Q464 -264 420 -286Q377 -307 292 -328Q210 -349 162 -374Q113 -399 92 -435Q70 -471 70 -524Q70 -584 98 -630Q127 -675 180 -700Q233 -726 306 -726Q384 -726 440 -696Q496 -667 529 -616Q562 -565 570 -500L480 -494Q471 -559 428 -600Q384 -642 304 -642Q238 -642 199 -610Q160 -579 160 -528Q160 -495 176 -474Q191 -452 231 -436Q271 -419 346 -400Q435 -378 488 -348Q540 -317 562 -277Q585 -237 585 -186Q585 -124 553 -78Q521 -33 465 -8Q409 16 336 16ZM877 12Q795 12 746 -26Q698 -64 698 -132Q698 -200 738 -239Q778 -278 865 -294L1053 -329Q1053 -462 927 -462Q872 -462 840 -438Q808 -413 796 -367L707 -374Q722 -449 780 -496Q837 -542 927 -542Q1029 -542 1083 -484Q1137 -427 1137 -326L1137 -107Q1137 -74 1165 -74L1186 -74L1186 0Q1174 2 1154 2Q1108 2 1084 -16Q1061 -35 1055 -77L1054 -82Q1034 -41 985 -14Q936 12 877 12ZM885 -62Q965 -62 1009 -107Q1053 -152 1053 -218L1053 -256L881 -224Q827 -214 806 -194Q786 -173 786 -140Q786 -103 812 -82Q839 -62 885 -62ZM1327 0L1327 -456L1255 -456L1255 -530L1327 -530L1327 -578Q1327 -637 1361 -674Q1395 -710 1467 -710L1551 -710L1551 -636L1473 -636Q1442 -636 1426 -619Q1411 -602 1411 -572L1411 -530L1544 -530L1544 -456L1411 -456L1411 0L1327 0ZM1837 12Q1762 12 1708 -22Q1653 -56 1624 -118Q1594 -181 1594 -265Q1594 -349 1624 -411Q1653 -473 1706 -508Q1760 -542 1833 -542Q1902 -542 1955 -510Q2008 -477 2038 -415Q2067 -353 2067 -264L2067 -239L1682 -239Q1687 -154 1728 -111Q1768 -68 1837 -68Q1889 -68 1922 -92Q1956 -117 1969 -157L2059 -150Q2038 -79 1980 -34Q1921 12 1837 12ZM1682 -313L1975 -313Q1969 -390 1930 -426Q1892 -462 1833 -462Q1772 -462 1732 -424Q1693 -387 1682 -313ZM2359 0Q2287 0 2252 -33Q2218 -66 2218 -136L2218 -456L2140 -456L2140 -530L2218 -530L2218 -654L2302 -654L2302 -530L2443 -530L2443 -456L2302 -456L2302 -138Q2302 -102 2318 -88Q2334 -74 2367 -74L2443 -74L2443 0L2359 0ZM2574 150L2574 76L2635 76Q2663 76 2676 68Q2690 59 2697 40L2716 -10L2687 -10L2493 -530L2585 -530L2743 -88L2894 -530L2986 -530L2771 67Q2756 110 2726 130Q2696 150 2643 150L2574 150ZM3346 0L3346 -530L3423 -530L3425 -437Q3445 -486 3484 -514Q3523 -542 3574 -542Q3634 -542 3675 -513Q3716 -484 3733 -431Q3750 -484 3790 -513Q3830 -542 3888 -542Q3973 -542 4018 -490Q4063 -437 4063 -341L4063 0L3979 0L3979 -323Q3979 -468 3868 -468Q3813 -468 3780 -428Q3746 -388 3746 -317L3746 0L3662 0L3662 -317Q3662 -388 3637 -428Q3612 -468 3553 -468Q3498 -468 3464 -428Q3430 -388 3430 -317L3430 0L3346 0ZM4360 12Q4278 12 4230 -26Q4181 -64 4181 -132Q4181 -200 4221 -239Q4261 -278 4348 -294L4536 -329Q4536 -462 4410 -462Q4355 -462 4323 -438Q4291 -413 4279 -367L4190 -374Q4205 -449 4262 -496Q4320 -542 4410 -542Q4512 -542 4566 -484Q4620 -427 4620 -326L4620 -107Q4620 -74 4648 -74L4669 -74L4669 0Q4657 2 4637 2Q4591 2 4568 -16Q4544 -35 4538 -77L4537 -82Q4517 -41 4468 -14Q4419 12 4360 12ZM4368 -62Q4448 -62 4492 -107Q4536 -152 4536 -218L4536 -256L4364 -224Q4310 -214 4290 -194Q4269 -173 4269 -140Q4269 -103 4296 -82Q4322 -62 4368 -62ZM4916 0Q4844 0 4810 -33Q4775 -66 4775 -136L4775 -456L4697 -456L4697 -530L4775 -530L4775 -654L4859 -654L4859 -530L5000 -530L5000 -456L4859 -456L4859 -138Q4859 -102 4875 -88Q4891 -74 4924 -74L5000 -74L5000 0L4916 0ZM5309 12Q5235 12 5180 -22Q5126 -56 5096 -118Q5066 -181 5066 -265Q5066 -349 5096 -411Q5126 -473 5180 -508Q5235 -542 5309 -542Q5401 -542 5461 -494Q5521 -447 5534 -358L5446 -352Q5437 -405 5400 -434Q5363 -462 5309 -462Q5236 -462 5195 -410Q5154 -357 5154 -265Q5154 -173 5195 -120Q5236 -68 5309 -68Q5363 -68 5400 -98Q5437 -128 5446 -188L5534 -182Q5521 -94 5461 -41Q5401 12 5309 12ZM5642 0L5642 -710L5726 -710L5726 -447Q5747 -496 5789 -519Q5831 -542 5886 -542Q5972 -542 6018 -486Q6063 -430 6063 -341L6063 0L5979 0L5979 -317Q5979 -468 5868 -468Q5804 -468 5765 -429Q5726 -390 5726 -316L5726 0L5642 0ZM6422 12Q6347 12 6292 -22Q6238 -56 6208 -118Q6179 -181 6179 -265Q6179 -349 6208 -411Q6238 -473 6292 -508Q6345 -542 6418 -542Q6487 -542 6540 -510Q6593 -477 6622 -415Q6652 -353 6652 -264L6652 -239L6267 -239Q6272 -154 6312 -111Q6353 -68 6422 -68Q6474 -68 6508 -92Q6541 -117 6554 -157L6644 -150Q6623 -79 6564 -34Q6506 12 6422 12ZM6267 -313L6560 -313Q6554 -390 6516 -426Q6477 -462 6418 -462Q6357 -462 6318 -424Q6278 -387 6267 -313ZM6963 12Q6854 12 6797 -38Q6740 -89 6734 -167L6822 -173Q6830 -125 6862 -96Q6893 -68 6963 -68Q7017 -68 7046 -86Q7076 -103 7076 -142Q7076 -163 7066 -177Q7057 -191 7029 -202Q7001 -212 6947 -222Q6873 -236 6831 -257Q6789 -278 6772 -308Q6755 -338 6755 -380Q6755 -451 6808 -496Q6860 -542 6956 -542Q7026 -542 7070 -518Q7115 -493 7138 -454Q7161 -415 7166 -372L7078 -366Q7074 -404 7046 -433Q7019 -462 6954 -462Q6897 -462 6870 -440Q6843 -418 6843 -384Q6843 -345 6868 -326Q6893 -308 6963 -296Q7041 -283 7085 -263Q7129 -243 7146 -214Q7164 -184 7164 -142Q7164 -69 7108 -28Q7051 12 6963 12Z" },
  back: { width: 10537, d: "M336 16Q254 16 193 -15Q132 -46 96 -100Q61 -155 55 -227L145 -233Q156 -154 204 -111Q253 -68 338 -68Q412 -68 454 -96Q495 -125 495 -180Q495 -213 480 -238Q464 -264 420 -286Q377 -307 292 -328Q210 -349 162 -374Q113 -399 92 -435Q70 -471 70 -524Q70 -584 98 -630Q127 -675 180 -700Q233 -726 306 -726Q384 -726 440 -696Q496 -667 529 -616Q562 -565 570 -500L480 -494Q471 -559 428 -600Q384 -642 304 -642Q238 -642 199 -610Q160 -579 160 -528Q160 -495 176 -474Q191 -452 231 -436Q271 -419 346 -400Q435 -378 488 -348Q540 -317 562 -277Q585 -237 585 -186Q585 -124 553 -78Q521 -33 465 -8Q409 16 336 16ZM894 0Q822 0 788 -33Q753 -66 753 -136L753 -456L675 -456L675 -530L753 -530L753 -654L837 -654L837 -530L978 -530L978 -456L837 -456L837 -138Q837 -102 853 -88Q869 -74 902 -74L978 -74L978 0L894 0ZM1101 0L1101 -530L1175 -530L1178 -432Q1205 -530 1304 -530L1356 -530L1356 -450L1305 -450Q1185 -450 1185 -320L1185 0L1101 0ZM1454 0L1454 -530L1538 -530L1538 0L1454 0ZM1452 -613L1452 -711L1540 -711L1540 -613L1452 -613ZM1682 0L1682 -710L1766 -710L1766 -245L2024 -530L2136 -530L1927 -305L2145 0L2043 0L1870 -248L1766 -138L1766 0L1682 0ZM2433 12Q2358 12 2304 -22Q2249 -56 2220 -118Q2190 -181 2190 -265Q2190 -349 2220 -411Q2249 -473 2302 -508Q2356 -542 2429 -542Q2498 -542 2551 -510Q2604 -477 2634 -415Q2663 -353 2663 -264L2663 -239L2278 -239Q2283 -154 2324 -111Q2364 -68 2433 -68Q2485 -68 2518 -92Q2552 -117 2565 -157L2655 -150Q2634 -79 2576 -34Q2517 12 2433 12ZM2278 -313L2571 -313Q2565 -390 2526 -426Q2488 -462 2429 -462Q2368 -462 2328 -424Q2289 -387 2278 -313ZM2974 12Q2865 12 2808 -38Q2751 -89 2745 -167L2833 -173Q2841 -125 2872 -96Q2904 -68 2974 -68Q3028 -68 3058 -86Q3087 -103 3087 -142Q3087 -163 3078 -177Q3068 -191 3040 -202Q3012 -212 2958 -222Q2884 -236 2842 -257Q2800 -278 2783 -308Q2766 -338 2766 -380Q2766 -451 2818 -496Q2871 -542 2967 -542Q3037 -542 3082 -518Q3126 -493 3149 -454Q3172 -415 3177 -372L3089 -366Q3085 -404 3058 -433Q3030 -462 2965 -462Q2908 -462 2881 -440Q2854 -418 2854 -384Q2854 -345 2879 -326Q2904 -308 2974 -296Q3052 -283 3096 -263Q3140 -243 3158 -214Q3175 -184 3175 -142Q3175 -69 3118 -28Q3062 12 2974 12ZM3766 12Q3693 12 3638 -22Q3583 -56 3553 -118Q3523 -181 3523 -265Q3523 -350 3553 -412Q3583 -474 3638 -508Q3693 -542 3766 -542Q3839 -542 3894 -508Q3948 -474 3978 -412Q4008 -350 4008 -265Q4008 -181 3978 -118Q3948 -56 3894 -22Q3839 12 3766 12ZM3766 -68Q3839 -68 3880 -120Q3920 -173 3920 -265Q3920 -357 3880 -410Q3839 -462 3766 -462Q3693 -462 3652 -410Q3611 -357 3611 -265Q3611 -173 3652 -120Q3693 -68 3766 -68ZM4126 0L4126 -530L4203 -530L4205 -435Q4226 -490 4270 -516Q4313 -542 4368 -542Q4429 -542 4468 -515Q4508 -488 4528 -442Q4547 -397 4547 -341L4547 0L4463 0L4463 -317Q4463 -391 4436 -430Q4410 -468 4350 -468Q4289 -468 4250 -430Q4210 -391 4210 -317L4210 0L4126 0ZM4800 0Q4754 0 4725 -24Q4696 -48 4696 -100L4696 -710L4780 -710L4780 -107Q4780 -74 4813 -74L4859 -74L4859 0L4800 0ZM4966 150L4966 76L5027 76Q5055 76 5068 68Q5082 59 5089 40L5108 -10L5079 -10L4885 -530L4977 -530L5135 -88L5286 -530L5378 -530L5163 67Q5148 110 5118 130Q5088 150 5035 150L4966 150ZM5945 12Q5872 12 5817 -22Q5762 -56 5732 -118Q5702 -181 5702 -265Q5702 -350 5732 -412Q5762 -474 5817 -508Q5872 -542 5945 -542Q6018 -542 6072 -508Q6127 -474 6157 -412Q6187 -350 6187 -265Q6187 -181 6157 -118Q6127 -56 6072 -22Q6018 12 5945 12ZM5945 -68Q6018 -68 6058 -120Q6099 -173 6099 -265Q6099 -357 6058 -410Q6018 -462 5945 -462Q5872 -462 5831 -410Q5790 -357 5790 -265Q5790 -173 5831 -120Q5872 -68 5945 -68ZM6305 0L6305 -530L6382 -530L6384 -435Q6405 -490 6448 -516Q6492 -542 6547 -542Q6608 -542 6648 -515Q6687 -488 6706 -442Q6726 -397 6726 -341L6726 0L6642 0L6642 -317Q6642 -391 6616 -430Q6589 -468 6529 -468Q6468 -468 6428 -430Q6389 -391 6389 -317L6389 0L6305 0ZM7338 0Q7266 0 7232 -33Q7197 -66 7197 -136L7197 -456L7119 -456L7119 -530L7197 -530L7197 -654L7281 -654L7281 -530L7422 -530L7422 -456L7281 -456L7281 -138Q7281 -102 7297 -88Q7313 -74 7346 -74L7422 -74L7422 0L7338 0ZM7524 0L7524 -710L7608 -710L7608 -447Q7629 -496 7671 -519Q7713 -542 7768 -542Q7854 -542 7900 -486Q7945 -430 7945 -341L7945 0L7861 0L7861 -317Q7861 -468 7750 -468Q7686 -468 7647 -429Q7608 -390 7608 -316L7608 0L7524 0ZM8304 12Q8229 12 8174 -22Q8120 -56 8090 -118Q8061 -181 8061 -265Q8061 -349 8090 -411Q8120 -473 8174 -508Q8227 -542 8300 -542Q8369 -542 8422 -510Q8475 -477 8504 -415Q8534 -353 8534 -264L8534 -239L8149 -239Q8154 -154 8194 -111Q8235 -68 8304 -68Q8356 -68 8390 -92Q8423 -117 8436 -157L8526 -150Q8505 -79 8446 -34Q8388 12 8304 12ZM8149 -313L8442 -313Q8436 -390 8398 -426Q8359 -462 8300 -462Q8239 -462 8200 -424Q8160 -387 8149 -313ZM9159 12Q9104 12 9061 -12Q9018 -37 8995 -80L8992 0L8916 0L8916 -710L9000 -710L9000 -456Q9020 -489 9062 -516Q9104 -542 9159 -542Q9229 -542 9280 -508Q9331 -474 9359 -412Q9387 -350 9387 -265Q9387 -180 9359 -118Q9331 -56 9280 -22Q9229 12 9159 12ZM9154 -68Q9221 -68 9260 -121Q9299 -174 9299 -265Q9299 -357 9260 -410Q9221 -462 9156 -462Q9083 -462 9042 -410Q9000 -357 9000 -265Q9000 -174 9041 -121Q9082 -68 9154 -68ZM9712 12Q9639 12 9584 -22Q9529 -56 9499 -118Q9469 -181 9469 -265Q9469 -350 9499 -412Q9529 -474 9584 -508Q9639 -542 9712 -542Q9785 -542 9840 -508Q9894 -474 9924 -412Q9954 -350 9954 -265Q9954 -181 9924 -118Q9894 -56 9840 -22Q9785 12 9712 12ZM9712 -68Q9785 -68 9826 -120Q9866 -173 9866 -265Q9866 -357 9826 -410Q9785 -462 9712 -462Q9639 -462 9598 -410Q9557 -357 9557 -265Q9557 -173 9598 -120Q9639 -68 9712 -68ZM9999 0L10194 -272L10009 -530L10107 -530L10246 -330L10381 -530L10481 -530L10298 -270L10490 0L10392 0L10246 -214L10099 0L9999 0Z" },
} as const;
/** The label's one type size, px to the em. */
const LETTER_SIZE = 11;

/**
 * A line of the label's lettering, printed in cream and standing up off the paper: its
 * shadow falls below it, its top edge catches the light, and the ink is a touch lighter
 * at the top of each letter than the foot.
 */
function Lettering({ text }: { text: keyof typeof LETTERING }) {
  const { width, d } = LETTERING[text];
  const id = React.useId();
  const k = 1000 / LETTER_SIZE;
  return (
    <svg width={(width * LETTER_SIZE) / 1000} height={LETTER_SIZE} viewBox={`0 -800 ${width} 1000`} overflow="visible" className="shrink-0">
      <defs>
        <linearGradient id={`${id}-ink`} x1="0" y1="-730" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f8ecd2" />
          <stop offset="1" stopColor="#e0cba2" />
        </linearGradient>
      </defs>
      {/* Its shadow on the paper, soft, then the hard edge right under it. */}
      <path d={d} fill="rgb(30 4 2 / 0.45)" stroke="rgb(30 4 2 / 0.45)" strokeWidth={0.9 * k} strokeLinejoin="round" transform={`translate(${0.15 * k} ${0.85 * k})`} />
      <path d={d} fill={LABEL.ink} stroke={LABEL.ink} strokeWidth={0.42 * k} strokeLinejoin="round" transform={`translate(0 ${0.5 * k})`} />
      {/* The lit top edge. */}
      <path d={d} fill="#fff6e4" stroke="#fff6e4" strokeWidth={0.3 * k} strokeLinejoin="round" transform={`translate(0 ${-0.28 * k})`} opacity="0.55" />
      {/* The ink, spread a touch by the press. */}
      <path d={d} fill={`url(#${id}-ink)`} stroke={`url(#${id}-ink)`} strokeWidth={0.26 * k} strokeLinejoin="round" />
    </svg>
  );
}

/** A roundel for the label's ends: a domed brown-black disc, a cream ring, a ring of beads. */
function Roundel({ children, flip = false }: { children: React.ReactNode; flip?: boolean }) {
  const id = React.useId();
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      className={cn("shrink-0 overflow-visible drop-shadow-[0_0.7px_0.6px_rgb(20_3_1/0.75)]", flip && "-scale-x-100")}
    >
      <defs>
        <radialGradient id={`${id}-dome`} cx="0.42" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#4a2a1c" />
          <stop offset="0.6" stopColor={LABEL.ink} />
          <stop offset="1" stopColor="#150502" />
        </radialGradient>
      </defs>
      <circle cx="8" cy="8" r="7.7" fill={`url(#${id}-dome)`} />
      {Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2;
        return <circle key={i} cx={8 + Math.cos(a) * 7.15} cy={8 + Math.sin(a) * 7.15} r="0.3" fill={LABEL.cream} opacity={0.55 + 0.4 * Math.max(0, -Math.sin(a))} />;
      })}
      <circle cx="8" cy="8" r="6.55" fill="none" stroke={LABEL.cream} strokeWidth="0.45" />
      {/* Light across the top of the dome. */}
      <path d="M3.2 5.2A5.6 5.6 0 0 1 12.8 5.2" fill="none" stroke="#fff1d8" strokeOpacity="0.22" strokeWidth="0.5" strokeLinecap="round" />
      {children}
    </svg>
  );
}

/** A diya, the clay oil lamp: a shallow bowl, its rim rising to a pinched spout, the flame on the tip. */
function Diya() {
  return (
    <g transform="translate(-0.5 0.4)">
      <g transform="translate(12.2 7.15) scale(1.2) translate(-12.2 -6.6)">
        <path d="M12.3 2.2C13.5 3.5 13.8 4.8 13.1 6 12.7 6.6 11.8 6.7 11.4 6 10.9 5.1 11.4 3.8 12.3 2.2Z" fill={LABEL.marigold} />
        <path d="M12.2 4.2C12.6 4.8 12.7 5.3 12.5 5.7 12.3 6 11.9 6 11.8 5.7 11.6 5.2 11.8 4.8 12.2 4.2Z" fill={LABEL.cream} />
      </g>
      <g transform="translate(8 10) scale(0.86) translate(-8 -10)">
        <path d="M3 8.2C5.6 8.9 9.6 8.6 12.9 6.8 12.6 7.9 12 8.9 11.2 9.8 10 11 8.6 11.6 7 11.6 4.9 11.6 3.5 10.3 3 8.2Z" fill={LABEL.cream} />
        <path d="M4 8.75C6.2 9.2 9.2 8.95 11.8 7.7" fill="none" stroke={LABEL.ink} strokeWidth="0.42" strokeLinecap="round" />
        {[
          [5.2, 10.2],
          [7.1, 10.55],
          [9, 10.15],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="0.36" fill={LABEL.ink} />
        ))}
        <path d="M5.8 11.4H8.6L9.1 12.5H5.3Z" fill={LABEL.cream} />
      </g>
    </g>
  );
}

/** A lotus: five petals up off the water, the middle one in marigold. */
function Lotus() {
  const petal = "M8 3.6C9.4 5.3 9.5 8.4 8 10.6 6.5 8.4 6.6 5.3 8 3.6Z";
  return (
    <>
      {[-62, 62, -31, 31].map((a) => (
        <path
          key={a}
          d={petal}
          transform={`rotate(${a} 8 10.6) ${Math.abs(a) > 40 ? "translate(8 10.6) scale(0.78) translate(-8 -10.6)" : ""}`}
          fill={LABEL.cream}
          stroke={LABEL.ink}
          strokeWidth="0.4"
        />
      ))}
      <path d={petal} fill={LABEL.marigold} stroke={LABEL.ink} strokeWidth="0.4" />
      <path d="M8 5.4V9.4" stroke={LABEL.ink} strokeWidth="0.3" strokeLinecap="round" />
      <path d="M3.6 11.6Q8 13 12.4 11.6" fill="none" stroke={LABEL.cream} strokeWidth="0.5" strokeLinecap="round" />
    </>
  );
}

/** A rule that tapers in toward the name and ends in a lozenge, raised like the lettering. Points right; `flip` for the right side. */
function Taper({ flip = false }: { flip?: boolean }) {
  const shape = (
    <>
      <path d="M0.4 3L11.4 2.4V3.6Z" />
      <path d="M14 1.4L15.6 3 14 4.6 12.4 3Z" />
    </>
  );
  return (
    <svg width="17" height="6" viewBox="0 0 17 6" overflow="visible" className={cn("shrink-0", flip && "-scale-x-100")}>
      <g fill="rgb(30 4 2 / 0.45)" transform="translate(0.15 0.85)">{shape}</g>
      <g fill={LABEL.ink} transform="translate(0 0.5)">{shape}</g>
      <g fill="#fff6e4" opacity="0.55" transform="translate(0 -0.28)">{shape}</g>
      <g fill={LABEL.cream}>{shape}</g>
    </svg>
  );
}

/** A panel at the label's end, pressed into the paper, a roundel standing up in it. */
function EndPanel({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="flex w-[19px] shrink-0 items-center justify-center shadow-[inset_0_0.8px_1.2px_rgb(20_3_1/0.7),inset_0_-0.5px_0_rgb(255_190_160/0.16)]"
      style={{ background: `radial-gradient(90% 90% at 50% 40%, #4e2a1c, ${LABEL.field} 70%, #2c160e)` }}
    >
      {children}
    </span>
  );
}

/** A double cream rule, raised like the ink. */
function DoubleRule() {
  return (
    <span
      className="w-[2.6px] shrink-0 border-x-[0.55px] shadow-[0.4px_0.5px_0_rgb(20_3_1/0.5)]"
      style={{ borderColor: LABEL.cream }}
    />
  );
}

/** One side of the box's label. Both sides are laid out alike; only the mark and the words change. */
function Label({ text, mark }: { text: keyof typeof LETTERING; mark: React.ReactNode }) {
  return (
    <span
      className="absolute inset-[1.5px] flex overflow-hidden rounded-[1.5px] shadow-[0_0.8px_1px_rgb(0_0_0/0.75),0_0_0_0.4px_rgb(0_0_0/0.55)]"
      style={{ background: `linear-gradient(to bottom, #74432f, ${LABEL.stock} 42%, #3d2118)` }}
    >
      {/* Paper: fibre, and the grain over it. */}
      <span className="absolute inset-0 opacity-70 mix-blend-multiply" style={{ backgroundImage: FIBRE, backgroundSize: "90px 90px" }} />
      <span className="absolute inset-0 opacity-50 mix-blend-multiply" style={{ backgroundImage: PAPER, backgroundSize: "110px 110px" }} />
      {/* Two keylines round the label: cream, raised, and brown-black just inside it. */}
      <span className="absolute inset-[1.4px] rounded-[1px] border-[0.6px] shadow-[0_0.5px_0_rgb(20_3_1/0.45),inset_0_0.5px_0_rgb(20_3_1/0.45)]" style={{ borderColor: LABEL.cream }} />
      <span className="absolute inset-[2.5px] border-[0.4px] opacity-70" style={{ borderColor: LABEL.ink }} />
      <span className="absolute inset-[3px] flex items-stretch">
        <EndPanel>
          <Roundel>{mark}</Roundel>
        </EndPanel>
        <DoubleRule />
        <span
          className="flex flex-1 items-center justify-center gap-[6px] shadow-[inset_0_0.6px_1px_rgb(20_3_1/0.45)]"
          style={{
            backgroundImage: `radial-gradient(64% 130% at 50% 48%, rgb(100 56 39 / 0.96) 28%, rgb(94 52 36 / 0.55) 60%, transparent), ${TRELLIS}`,
            backgroundSize: "100% 100%, 8px 8px",
            backgroundPosition: "center",
          }}
        >
          <Taper />
          <Lettering text={text} />
          <Taper flip />
        </span>
        <DoubleRule />
        <EndPanel>
          <Roundel flip>{mark}</Roundel>
        </EndPanel>
      </span>
      {/* The light: brightest across the middle, falling off into the ends and the folds. */}
      <span className="absolute inset-0 [background:radial-gradient(75%_140%_at_50%_35%,rgb(255_220_190/0.12),transparent_55%),radial-gradient(120%_180%_at_50%_50%,transparent_55%,rgb(20_8_4/0.5))]" />
      {/* Rubbed pale at the corners where the fingers hold the box. */}
      <span className="absolute inset-0 mix-blend-screen [background:radial-gradient(10px_7px_at_0%_0%,rgb(242_225_189/0.14),transparent),radial-gradient(12px_8px_at_100%_100%,rgb(242_225_189/0.12),transparent)]" />
      {/* Its edge: lit along the top, turned under along the foot. */}
      <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0.6px_0_rgb(255_215_185/0.38),inset_0_-0.8px_0.6px_rgb(20_3_1/0.6),inset_0.6px_0_0.6px_rgb(20_3_1/0.3),inset_-0.6px_0_0.6px_rgb(20_3_1/0.3)]" />
    </span>
  );
}

/**
 * The room each small rule takes beside the print: the full rule beside the word, only its
 * chevron while lit, and none behind a hint. The rules give way rather than the box growing.
 */
const RULE_ROOM = { word: 24, press: 5, hint: 0 } as const;
/**
 * The rules fade and step aside on their own time, but give up their room in step with the
 * print's window, so the two always add up to no more than the box.
 */
const ruleMotion = (hint: boolean) => {
  const fade = hint ? "200ms cubic-bezier(0.4, 0, 1, 1) 0ms" : "300ms cubic-bezier(0, 0, 0.2, 1) 100ms";
  return `opacity ${fade}, translate ${fade}, width 300ms cubic-bezier(0.3, 0.7, 0.2, 1)`;
};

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
const RENEW_AT = HOLE_AT + HOLE_MS + 60;
/**
 * Then the box is turned over, as you would a real one, to the striker on its other
 * side. It's a solid box, lit from above: picked up and turned in the hand, it shows
 * its cover as it goes, and it's set back down on its other side and rocks still.
 *
 * It's one movement, a flick (`TURN_EASE`): the fingers take hold and the near edge
 * dips toward you as they gather, which runs straight on into the turn; it's lifted,
 * turned over fastest as it goes edge-on, and comes down onto the table still turning
 * a little, so it lands on its edge, rocks past flat and back, and is still. The rock
 * starts at the speed it landed with, so the two are one movement too.
 */
const TURN_MS = 640;
/**
 * The flick, as a cubic bezier from flat to over: the first point below zero is the
 * dip as the fingers gather; the last short of 1 is the speed it lands with.
 */
const TURN_EASE = [0.3, -0.16, 0.58, 0.88] as const;
/** How fast it rocks on landing: a rock in `TURN_ROCK_MS`. How far is down to how fast it landed. */
const TURN_ROCK_MS = 210;
/** How fast the rocking dies: at 0.35 one rock is nearly all of it; the box is card, it doesn't ring. */
const TURN_DAMP = 0.35;
/**
 * A hand doesn't turn a box about a perfect axis: one end leads a touch (`TURN_YAW`,
 * degrees) and it swings a little in the plane of the table (`TURN_ROLL`). Both come
 * and go with the turn, and are gone when it lands.
 */
const TURN_YAW = 2.4;
const TURN_ROLL = 0.6;
/** How far it's lifted toward you to turn it, in px. */
const TURN_LIFT = 16;
/** How thick the box is, in px: the height of the cover that goes by as it turns. */
const BOX_DEPTH = 26;
/** Distance to the eye for the turn, in px: lower is more dramatic. */
const TURN_PERSPECTIVE = 560;
/** From the start of the turn until it's still, and takes presses again. */
const RENEW_MS = TURN_MS + TURN_ROCK_MS * 1.2;
/** The light over the table: up and a little toward you, as a slope from the eye. */
const LIGHT_UP = (35 * Math.PI) / 180;
/** A face of the box, marked `data-face`: the frame loop turns them all together. */
const FLIP = "[backface-visibility:hidden]";
/** A cubic bezier ease, as CSS has it: how far along at `x` of the time. */
const bezier = (x1: number, y1: number, x2: number, y2: number) => {
  const at = (a: number, b: number, t: number) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t * t + t ** 3;
  const slope = (a: number, b: number, t: number) => 3 * a * (1 - t) ** 2 + 6 * (b - a) * (1 - t) * t + 3 * (1 - b) * t * t;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const dx = slope(x1, x2, t);
      if (Math.abs(dx) < 1e-6) break;
      t = clamp(t - (at(x1, x2, t) - x) / dx, 0, 1);
    }
    return at(y1, y2, t);
  };
};
const turnEase = bezier(...TURN_EASE);
/** How fast it's turning as it lands, in degrees a millisecond: the end slope of the flick. */
const LAND_SPEED = (180 * (1 - TURN_EASE[3])) / (1 - TURN_EASE[2]) / TURN_MS;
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


/**
 * Where the box is, `r` ms into the turn: how far over (`turn`, 0 to 180), and the tilt
 * the face layers show it at. Past edge-on it's the other side that's up, so they're
 * tipped back the other way (`over`). See TURN_MS.
 */
const turnPose = (r: number, over = 180 * turnEase(clamp(r / TURN_MS, 0, 1)) > 90) => {
  let turn: number;
  if (r < TURN_MS) {
    turn = 180 * turnEase(r / TURN_MS);
  } else {
    // Down on its edge: it rocks past flat and back, from the speed it landed with,
    // losing most of it each time.
    const t = r - TURN_MS;
    const w = (2 * Math.PI) / TURN_ROCK_MS;
    turn = 180 + (LAND_SPEED / w) * Math.exp(-TURN_DAMP * w * t) * Math.sin(w * t);
  }
  const swing = Math.sin(Math.PI * clamp(turn / 180, 0, 1));
  return {
    turn,
    over: r >= TURN_MS || over,
    tilt: (r >= TURN_MS || over ? turn - 180 : turn),
    // Pressed a touch into the table as the fingers gather, then lifted, highest as it
    // goes edge-on, and set down with the turn.
    lift: turn < 0 ? turn * 0.3 : TURN_LIFT * swing ** 0.85,
    yaw: TURN_YAW * swing,
    roll: TURN_ROLL * swing,
  };
};
/** When in the turn it goes edge-on, and the other side comes up. */
const TURN_EDGE_ON = (() => {
  let lo = 0;
  let hi = TURN_MS;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (180 * turnEase(mid / TURN_MS) > 90) hi = mid;
    else lo = mid;
  }
  return hi;
})();
/**
 * The whole turn worked out up front, as keyframes, so it runs as animations the browser
 * plays off the main thread: a phone busy drawing the flame and the smoke can't make the
 * box stutter. Sampled finely, with the change of side as a step at the moment it's
 * edge-on.
 */
const turnKeyframes = (h: number) => {
  const step = 1000 / 120;
  const samples: { r: number; over?: boolean }[] = [];
  for (let r = 0; r < RENEW_MS; r += step) {
    if (r < TURN_EDGE_ON && r + step > TURN_EDGE_ON) {
      samples.push({ r }, { r: TURN_EDGE_ON, over: false }, { r: TURN_EDGE_ON, over: true });
    } else samples.push({ r });
  }
  samples.push({ r: RENEW_MS });
  const depth = BOX_DEPTH / 2;
  const rest = Math.cos(LIGHT_UP);
  const k = {
    face: [] as Keyframe[],
    edges: [[], []] as Keyframe[][],
    edgeShade: [[], []] as Keyframe[][],
    shade: [] as Keyframe[],
    sheen: [] as Keyframe[],
    shadow: [] as Keyframe[],
  };
  for (const { r, over } of samples) {
    const offset = r / RENEW_MS;
    const { tilt, lift, yaw, roll } = turnPose(r, over);
    const rad = (tilt * Math.PI) / 180;
    // The box's middle is half its depth below the face, lifted toward you.
    const centre = `perspective(${TURN_PERSPECTIVE}px) translateZ(${(lift - depth).toFixed(2)}px) rotateZ(${roll.toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg) rotateX(${tilt.toFixed(3)}deg)`;
    k.face.push({ offset, transform: `${centre} translateZ(${depth}px)` });
    // Its edges, top and bottom: whichever turns toward you shows.
    k.edges[0].push({ offset, transform: `${centre} translateY(${(-h / 2).toFixed(1)}px) rotateX(90deg)` });
    k.edges[1].push({ offset, transform: `${centre} translateY(${(h / 2).toFixed(1)}px) rotateX(-90deg)` });
    // Lit from above: a face takes the light as it tips back toward it, then goes dark
    // as it turns away; an edge is lit as it faces up.
    const face = Math.cos(rad - LIGHT_UP) / rest;
    k.shade.push({ offset, opacity: clamp(0.75 * (1 - face), 0, 0.85).toFixed(3) });
    k.sheen.push({ offset, opacity: clamp((face - 1) * 3.2, 0, 0.5).toFixed(3) });
    const lit = [Math.sin(LIGHT_UP - rad), Math.sin(rad - LIGHT_UP)];
    lit.forEach((l, i) => k.edgeShade[i].push({ offset, opacity: clamp(0.42 - 0.6 * l, 0, 0.6).toFixed(3) }));
    // Its shadow stays on the table, and spreads and fades as the box comes up off it;
    // it's as deep as the box is, seen from above.
    const up = Math.max(0, lift) / TURN_LIFT;
    const deep = Math.abs(Math.cos(rad)) + (BOX_DEPTH / h) * Math.abs(Math.sin(rad));
    k.shadow.push({
      offset,
      transform: `translateY(${(up * 5).toFixed(2)}px) rotate(${roll.toFixed(3)}deg) scale(${(1 + up * 0.03).toFixed(4)}, ${deep.toFixed(4)})`,
      opacity: (1 - up * 0.55).toFixed(3),
    });
  }
  return k;
};

/**
 * Sets an attribute only if it's changed. The frame loop sets the same values over and over,
 * and writing one to an SVG filter, even unchanged, has the browser repaint everything it
 * filters.
 */
const attr = (el: Element | null | undefined, name: string, value: string) => {
  if (el && el.getAttribute(name) !== value) el.setAttribute(name, value);
};

/** The layers that make the box, that turn over with it (see FLIP). */
const flipLayers = (button: HTMLElement) => Array.from(button.querySelectorAll<HTMLElement>("[data-face]"));

/**
 * Whether the button sits on a dark page, by whatever the app's `dark:` variant is: it
 * sets `--match-dark` on the button, so the smoke and sparks drawn in script match the box.
 */
const readDark = (button: HTMLElement) => getComputedStyle(button).getPropertyValue("--match-dark").trim() === "1";

/** The canvases are drawn at the screen's pixel density, up to 2x. */
const canvasDpr = () => Math.min(2, window.devicePixelRatio || 1);

/** A used box: a few old scuffs from earlier strikes, worn into the grit. */
function wear(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = "round";
  // Hairline scratches: the canvas is drawn at device pixels, so widths scale by dpr.
  const dpr = canvasDpr();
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

/*
 * Sound. All of it is made as it plays, from noise on the Web Audio API, so there are no
 * files to fetch. It's modelled on recordings of real matches (CC0, from Freesound): what
 * makes them sound real is texture, not tone. A strike is a scrape of tiny broadband
 * grains as the head sticks and slips on the grit, then a sharp catch with a few smaller
 * pops after it, then the sulphur flaring in a flat, sputtering hiss that swells and
 * sinks inside a second, leaving a flame that's barely there: a low flutter, a breath of
 * air, a dark pop now and then. Fire pops in little runs, not one at a time. Nothing
 * plays the same way twice.
 */
/** White noise for grit and air; pink, with as much in each octave, for fire. */
type Sound = { ctx: AudioContext; out: GainNode; noise: AudioBuffer; pink: AudioBuffer };
/** One for the page, shared by every button on it. */
let shared: Sound | null = null;

/**
 * Wake the sound. Only ever called from a gesture, which is when a browser lets it
 * start; everything else plays only once it's awake.
 */
const wakeSound = (): Sound | null => {
  if (typeof window === "undefined") return null;
  if (!shared) {
    const Context = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    const ctx = new Context();
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const pink = ctx.createBuffer(1, noise.length, ctx.sampleRate);
    const pinkData = pink.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let most = 0;
    for (let i = 0; i < data.length; i++) {
      b0 = 0.99765 * b0 + data[i] * 0.099046;
      b1 = 0.963 * b1 + data[i] * 0.2965164;
      b2 = 0.57 * b2 + data[i] * 1.0526913;
      pinkData[i] = b0 + b1 + b2 + data[i] * 0.1848;
      most = Math.max(most, Math.abs(pinkData[i]));
    }
    for (let i = 0; i < pinkData.length; i++) pinkData[i] /= most;
    // Rounded off on the way out, so a pile-up of sounds never clips.
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -12;
    limit.knee.value = 10;
    limit.ratio.value = 6;
    limit.attack.value = 0.002;
    limit.release.value = 0.2;
    const out = ctx.createGain();
    out.gain.value = 0.6;
    out.connect(limit).connect(ctx.destination);
    shared = { ctx, out, noise, pink };
  }
  if (shared.ctx.state === "suspended") shared.ctx.resume().catch(() => {});
  return shared;
};

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
/** Spread evenly in ratio, the way we hear pitch and loudness. */
const ratio = (lo: number, hi: number) => lo * (hi / lo) ** Math.random();

type Filter = { type: BiquadFilterType; freq: number; to?: number; q?: number; pink?: boolean };

/** A noise source through a chain of filters, sweeping any that have somewhere `to` go: pink if the first says so. */
const noiseThrough = (a: Sound, at: number, dur: number, filters: Filter[]) => {
  const src = a.ctx.createBufferSource();
  src.buffer = filters[0]?.pink ? a.pink : a.noise;
  src.loop = true;
  let node: AudioNode = src;
  for (const f of filters) {
    const filter = a.ctx.createBiquadFilter();
    filter.type = f.type;
    filter.Q.value = f.q ?? 0.7;
    filter.frequency.setValueAtTime(f.freq, at);
    if (f.to) filter.frequency.exponentialRampToValueAtTime(f.to, at + dur);
    node = node.connect(filter);
  }
  src.start(at, Math.random() * 1.9);
  src.stop(at + dur + 0.05);
  return node;
};

/** A grain: a few ms of noise, struck and dying away. The stuff scrapes and pops are made of. */
const grain = (a: Sound, at: number, dur: number, peak: number, filters: Filter[]) => {
  const gain = a.ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(peak, at + 0.0004);
  gain.gain.setTargetAtTime(0, at + 0.0004, dur / 4);
  noiseThrough(a, at, dur, filters).connect(gain).connect(a.out);
};

/** Noise shaped by a run of [time, level] points: flares, whooshes, a breath. */
const swell = (a: Sound, at: number, points: [number, number][], filters: Filter[]) => {
  const dur = points[points.length - 1][0];
  const gain = a.ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  for (const [t, level] of points) gain.gain.linearRampToValueAtTime(level, at + t);
  noiseThrough(a, at, dur, filters).connect(gain).connect(a.out);
};

/**
 * Fire pops in little runs: a crack and a couple of smaller ones milliseconds after it,
 * each a short ring of noise, mostly low-mid. `dark` lowers them.
 */
const pops = (a: Sound, at: number, peak: number, dark = 1) => {
  const centre = ratio(400, 4500) / dark;
  let t = at;
  let level = peak;
  for (let i = 0, n = 1 + Math.floor(Math.random() ** 2 * 4); i < n; i++) {
    const freq = centre * rand(0.8, 1.25);
    const q = rand(1.2, 3);
    // A narrow band of noise carries little of it: made up, so a pop is as loud as it's meant to be.
    const fill = Math.sqrt((q * 11025) / freq);
    grain(a, t, ratio(0.0015, 0.006), level * fill, [{ type: "bandpass", freq, q }]);
    t += rand(0.002, 0.007);
    level *= rand(0.3, 0.7);
  }
};

/** Card meeting something: a clatter of tiny impacts, as the corners land one by one. */
const clatter = (a: Sound, at: number, peak: number) => {
  let t = at;
  let level = peak;
  for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n; i++) {
    grain(a, t, ratio(0.003, 0.007), level, [{ type: "bandpass", freq: ratio(1600, 3800), q: rand(0.7, 1.2) }]);
    t += rand(0.0015, 0.005);
    level *= rand(0.35, 0.8);
  }
  // And the dull thud of the box itself.
  grain(a, at, 0.02, peak * 0.45, [{ type: "lowpass", freq: rand(350, 550) }]);
};

/**
 * The head drawn across the grit: it sticks and slips, a grain at each tooth of the
 * grit, so the scrape comes as a rasp of tiny bursts, more of them and harder the faster
 * it goes. `dist` is how far it went since the last, in px.
 */
const scrapeSound = (a: Sound, at: number, speed: number, dist: number) => {
  const k = clamp(speed / 1.2, 0, 1) ** 0.7;
  for (let i = 0, n = clamp(Math.round(dist / 2.5), 1, 9); i < n; i++) {
    grain(a, at + Math.random() * 0.016, ratio(0.002, 0.009), ratio(0.25, 1) * (0.03 + 0.17 * k), [
      { type: "highpass", freq: ratio(700, 2000) },
    ]);
  }
};

/**
 * It catches: a sharp pop and the smaller ones after, then the sulphur goes up in a flat
 * hiss that comes in at once, swells, sputters, and sinks into the flame within a second.
 */
const igniteSound = (a: Sound, at: number) => {
  grain(a, at, 0.005, 0.9, [{ type: "highpass", freq: 600 }]);
  for (let i = 0, n = 2 + Math.floor(Math.random() * 2); i < n; i++) {
    grain(a, at + rand(0.004, 0.026), ratio(0.002, 0.005), 0.9 * ratio(0.15, 0.6), [{ type: "highpass", freq: ratio(800, 2500) }]);
  }
  const hold = rand(0.5, 1.05);
  const flare: [number, number][] = [[0.015, 0.09]];
  for (let t = 0.12; t < hold; t += rand(0.05, 0.16)) flare.push([t, 0.12 * Math.min(1, 0.6 + t * 1.5) * ratio(0.65, 1.35)]);
  flare.push([hold + 0.3, 0.02], [hold + 0.6, 0]);
  swell(a, at, flare, [
    { type: "highpass", freq: 300, pink: true },
    { type: "lowpass", freq: 9000 },
  ]);
  // And the head spitting as it goes.
  for (let i = 0; i < 3; i++) pops(a, at + rand(0.08, hold), ratio(0.08, 0.25));
};

/** The flame torn off by the air: a breath of a whoosh, a small snap as it lets go, and gone. */
const gutterSound = (a: Sound, at: number, level = 1) => {
  const snap = rand(0.035, 0.06);
  swell(
    a,
    at,
    [
      [0.004, 0.08 * level],
      [snap, 0.06 * level],
      [snap + 0.02, 0.03 * level],
      [snap + 0.18, 0],
    ],
    [{ type: "bandpass", freq: ratio(1400, 2200), q: 0.6 }],
  );
  grain(a, at + snap, 0.006, 0.12 * level, [{ type: "bandpass", freq: ratio(900, 1600), q: 1 }]);
};

/**
 * The strip catches: a whoomp, the fire opening up through it as a low hiss that brightens
 * for a moment and settles, with a run of pops off the top.
 */
const whoompSound = (a: Sound, at: number) => {
  swell(
    a,
    at,
    [
      [0.06, 0.32],
      [0.25, 0.16],
      [0.6, 0.06],
      [1, 0],
    ],
    [{ type: "lowpass", freq: 250, to: 900, q: 0.9, pink: true }],
  );
  swell(
    a,
    at,
    [
      [0.03, 0.05],
      [0.3, 0.04],
      [0.8, 0],
    ],
    [{ type: "highpass", freq: 1200 }],
  );
  for (let i = 0; i < 3; i++) pops(a, at + rand(0.02, 0.3), ratio(0.12, 0.35));
};

/** A held sound: noise under a filter, fluttering if it's fire, its level set as it goes. */
type Bed = { level: GainNode; filter: BiquadFilterNode; sources: AudioBufferSourceNode[] };

const holdBed = (a: Sound, filters: Filter[], flutter = 0): Bed => {
  const src = a.ctx.createBufferSource();
  src.buffer = filters[0]?.pink ? a.pink : a.noise;
  src.loop = true;
  const sources = [src];
  let node: AudioNode = src;
  const chain = filters.map((f) => {
    const filter = a.ctx.createBiquadFilter();
    filter.type = f.type;
    filter.frequency.value = f.freq;
    filter.Q.value = f.q ?? 0.7;
    node = node.connect(filter);
    return filter;
  });
  if (flutter) {
    // Fire doesn't hold still: the same noise, played a thousand times slower, wavers
    // its level a few times a second.
    const waver = a.ctx.createGain();
    const slow = a.ctx.createBufferSource();
    slow.buffer = a.noise;
    slow.loop = true;
    slow.playbackRate.value = 0.0005;
    const depth = a.ctx.createGain();
    depth.gain.value = flutter;
    slow.connect(depth).connect(waver.gain);
    slow.start(0, Math.random() * 1.9);
    sources.push(slow);
    node = node.connect(waver);
  }
  const level = a.ctx.createGain();
  level.gain.value = 0;
  node.connect(level).connect(a.out);
  src.start(0, Math.random() * 1.9);
  return { level, filter: chain[0], sources };
};

/** Glide a held sound to `level` (and its first filter to `freq`), over about `ease` s. */
const setBed = (bed: Bed, at: number, level: number, ease = 0.03, freq?: number) => {
  bed.level.gain.cancelScheduledValues(at);
  bed.level.gain.setTargetAtTime(level, at, ease);
  if (freq !== undefined) {
    bed.filter.frequency.cancelScheduledValues(at);
    bed.filter.frequency.setTargetAtTime(freq, at, ease);
  }
};

/** Let a held sound die away, and stop it once it's gone. */
const endBed = (bed: Bed, at: number, ease = 0.06) => {
  bed.level.gain.cancelScheduledValues(at);
  bed.level.gain.setTargetAtTime(0, at, ease);
  for (const src of bed.sources) src.stop(at + ease * 8);
};

export const SafetyMatch = React.forwardRef<HTMLButtonElement, SafetyMatchProps>(
  (
    {
      children = "Light",
      burnTime = 8000,
      onStrike,
      onBurnOut,
      sound = true,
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
    const sizerRef = React.useRef<HTMLSpanElement | null>(null);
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
    const shadeRef = React.useRef<HTMLSpanElement | null>(null);
    const sheenRef = React.useRef<HTMLSpanElement | null>(null);
    const tableShadowRef = React.useRef<HTMLSpanElement | null>(null);
    const edgeRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
    const scuffRef = React.useRef<SVGGElement | null>(null);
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
      /** On a dark page: smoke is pale against it, sparks white-hot. Read off `--match-dark`. */
      dark: false,
      /** The button's size, kept as it resizes: read every frame, it would force a layout. */
      size: { w: 0, h: 0 },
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
      /** Which side of the box is up: it's turned over for a fresh strip. */
      side: 0,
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
      stripBurn: null as null | { x: number; y: number; t0: number; reach: number; w: number; h: number; turned?: boolean; shook?: number; landed?: boolean; lifted?: boolean; flurry?: number; flurryTo?: number; anims?: Animation[] },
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
        const dpr = canvasDpr();
        sim.current.size = { w: button.offsetWidth, h: button.offsetHeight };
        sim.current.dark = readDark(button);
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

    /** The held sounds: the flame's body and the air over it, and the strip on fire. */
    const bedsRef = React.useRef<{ flame?: Bed; air?: Bed; strip?: Bed }>({});
    React.useEffect(() => {
      const beds = bedsRef.current;
      return () => {
        for (const bed of [beds.flame, beds.air, beds.strip]) bed?.sources.forEach((src) => src.stop());
      };
    }, []);
    /** The sound, if it's on and awake. Nothing here wakes it but a gesture. */
    const ear = () => (sound && shared?.ctx.state === "running" ? shared : null);
    /** Stop a held sound: let it die away if the sound's on, or cut it if not. */
    const quiet = (name: "flame" | "air" | "strip", ease = 0.06) => {
      const bed = bedsRef.current[name];
      if (!bed) return;
      bedsRef.current[name] = undefined;
      const a = ear();
      if (a) endBed(bed, a.ctx.currentTime, ease);
      else bed.sources.forEach((src) => src.stop());
    };
    /** The flame goes out: its sound dies away over about `ease` s. */
    const flameOut = (ease: number) => {
      quiet("flame", ease);
      quiet("air", ease);
    };

    /** The head dragging across the grit and leaving pale scratches behind it. */
    const scratch = (x0: number, y0: number, x1: number, y1: number, speed: number) => {
      const a = ear();
      if (a) scrapeSound(a, a.ctx.currentTime, speed, Math.hypot(x1 - x0, y1 - y0));
      const canvas = streakRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const dpr = canvasDpr();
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
          // Pale against a dark page; against a light one, smoke shows grey.
          alpha: (0.16 + Math.random() * 0.1) * size * (s.dark ? 1 : 0.8),
          tint: s.dark ? tint : tint.split(",").map((c) => Math.round(Number(c) * 0.55)).join(", "),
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
        ghost.querySelectorAll("[id]").forEach((node) => attr(node, "id", node.id + suffix));
        ghost.querySelectorAll("*").forEach((node) => {
          for (const name of ["fill", "stroke", "filter", "clip-path", "mask"]) {
            const value = node.getAttribute(name);
            if (value?.includes("url(#")) attr(node, name, value.replace(/url\(#([^)]+)\)/, `url(#$1${suffix})`));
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
      const a = ear();
      if (a) gutterSound(a, a.ctx.currentTime);
      flameOut(0.03);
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
      const a = ear();
      if (a) {
        igniteSound(a, a.ctx.currentTime);
        // The flame that's left: a low flutter, and the air drawn up past it.
        const beds = bedsRef.current;
        beds.flame ??= holdBed(a, [{ type: "lowpass", freq: 380, pink: true }, { type: "lowpass", freq: 700 }], 0.6);
        beds.air ??= holdBed(a, [{ type: "highpass", freq: 2200 }], 0.4);
      }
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
      buttonRef.current?.style.setProperty("--burn", "0");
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
      const a = ear();
      // Down to the fingers: it gutters, a last pop or two, and it's out.
      if (a) {
        gutterSound(a, a.ctx.currentTime, 0.4);
        pops(a, a.ctx.currentTime + rand(0.02, 0.15), 0.12, 1.3);
      }
      flameOut(0.15);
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
      const a = ear();
      // The wrist flicks, and the air takes the flame.
      if (a && !reduceMotion) {
        swell(
          a,
          a.ctx.currentTime,
          [
            [0.12, 0.035],
            [0.28, 0],
          ],
          [{ type: "bandpass", freq: 700, to: 1500, q: 0.5 }],
        );
      }
      later(() => {
        const a = ear();
        if (a && sim.current.lit) gutterSound(a, a.ctx.currentTime, 0.6);
        flameOut(0.03);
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
      const a = ear();
      if (a) {
        // Pressed down on the box, and the flame sizzles on the paper as it browns.
        const at = a.ctx.currentTime;
        clatter(a, at, 0.1);
        swell(
          a,
          at + 0.02,
          [
            [CATCH_MS / 1000, 0.03],
            [CATCH_MS / 1000 + 0.05, 0],
          ],
          [{ type: "highpass", freq: 2500 }],
        );
        for (let i = 0; i < 3; i++) pops(a, at + rand(0.05, CATCH_MS / 1000), ratio(0.03, 0.09), 0.6);
      }
      // The flame touches the strip and it gives under the press. The heat browns a spot
      // and draws pale fumes off it, then it catches with a soft whoomp, and fire runs out
      // through the strip, the print and all. The char behind burns through in patches,
      // ringed with embers, flakes of ash lifting off, until there's nothing left; then
      // the box is turned over to the fresh strip on its other side. Most of it runs in
      // the frame loop, off `stripBurn`.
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
      attr(gradient, "cx", cx.toFixed(1));
      attr(gradient, "cy", cy.toFixed(1));
      attr(gradient, "r", reach.toFixed(1));
      for (const transfer of burnFrontRefs.current) {
        for (const fn of Array.from(transfer?.children ?? []).slice(0, 3)) attr(fn, "intercept", "-200");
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
        const a = ear();
        if (a) {
          // Whoomp: the strip takes, and starts to crackle.
          whoompSound(a, a.ctx.currentTime);
          bedsRef.current.strip ??= holdBed(a, [{ type: "lowpass", freq: 900, pink: true }], 0.7);
        }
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
      // The next match waits for the fresh side: it slides into the fingers as the box
      // lands, and is in hand as it takes presses again.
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

    // One size through everything: the box is as wide as its longest line needs, whichever
    // it's showing, so it never grows or shrinks as the print changes. Measured again once the
    // fonts have loaded.
    React.useLayoutEffect(() => {
      const button = buttonRef.current;
      const label = labelRef.current;
      const word = wordRef.current;
      const press = pressRef.current;
      const sizer = sizerRef.current;
      if (!button || !label || !word || !press || !sizer) return;
      const fit = () => {
        const style = getComputedStyle(button);
        const gap = parseFloat(getComputedStyle(label).columnGap) || 0;
        const pad = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
        const hints = Math.max(0, ...Array.from(sizer.children, (line) => (line as HTMLElement).offsetWidth));
        const need = Math.ceil(
          pad +
            2 * gap +
            Math.max(word.offsetWidth + 2 * RULE_ROOM.word, press.offsetWidth + 2 * RULE_ROOM.press, hints + 2 * RULE_ROOM.hint),
        );
        // Only ever widen past the box's own minimum, never narrow it.
        button.style.minWidth = "";
        if (need > parseFloat(getComputedStyle(button).minWidth)) button.style.minWidth = `${need}px`;
      };
      fit();
      let live = true;
      document.fonts?.ready.then(() => live && fit());
      return () => {
        live = false;
      };
    }, [children]);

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
        // Turned back to the word out of sight, under a burnt strip: no one sees it, so it
        // simply is the word again, all at once, with nothing easing to overrun the box.
        if (showing === "word" && renewing) {
          frame.style.transition = "none";
          frame.style.width = "";
          void frame.offsetWidth;
          frame.style.transition = "";
          return;
        }
        // From wherever it is now: a window at its natural width would jump, not ease.
        if (!frame.style.width) {
          frame.style.width = `${frame.offsetWidth}px`;
          void frame.offsetWidth;
        }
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
    }, [showing, hintShow, reduceMotion, renewing]);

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
      const a = ear();
      // Pressed with nothing lit: a dull tap on the card.
      if (a) clatter(a, a.ctx.currentTime, 0.05);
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
        attr(unburnt, "d", showing ? `M${points} L${MATCH_LENGTH + 4} 3.2 L${MATCH_LENGTH + 4} -3.2Z` : `M-10 -4H${MATCH_LENGTH + 4}V4H-10Z`);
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
      attr(charRef.current, "d", outline);
      attr(ashRef.current, "d", outline);
      attr(ashFadeRef.current, "x2", Math.max(4, front - 7).toFixed(2));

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
      attr(hotCracksRef.current, "d", hot);
      attr(coldCracksRef.current, "d", cold);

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
      attr(emberRef.current, "opacity", showing ? (s.emberHeat * flicker).toFixed(3) : "0");
      emberRef.current?.querySelectorAll("path").forEach((n) => attr(n, "d", rim));
      attr(hotCracksRef.current, "opacity", (s.emberHeat * (0.55 + 0.45 * flicker)).toFixed(3));
      // The wood ahead of the edge browns and blisters before it catches.
      attr(browningRef.current, "x", (front - 1.5).toFixed(2));
      attr(browningRef.current, "opacity", showing ? smooth(NECK * 0.3, NECK + 3, charLength).toFixed(3) : "0");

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
      const audio = ear();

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
        // How far it has burnt, 0 to 1, on the button as `--burn`, for anything that shows it.
        buttonRef.current?.style.setProperty("--burn", s.burn.toFixed(4));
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
          attr(node, "transform", `translate(${lx.toFixed(2)} ${ly.toFixed(2)})`);
          attr(node, "opacity", opacity.toFixed(3));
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
        for (const fn of Array.from(transfer.children).slice(0, 3)) attr(fn, "intercept", intercept);
      });
      s.headChar = reach[3];
      // The glowing paste flickers, and dims as the char closes over it.
      attr(incandescentRef.current, 
        "opacity",
        (burning ? (s.lit ? 0.88 + 0.12 * Math.sin(now / 41) * Math.sin(now / 67 + 1) : 0.75) : 0).toFixed(3),
      );
      // Embers in the char: glowing spots that breathe, then go out one by one.
      attr(headEmbersRef.current, 
        "opacity",
        (burning
          ? reach[3] *
              (s.lit ? 1 - ramp(s.burn, HEAD_SHARE + 0.05, HEAD_SHARE + 0.4) : 1 - ramp(ha, 2600, 4200)) *
              (0.65 + 0.35 * Math.sin(now / 95) * Math.sin(now / 57 + 2))
          : 0
        ).toFixed(3),
      );
      attr(burntRef.current, "opacity", burning ? "1" : "0");
      attr(cracksRef.current, 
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
      // The flame flutters, barely there; swung through the air it tears and roars, and
      // the wood pops now and then.
      const flameBed = bedsRef.current.flame;
      const airBed = bedsRef.current.air;
      if (flameBed && audio) {
        if (s.lit) {
          const t = audio.ctx.currentTime;
          const gust = Math.min(1, wind / GALE);
          setBed(flameBed, t, fs * (0.035 + 0.2 * gust), 0.05, 380 + 1200 * gust);
          if (airBed) setBed(airBed, t, fs * (0.002 + 0.04 * gust), 0.05);
          if (Math.random() < dt * 3) pops(audio, t, ratio(0.03, 0.12), 1.3);
        } else flameOut(0.08);
      }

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
        const dpr = flameCanvas.width / (s.size.w + PAD * 2);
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
        attr(flameShadow, 
          "transform",
          `translate(${(ox * Math.cos(a) + oy * Math.sin(a)).toFixed(2)} ${(-ox * Math.sin(a) + oy * Math.cos(a)).toFixed(2)})`,
        );
        attr(flameShadow, "opacity", clamp(fs * breath * 0.5, 0, 0.6).toFixed(3));
      }

      // Firelight catches the top of the burnt head, on the side facing the flame.
      const rim = rimRef.current;
      if (rim) {
        const a = (s.angle * Math.PI) / 180;
        attr(rim, "cx", (-Math.sin(a) * 4.6).toFixed(2));
        attr(rim, "cy", (-Math.cos(a) * 4.5).toFixed(2));
        attr(rim, "transform", `rotate(${(-s.angle).toFixed(1)} ${(-Math.sin(a) * 4.6).toFixed(2)} ${(-Math.cos(a) * 4.5).toFixed(2)})`);
        attr(rim, "opacity", clamp(fs * breath * 0.55, 0, 0.6).toFixed(3));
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
            attr(fn, "slope", slope.toFixed(2));
            attr(fn, "intercept", intercept);
          }
        });
        // The hot edge flickers and goes out when the fire runs out of strip; the embers
        // round the holes breathe, and go out as the last of it goes.
        const flick = 0.82 + 0.18 * Math.sin(now / 47) * Math.sin(now / 73 + 1.3);
        attr(burnGlowRef.current, 
          "opacity",
          ((1 - smooth(CATCH_MS + SPREAD_MS - 150, CATCH_MS + SPREAD_MS + 250, age)) * flick).toFixed(3),
        );
        attr(emberRimRef.current, 
          "opacity",
          ((1 - smooth(HOLE_AT + HOLE_MS - 300, HOLE_AT + HOLE_MS + 120, age)) * (0.7 + 0.3 * flick)).toFixed(3),
        );
        attr(coalsRef.current, 
          "opacity",
          (smooth(CATCH_MS + 300, CATCH_MS + SPREAD_MS, age) * (1 - smooth(HOLE_AT + HOLE_MS * 0.4, HOLE_AT + HOLE_MS * 0.9, age)) * flick).toFixed(3),
        );

        // It roars as it runs out across the strip and crackles, then the embers tick.
        const stripBed = bedsRef.current.strip;
        if (stripBed && audio) {
          const t = audio.ctx.currentTime;
          const blaze = (fire > 0 ? smooth(0, 160, fire) : 0) * (1 - smooth(CATCH_MS + SPREAD_MS - 250, CATCH_MS + SPREAD_MS + 350, age));
          const glow = smooth(CATCH_MS + 300, CATCH_MS + SPREAD_MS, age) * (1 - smooth(HOLE_AT + HOLE_MS * 0.4, HOLE_AT + HOLE_MS * 0.9, age));
          setBed(stripBed, t, 0.07 * blaze + 0.01 * glow, 0.06, 450 + 1400 * blaze);
          // Burning, it pops in runs, and the runs come in flurries with lulls between;
          // dying down, the embers tick.
          if (Math.random() < dt * 4) burn.flurryTo = ratio(0.25, 2.5);
          burn.flurry = (burn.flurry ?? 1) + ((burn.flurryTo ?? 1) - (burn.flurry ?? 1)) * Math.min(1, dt * 10);
          if (Math.random() < dt * 30 * blaze * burn.flurry) pops(audio, t, ratio(0.06, 0.35) * blaze);
          if (Math.random() < dt * 6 * glow) pops(audio, t, ratio(0.02, 0.07) * glow, 0.7);
          if (age > HOLE_AT + HOLE_MS) quiet("strip", 0.1);
        }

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

        // The box is turned over to its other side: see TURN_MS. It turns about the long
        // axis through its middle; `turn` is how far over it is, 0 to 180.
        const shade = shadeRef.current;
        const layer = burnRef.current;
        if (age >= RENEW_AT && age <= COOLDOWN && button) {
          const r = age - RENEW_AT;
          const { tilt } = turnPose(r);
          // It's one face or the other that's up: the one this side of edge-on. (Without
          // the turn, it changes over halfway through, while it's dimmed.)
          const over = reduceMotion ? r >= RENEW_MS / 2 : r >= TURN_EDGE_ON;
          if (over && !burn.turned) {
            // Edge-on, it's the other side: the fresh strip, with old marks of its own.
            burn.turned = true;
            if (layer) layer.style.opacity = "0";
            attr(coalsRef.current, "opacity", "0");
            s.side = 1 - s.side;
            scuffRef.current?.style.setProperty("transform", s.side ? "rotate(180deg)" : "");
            const streak = streakRef.current;
            if (streak) wear(streak);
          }
          if (reduceMotion) {
            // No turn: the box dims, and comes back up fresh.
            if (shade) shade.style.opacity = (0.85 * Math.sin(Math.PI * clamp(r / RENEW_MS, 0, 1))).toFixed(3);
          } else {
            const h = s.size.h;
            if (!burn.lifted) {
              burn.lifted = true;
              // Picked up off the table, and the air of the cover going by.
              if (audio) {
                const at = audio.ctx.currentTime;
                // Fingertips on the card.
                for (let i = 0; i < 4; i++) {
                  grain(audio, at + rand(0, 0.12), ratio(0.004, 0.012), ratio(0.008, 0.025), [{ type: "bandpass", freq: ratio(2500, 4500), q: 0.8 }]);
                }
                swell(
                  audio,
                  at + 0.12,
                  [
                    [0.18, 0.03],
                    [0.38, 0],
                  ],
                  [{ type: "bandpass", freq: 500, to: 1400, q: 0.5 }],
                );
              }
              // The turn itself runs as animations, set going once, from where it should be
              // by now: see turnKeyframes.
              const k = turnKeyframes(h);
              const timing: KeyframeAnimationOptions = { duration: RENEW_MS, fill: "both" };
              const anims: Animation[] = [];
              const play = (el: Element | null | undefined, frames: Keyframe[], options = timing) => {
                if (el) anims.push(el.animate(frames, options));
              };
              for (const el of flipLayers(button)) play(el, k.face);
              const [edgeTop, edgeBottom] = edgeRefs.current;
              play(edgeTop, k.edges[0]);
              play(edgeBottom, k.edges[1]);
              edgeRefs.current.forEach((edge, i) => {
                if (!edge) return;
                edge.dataset.cover = String(s.side);
                play(edge.querySelector("[data-shade]"), k.edgeShade[i]);
              });
              play(shade, k.shade);
              play(sheenRef.current, k.sheen);
              play(tableShadowRef.current, k.shadow);
              // The burnt side goes as it goes edge-on, at the same moment as the turn's own
              // step, not a frame or two late with the script.
              const edgeOn = TURN_EDGE_ON / RENEW_MS;
              play(layer, [
                { offset: 0, opacity: 1 },
                { offset: edgeOn, opacity: 1 },
                { offset: edgeOn, opacity: 0 },
                { offset: 1, opacity: 0 },
              ]);
              // Set down: a small bump into the table.
              play(button, [{ translate: "0 0" }, { translate: "0 0.8px", offset: 0.25 }, { translate: "0 0" }], {
                duration: 220,
                delay: TURN_MS,
                easing: "cubic-bezier(0.25, 0.8, 0.3, 1)",
              });
              for (const a of anims) a.currentTime = r;
              burn.anims = anims;
            }
            // As the burnt side tips away, the loose ash shakes off its edge.
            if (!burn.turned && tilt > 12) {
              burn.shook = (burn.shook ?? 0) + dt * 60;
              for (; burn.shook >= 1; burn.shook -= 1) {
                const x = INSET + Math.random() * burn.w;
                s.sparks.push({
                  x,
                  y: INSET + Math.random() * 6,
                  vx: (Math.random() - 0.5) * 22,
                  vy: -(10 + Math.random() * 22),
                  life: 0.5 + Math.random() * 0.5,
                  age: 0,
                  ember: false,
                  wobble: Math.random() * Math.PI * 2,
                  ash: true,
                  size: 0.6 + Math.random() * 1.1,
                });
              }
            }
            // Set down, it puffs a little dust out from under it.
            if (!burn.landed && r >= TURN_MS) {
              burn.landed = true;
              if (audio) {
                // Set down on the table: a knock of card on wood, and a smaller one as it rocks.
                const at = audio.ctx.currentTime;
                clatter(audio, at, 0.35);
                clatter(audio, at + TURN_ROCK_MS / 2000, 0.08);
              }
              const w = s.size.w;
              for (const x of [w * 0.12, w * 0.5, w * 0.88]) {
                puff(x, h + 1, 1, 0.42, (x - w / 2) * 0.12, 14, "150, 140, 132");
              }
            }
          }
        }
        if (age > COOLDOWN + 30) {
          s.stripBurn = null;
          for (const a of burn.anims ?? []) a.cancel();
          if (shade) shade.style.opacity = "0";
          if (sheenRef.current) sheenRef.current.style.opacity = "0";
          const shadow = tableShadowRef.current;
          if (shadow) {
            shadow.style.transform = "";
            shadow.style.opacity = "";
          }
          if (layer) {
            layer.style.opacity = "0";
            layer.style.clipPath = "";
          }
          attr(coalsRef.current, "opacity", "0");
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
        for (const { node, base } of f.embers) attr(node, "opacity", clamp(base * f.fanned, 0, 1).toFixed(3));
        // Smoke only where the canvas reaches, so a puff is never cut off at its edge.
        f.inReach = f.tipY < s.size.h + PAD - 14 && f.tipX > -PAD + 14 && f.tipX < s.size.w + PAD - 14;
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
        const near = 1 - clamp(Math.abs(lightAt.x - s.size.w / 2) / 110, 0, 1);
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
        attr(warm, "x", (1 + charLength).toFixed(2));
        attr(warm, "opacity", clamp(fs * breath * 0.75, 0, 1).toFixed(3));
      }

      // Sparks, smoke and the strike flash.
      const fx = fxRef.current;
      const ctx = fx?.getContext("2d");
      if (fx && ctx) {
        const dpr = fx.width / (s.size.w + PAD * 2);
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
          ctx.strokeStyle = s.dark
            ? `rgba(255, ${Math.round(196 - t * 90)}, ${Math.round(110 - t * 80)}, ${0.55 * fade})`
            : `rgba(240, ${Math.round(120 - t * 50)}, 40, ${0.6 * fade})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.006, p.y - p.vy * 0.006);
          ctx.stroke();
          // A white-hot speck shows against the dark; in daylight, the orange of it does.
          ctx.fillStyle = s.dark
            ? `rgba(255, ${Math.round(248 - t * 70)}, ${Math.round(214 - t * 150)}, ${fade})`
            : `rgba(250, ${Math.round(150 - t * 60)}, ${Math.round(50 - t * 30)}, ${fade})`;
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
      s.dark = readDark(event.currentTarget);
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
      if (sound) wakeSound();
      const s = sim.current;
      s.dark = readDark(event.currentTarget);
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
      if (event.key === "Enter" || event.key === " ") {
        if (sound) wakeSound();
        sim.current.dark = readDark(event.currentTarget);
      }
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
          "[--match-dark:0] dark:[--match-dark:1]",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-none",
          className,
        )}
        {...props}
      >
        {/* The box's shadow on the table. It stays on the table when the box is turned. */}
        <span
          ref={tableShadowRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[13.5px] shadow-[0_1px_1px_rgb(0_0_0/0.16),0_2px_4px_-1px_rgb(0_0_0/0.12),0_8px_16px_-6px_rgb(0_0_0/0.2)] dark:shadow-[0_1px_1px_rgb(0_0_0/0.3),0_2px_4px_-1px_rgb(0_0_0/0.25),0_8px_16px_-6px_rgb(0_0_0/0.35)]"
        />
        {/* The box's sleeve, with a soft light from above: plain ivory card on a light page,
            printed black on a dark one. It's a layer of its own, not the button's background,
            so that it turns over with the box. Every layer of the box fills it, so they all
            turn about the same centre. */}
        <span
          data-face
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 rounded-[13.5px]",
            "bg-[radial-gradient(120%_100%_at_50%_0%,rgb(255_255_255/0.55),transparent_60%),linear-gradient(to_bottom,#f2ebde,#e0d4c0)]",
            "shadow-[0_0_0_1px_rgb(86_58_38/0.3),inset_0_1px_0_rgb(255_255_255/0.85),inset_0_-1px_0_rgb(120_88_60/0.14)]",
            "dark:bg-[radial-gradient(120%_100%_at_50%_0%,rgb(255_255_255/0.07),transparent_60%),linear-gradient(to_bottom,#24211f,#131110)]",
            "dark:shadow-[0_0_0_1px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.1)]",
            FLIP,
          )}
        />
        {/* The box's covers, top and bottom, seen only as it's turned over: the striker is
            on its narrow side, so turning it shows a cover going by, printed the way an
            Indian matchbox label was (see LABEL). The front carries the name, the back the
            small print. A turn shows whichever is really there (see `side`). */}
        {[0, 1].map((i) => (
          <span
            key={i}
            ref={(el) => {
              edgeRefs.current[i] = el;
            }}
            aria-hidden
            className={cn(
              "group/cover pointer-events-none absolute inset-x-[4px] top-1/2 overflow-hidden rounded-[3px] [backface-visibility:hidden]",
              "bg-[linear-gradient(to_bottom,#ece3d4,#d9cbb5)] dark:bg-[linear-gradient(to_bottom,#1f1b19,#121010)]",
              // Flat on the table, the edges are out of sight; the turn stands them up.
              "[transform:scale(0)]",
            )}
            style={{ height: BOX_DEPTH, marginTop: -BOX_DEPTH / 2 }}
          >
            {/* The label: the name on the front, the small print on the back. */}
            <span className="absolute inset-0 group-data-[cover=1]/cover:opacity-0">
              <Label text="front" mark={<Diya />} />
            </span>
            <span className="absolute inset-0 opacity-0 group-data-[cover=1]/cover:opacity-100">
              <Label text="back" mark={<Lotus />} />
            </span>
            {/* The folds: lit along the top, in shadow along the bottom, the card's cut edge
                dark all round. */}
            <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgb(255_255_255/0.7),inset_0_-1px_1.5px_rgb(90_60_38/0.35),inset_0_0_0_0.5px_rgb(90_60_38/0.4)] dark:shadow-[inset_0_1px_0_rgb(255_240_215/0.28),inset_0_-1px_1.5px_rgb(0_0_0/0.55),inset_0_0_0_0.5px_rgb(0_0_0/0.6)]" />
            <span className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(to_bottom,rgb(255_245_225/0.12),transparent)]" />
            {/* In shade or in the light, by which way it faces. */}
            <span data-shade className="absolute inset-0 bg-[#2b1c12] opacity-60 dark:bg-black" />
          </span>
        ))}
        {/* The sleeve's print: paper grain, a fine rule just inside the edge with a dot at
            each end, and the corners rubbed: dirtied on ivory card, worn back to the grey
            card underneath black ink. */}
        <span
          data-face
          aria-hidden
          className={cn("pointer-events-none absolute inset-0 rounded-[13.5px] opacity-30 mix-blend-multiply dark:opacity-25 dark:mix-blend-soft-light", FLIP)}
          style={{ backgroundImage: PAPER, backgroundSize: "160px 160px" }}
        />
        <span
          data-face
          aria-hidden
          className={cn("pointer-events-none absolute inset-[1.25px] rounded-[12.25px] border-[0.5px] border-[#6b4630]/[0.22] dark:border-[#e8d6b4]/[0.16]", FLIP)}
        />
        <span data-face aria-hidden className={cn("pointer-events-none absolute inset-0 flex items-center justify-between px-[2.5px]", FLIP)}>
          <span className="size-[1.5px] rounded-full bg-[#6b4630]/30 dark:bg-[#e8d6b4]/25" />
          <span className="size-[1.5px] rounded-full bg-[#6b4630]/30 dark:bg-[#e8d6b4]/25" />
        </span>
        <span
          data-face
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[13.5px] [backface-visibility:hidden] [background:radial-gradient(7px_5px_at_1px_1px,rgb(120_90_62/0.16),transparent),radial-gradient(9px_6px_at_calc(100%-1px)_calc(100%-1px),rgb(120_90_62/0.13),transparent),radial-gradient(6px_4px_at_calc(100%-2px)_1px,rgb(120_90_62/0.09),transparent)] dark:[background:radial-gradient(7px_5px_at_1px_1px,rgb(150_140_130/0.22),transparent),radial-gradient(9px_6px_at_calc(100%-1px)_calc(100%-1px),rgb(150_140_130/0.18),transparent),radial-gradient(6px_4px_at_calc(100%-2px)_1px,rgb(150_140_130/0.12),transparent)]"
        />

        {/* The striker: red phosphorus and powdered glass, glued to the side of the box. */}
        <span
          data-face
          ref={strikerRef}
          aria-hidden
          className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-[10.5px] [backface-visibility:hidden] bg-[linear-gradient(to_bottom,#5e3424,#4c2a1d_55%,#3d2118)] shadow-[inset_0_1px_2px_rgb(0_0_0/0.65),inset_0_-1px_0_rgb(255_225_200/0.07),0_0_0_0.5px_rgb(70_42_25/0.45),0_1px_0_rgb(255_255_255/0.6)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.65),inset_0_-1px_0_rgb(255_225_200/0.07),0_0_0_0.5px_rgb(240_220_190/0.14),0_1px_0_rgb(255_240_220/0.05)]"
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
            {/* Turned over, the box shows its other side: the same sort of marks, the other
                way up. */}
            <g ref={scuffRef} filter={`url(#${id}-scuff)`} style={{ transformBox: "view-box", transformOrigin: "50% 50%" }}>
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
          data-face
          ref={labelRef}
          className="relative z-[1] flex items-center gap-[7px] text-[14px] leading-none font-semibold tracking-[0.14em] text-[#ecdcbf] uppercase tabular-nums [backface-visibility:hidden]"
          style={{ textShadow: PRESSED }}
        >
          <span
            aria-hidden
            className={cn(
              "relative flex shrink-0 items-center justify-end gap-[5px]",
              hint && "-translate-x-2 opacity-0",
            )}
            style={{ width: RULE_ROOM[hint ? "hint" : showing === "press" ? "press" : "word"], transition: renewing ? "none" : ruleMotion(hint) }}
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
            {/* Every line the box can print, unseen, so it can make room for the longest. */}
            <span ref={sizerRef} aria-hidden className="invisible absolute top-0 left-0 grid h-0 overflow-hidden whitespace-nowrap">
              {[...new Set([HINTS.strike, ...HINTS.again, HINTS.fine, HINTS.blown, HINTS.burnt])].map((line) => (
                <span key={line} className="-mr-[0.14em] w-max">
                  {line}
                </span>
              ))}
            </span>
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
              "relative flex shrink-0 items-center justify-start gap-[5px]",
              hint && "translate-x-2 opacity-0",
            )}
            style={{ width: RULE_ROOM[hint ? "hint" : showing === "press" ? "press" : "word"], transition: renewing ? "none" : ruleMotion(hint) }}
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
        <span data-face ref={burnRef} aria-hidden className="pointer-events-none absolute inset-[3px] z-[1] overflow-hidden rounded-[10.5px] opacity-0 [backface-visibility:hidden]">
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
        </span>
        {/* The box's face in shadow, as it turns away from the light over it. */}
        <span
          data-face
          ref={shadeRef}
          aria-hidden
          className={cn("pointer-events-none absolute inset-0 z-[1] rounded-[13.5px] bg-[#2b1c12] opacity-0 dark:bg-black", FLIP)}
        />
        {/* And catching the light, as it tips back toward it. */}
        <span
          data-face
          ref={sheenRef}
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 z-[1] rounded-[13.5px] opacity-0 mix-blend-soft-light [background:linear-gradient(to_bottom,rgb(255_244_228/0.9),rgb(255_244_228/0.25))]",
            FLIP,
          )}
        />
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
