import { existsSync, readFileSync, statSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join } from "node:path";

const ATTRIBUTE = /\s(?:href|src)="([^"]*)"/g;
const ID = /\sid="([^"]+)"/g;

export const linksIn = (html) => [...html.matchAll(ATTRIBUTE)].map((match) => match[1]);
export const idsIn = (html) => new Set([...html.matchAll(ID)].map((match) => match[1]));

const isLocal = (target) => target !== "" && !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(target);

// The file a root-absolute or page-relative target stands for in the built site.
export function fileFor(out, from, target) {
  const path = target.startsWith("/") ? target : new URL(target, `http://x${from}`).pathname;
  const file = join(out, path);
  if (existsSync(file) && statSync(file).isDirectory()) return join(file, "index.html");
  return file;
}

function problemOf(out, from, target) {
  const [path, anchor] = target.split("#");
  const file = path === "" ? fileFor(out, from, from) : fileFor(out, from, path);
  if (!existsSync(file)) return `${from}: ${target} points to nothing`;
  if (!anchor || !file.endsWith(".html")) return null;
  const known = idsIn(readFileSync(file, "utf8"));
  return known.has(anchor) ? null : `${from}: ${target} has no such anchor`;
}

async function htmlPaths(out, base = "") {
  const found = [];
  for (const entry of await readdir(join(out, base), { withFileTypes: true })) {
    const name = `${base}/${entry.name}`;
    if (entry.isDirectory()) found.push(...(await htmlPaths(out, name)));
    else if (name.endsWith(".html")) found.push(name);
  }
  return found;
}

const pageUrl = (name) =>
  name.endsWith("/index.html") ? name.slice(0, -"index.html".length) : name;

const problemsIn = (out, name) =>
  linksIn(readFileSync(join(out, name), "utf8"))
    .filter(isLocal)
    .map((target) => problemOf(out, pageUrl(name), target))
    .filter(Boolean);

// Every local link and anchor of the built pages; answers the problems found.
export async function checkLinks(out) {
  const names = await htmlPaths(out);
  return names.flatMap((name) => problemsIn(out, name));
}
