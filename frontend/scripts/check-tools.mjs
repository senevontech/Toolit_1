// Fails if a tool is listed in lib/tools.ts without a component in ToolRenderer (or vice versa).
import { readFileSync } from "node:fs";

const listed = new Set(
  [...readFileSync("src/lib/tools.ts", "utf8").matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1])
);
const rendered = new Set(
  [...readFileSync("src/components/tools/ToolRenderer.tsx", "utf8").matchAll(/^\s+"([a-z0-9-]+)":\s/gm)].map((m) => m[1])
);

const missing = [...listed].filter((slug) => !rendered.has(slug));
const orphan = [...rendered].filter((slug) => !listed.has(slug));

if (missing.length || orphan.length) {
  if (missing.length) console.error("Listed but no component:", missing.join(", "));
  if (orphan.length) console.error("Component but not listed:", orphan.join(", "));
  process.exit(1);
}
console.log(`Tool registry OK (${listed.size} tools)`);
