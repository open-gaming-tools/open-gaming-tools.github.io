import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./lib/build.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const written = await build(root, join(root, "dist"));
console.log(`Built ${written.length} pages into dist/.`);
