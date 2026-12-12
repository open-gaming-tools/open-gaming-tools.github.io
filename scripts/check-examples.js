import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { htmlFilesIn } from "./lib/build.js";
import { checkExamples } from "./lib/examples.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const content = join(root, "content");
const pages = [];
for (const file of await htmlFilesIn(content)) {
  pages.push([file, await readFile(join(content, file), "utf8")]);
}
const problems = checkExamples(root, pages);
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
console.log("The examples compile.");
