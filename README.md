# Safety Match

**A React confirm button you have to strike a match on before it works.**

[Live demo](https://safety-match.vercel.app) · [Install](#use-it-in-your-project) · [Props](#props) · [Good to know](#good-to-know)

[![Safety Match: a lit match beside the button's name](https://safety-match.vercel.app/og.png?v=2)](https://safety-match.vercel.app)

A safety match only strikes on its own box. This button is the rough brown striker on the side of one. Over the button your pointer becomes a match, and clicking does nothing on its own: hold the button down and drag the match quickly across the strip to strike it. It sparks, catches and burns in your hand. Press while it's lit and the action fires. The flame sets the strip alight, fire runs out through it, print and all, and it burns through to nothing. Then the box is turned over to the fresh strip on its other side. Wait too long and the match burns down and goes out.

Built with React and Tailwind CSS. The match, flame and burn are drawn with SVG filters and canvas.

## Run the demo

```bash
pnpm install
pnpm dev
```

## Use it in your project

### With the shadcn CLI

```bash
npx shadcn@latest add https://raw.githubusercontent.com/dhruxvsharma/safety-match/main/public/r/safety-match.json
```

This adds `components/safety-match.tsx` and installs `motion`, `clsx` and `tailwind-merge`.

### By hand

The component is one file: [`src/components/safety-match.tsx`](src/components/safety-match.tsx). Copy it into your project and install its dependencies:

```bash
pnpm add motion clsx tailwind-merge
```

It needs React 19 and Tailwind CSS v4. It imports `cn` from `@/lib/utils`, the usual shadcn/ui helper:

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

The focus ring uses the shadcn/ui `ring` and `background` theme colours. If your project doesn't define them, see [`src/index.css`](src/index.css).

```tsx
import { SafetyMatch } from "@/components/safety-match";

export function Deploy() {
  return (
    <SafetyMatch
      burnTime={8000}
      onStrike={() => console.log("match lit")}
      onBurnOut={() => console.log("match went out unused")}
      onClick={() => deploy()}
    >
      Light
    </SafetyMatch>
  );
}
```

## Props

Any other `<button>` attributes are passed through to the button.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` | `"Light"` | The action, printed on the strip. |
| `burnTime` | `number` | `8000` | Milliseconds a struck match burns before it goes out on its own. |
| `onStrike` | `() => void` | - | Fired the moment a match catches. |
| `onBurnOut` | `() => void` | - | Fired when a lit match goes out before it was used: burnt down, blown out, dropped, or put out with <kbd>Escape</kbd>. |
| `sound` | `boolean` | `true` | Plays its sounds: the scrape, the strike, the flame, the strip burning and the box being turned over. |
| `onClick` | `React.MouseEventHandler` | - | Fired only when the button is pressed with a lit match. Clicks without one never reach it. |
| `disabled` | `boolean` | `false` | Dims the button and ignores every strike and press. |
| `className` | `string` | - | Extra classes for the button. |

## Good to know

- Striking takes a real stroke: hold the button down and drag at least a short way across the strip, quickly. A slow drag only scratches the grit and throws off the odd spark.
- A plain click with no match lit shows how it's done: a hint reads "Strike to light" and a demo stroke runs across the strip. Keep clicking and the hints get more specific, until the box gives up and strikes one for you.
- A lit match goes out on its own after `burnTime`. It also goes out if you swing it too hard or move off the button with it, and the spent match drops away, tumbling and trailing smoke. Each of these fires `onBurnOut`. A fresh match is then drawn from the box: it slides lengthwise into your fingers, lifts off the box and swings into the grip, with its head landing back on your pointer. After a press it waits for the box to be turned over and slides in as it lands, and while you wait you get your normal pointer back.
- **Burn progress:** while a match is lit, the button carries a `--burn` custom property, from `0` as it catches to `1` as it goes out, updated every frame. The wood burns unevenly, in spurts, and faster held head-down, so `burnTime` sets the pace rather than an exact time. Read `--burn` (for example `button.style.getPropertyValue("--burn")`) to show how far it has gone.
- Pressed, the strip doesn't burn all at once. It browns and gives off pale fumes first, then catches with a soft whoomp. Fire runs out from the press point and the char burns through in uneven patches ringed with embers, shedding flakes of ash. Then the box is turned over, as you would a real one. It's a solid box, lit from above: the fingers take hold, it's lifted and turned, and loose ash shakes off the burnt side as it goes under. The striker is on the box's narrow side, so its cover goes by on the way over, with a paper label printed the way Indian matchbox labels were: two inks letterpressed on stock the brown of the strip, the lettering standing up off the paper, a trellis pressed in behind it, a diya in a roundel at each end of the front and a lotus on the back. The front carries the name, and the back the small print, turn about. Both are set alike, in Geist outlined with its own kerning (SIL Open Font License), so they're the same everywhere. The other side, with a fresh strip and wear of its own, comes down onto the table, rocks once and is still, with a puff of dust from under it. The button ignores input until it's still, about three seconds. With reduced motion the box dims and comes back fresh, without turning.
- **Sound:** every sound is made as it plays with the Web Audio API, so there are no audio files to load. It's modelled on recordings of real matches and burning paper (CC0, from Freesound), since what makes those sound real is texture rather than tone. The scrape is a rasp of tiny grains as the head sticks and slips on the grit, more of them and harder the faster you drag. It catches with a sharp pop and a few smaller ones, then the sulphur flares in a flat, sputtering hiss that swells and sinks within a second. What's left is a flame you barely hear: a low flutter, a breath of air, a dark pop now and then, roaring if you swing it. Fire pops in little runs, and the runs come in flurries. Blown or shaken out, it goes with a breath and a small snap. Pressed, it sizzles on the paper, the strip catches with a whoomp and crackles as it burns, and the embers tick as it dies down. The box is lifted with a brush of fingertips, its cover goes by, and it lands with a clatter of card, and a smaller one as it rocks. Nothing plays the same way twice. It's kept quiet, the size of a thing on a desk. Browsers only allow sound after a gesture, so nothing plays until the first press or key. Set `sound={false}` to turn it off.
- **Keyboard:** <kbd>Enter</kbd> or <kbd>Space</kbd> strikes a match for you, pressing again fires the action, and <kbd>Escape</kbd> shakes the match out. Screen readers are told whether a match is lit and what to do next, and the hints are announced as they appear.
- **Touch:** put a finger on the strip to take out a match and drag to strike it. Lift without striking and the match goes back in the box.
- **Reduced motion:** pressing leaves a scorch mark that fades instead of burning the strip away, and the match is put out at once.
- The box follows your theme. On a light page it's plain ivory card with a fine brown rule inside the edge, and on a dark page (the `dark` variant, as in shadcn/ui) it's printed black. The strip is the same brown on both, as on a real box. The smoke and sparks follow too: grey smoke and orange sparks against a light page, pale smoke and white-hot sparks against a dark one.
- The button is 48px tall and at least 256px wide. A wider label or a `className` width works, and the strip, its burn and the turn all follow the button's size.
- The flame, smoke and sparks rise up to 64px beyond the button's edge, so leave some room around it and don't put it inside a container that clips overflow.
- It only animates while something is happening, and sits idle otherwise.

## Author

Designed and built by **[Dhruv Sharma](https://dhruxv.framer.website/)** ([@dhruxvsharma](https://x.com/dhruxvsharma)), a UX and product designer learning design engineering. I also edit videos and make content. Find me as **dhruxvsharma** on [X](https://x.com/dhruxvsharma), [LinkedIn](https://www.linkedin.com/in/dhruxvsharma/) and [GitHub](https://github.com/dhruxvsharma).

More of my buttons and bits: [Bubble Wrap Button](https://bubble-wrap-button.vercel.app) (featured on Vibrant Design), [Tamper Seal Button](https://tamper-seal-button.vercel.app) and [Notchbar](https://notchbar-kappa.vercel.app).

If you use it, a star on the repo helps other people find it.

## License

[MIT](LICENSE)
