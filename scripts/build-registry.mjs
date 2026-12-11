// Writes the shadcn registry item for the component, so it installs with:
//   npx shadcn@latest add https://raw.githubusercontent.com/dhruxvsharma/safety-match/main/public/r/safety-match.json
// Runs before every build, so the published file always matches the source.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const source = readFileSync(new URL("../src/components/safety-match.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");

const item = {
  $schema: "https://ui.shadcn.com/schema/registry-item.json",
  name: "safety-match",
  type: "registry:ui",
  title: "Safety Match",
  description:
    "A button you have to strike a match on before it works. Strike a match across the box to light it, then press while it burns to fire the action.",
  author: "Dhruv Sharma <https://github.com/dhruxvsharma>",
  dependencies: ["motion", "clsx", "tailwind-merge"],
  registryDependencies: ["utils"],
  files: [
    {
      path: "components/safety-match.tsx",
      type: "registry:ui",
      content: source,
    },
  ],
  docs: "Live demo: https://safety-match.vercel.app · Props and notes: https://github.com/dhruxvsharma/safety-match",
  categories: ["button", "animation"],
};

mkdirSync(new URL("../public/r/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/r/safety-match.json", import.meta.url), JSON.stringify(item, null, 2) + "\n");
console.log("registry: public/r/safety-match.json");
