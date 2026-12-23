// Every internal link and asset in the built site points at a file that exists, and every
// fragment at an id on its page, the search's addresses included.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { attributeValues, builtPages, DIST, type Page } from "./built-site.ts";

function isInternal(link: string): boolean {
  return link.startsWith("/") && !link.startsWith("//");
}

function targetFile(path: string): string {
  const file = join(DIST, decodeURIComponent(path));
  return path.endsWith("/") ? join(file, "index.html") : file;
}

function hasId(file: string, id: string): boolean {
  const html = readFileSync(file, "utf8");
  return attributeValues(html, "id").includes(decodeURIComponent(id));
}

function brokenReason(link: string, page: Page): string | undefined {
  const absolute = link.startsWith("#") ? `${page.path}${link}` : link;
  if (!isInternal(absolute)) return undefined;
  const [path = "", fragment] = absolute.split("#");
  const file = targetFile(path);
  if (!existsSync(file)) return "no such page or file";
  if (fragment && !hasId(file, fragment)) return `no id "${fragment}"`;
  return undefined;
}

const problemsOf = (page: Page, links: string[]) =>
  links.flatMap((link) => {
    const reason = brokenReason(link, page);
    return reason ? [`${page.path}: ${link} (${reason})`] : [];
  });

const problems = builtPages().flatMap((page) =>
  problemsOf(page, [...attributeValues(page.html, "href"), ...attributeValues(page.html, "src")]),
);

// The addresses the search gives.
const index = join(DIST, "search.json");
const html = readFileSync(index, "utf8");
const places: { to: string }[] = JSON.parse(html);
const searched = places.map(({ to }) => to);
problems.push(...problemsOf({ file: index, path: "/search.json", html }, searched));

for (const problem of problems) console.error(problem);
console.log(`Links: ${problems.length} broken.`);
process.exitCode = problems.length > 0 ? 1 : 0;
