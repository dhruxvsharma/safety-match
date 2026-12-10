# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, in this order:

1. People who arrive from a post on X: they want to play with the button, see the detail in it, and share it.
2. React developers who want to use it: they look for the install command, the props and how it behaves, then copy it into a shadcn/ui and Tailwind CSS v4 project.

The demo page serves both: play first, then everything a developer needs right below.

## Product Purpose

Safety Match is an open-source React button you have to strike a match on before it works. Over the button the pointer becomes a match; a quick drag across the strip strikes it, and pressing while it burns fires the action as the strip goes up in flames. Then the box turns over to a fresh strip. It's a deliberate, physical speed bump for clicks that deserve a second thought, and a piece of craft in its own right.

Success: visitors play with it, share it, and developers install it.

## Positioning

A real-feeling safety match, not a confirm dialog: modelled on a real matchbox (an Indian matchbox label, letterpressed), real match physics, and sound modelled on recordings of real matches. Every interaction has a physical reason.

## Operating Context

- Install: `npx shadcn@latest add https://raw.githubusercontent.com/dhruxvsharma/safety-match/main/public/r/safety-match.json`, or copy `src/components/safety-match.tsx` and add `motion`, `clsx`, `tailwind-merge`. Needs React 19 and Tailwind CSS v4, and the shadcn `cn` helper.
- Also published in shadcn-labs evil-buttons as MatchboxButton.
- Works with mouse, touch and keyboard (Enter strikes, Enter again fires, Escape puts it out). Follows the page theme (light ivory box, dark printed box under `.dark`).

## Capabilities and Constraints

- Props: `children` (label printed on the strip, default "Light"), `burnTime` (ms, default 8000), `onStrike`, `onBurnOut`, `sound` (default true), `onClick` (only fires with a lit match), `disabled`, `className`, plus any other button attributes.
- 48px tall, at least 256px wide; wider via label or className. Flame, smoke and sparks reach 64px past its edges, so it needs unclipped room.
- Sound only after a first gesture (browser rule).

## Brand Commitments

- Name: Safety Match. Made by Dhruv Sharma; MIT licensed.
- Author links: X https://x.com/Dhruxvsharma, LinkedIn https://www.linkedin.com/in/dhruxvsharma/, GitHub https://github.com/dhruxvsharma.
- Sibling button: TamperSeal (https://tamper-seal-button.vercel.app) is linked as more work by the same author.

## Evidence on Hand

- The component itself, the README's behaviour notes and props table.
- No testimonials, usage numbers or press: none may be invented.

## Product Principles

1. The button is the hero; the page exists to show it off and get out of its way.
2. Play first, reference second, both on one page.
3. Everything claimed about it is something it really does.
4. Detail is the point: every touch has a physical reason.
