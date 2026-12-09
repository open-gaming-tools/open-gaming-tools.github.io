import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkLinks } from "./lib/links.js";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const problems = await checkLinks(out);
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
console.log("Links are fine.");
