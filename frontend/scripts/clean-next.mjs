import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
// usage: node scripts/clean-next.mjs [folder]   (default: .next)
const nextDir = path.resolve(scriptDir, "..", process.argv[2] ?? ".next");

if (existsSync(nextDir)) {
  rmSync(nextDir, { recursive: true, force: true });
  console.log(`Removed ${nextDir}`);
}
