import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { renderApi } from "./api.js";
import { renderChanges } from "./changes.js";
import { layout } from "./layout.js";
import { packageAt, specifierOf } from "./package.js";
import { outputOf, pathOf, parsePage, sectionOf } from "./page.js";
import { exportsOf, namesOf, partsOf } from "./types.js";

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

export async function htmlFilesIn(dir, base = "") {
  const found = [];
  for (const entry of await readdir(join(dir, base), { withFileTypes: true })) {
    const name = join(base, entry.name);
    if (entry.isDirectory()) found.push(...(await htmlFilesIn(dir, name)));
    else if (name.endsWith(".html")) found.push(name);
  }
  return found.sort();
}

const symbolsOf = (pkg, { subpath }) => exportsOf(pkg.typesOf(subpath));

// What each tag of a page becomes, from the package it names as installed.
const TAGS = {
  api: (pkg, spec) => renderApi({ parts: partsOf(symbolsOf(pkg, spec), spec.entry) }),
  names: (pkg, spec) => renderApi({ parts: namesOf(symbolsOf(pkg, spec), spec.entry) }),
  changes: (pkg) => renderChanges(pkg.changelog()),
  version: (pkg) => pkg.version,
};

// `{{api:@scope/name/entry}}` becomes that entry's reference and `{{names:...}}` its names;
// `{{changes:@scope/name}}` and `{{version:@scope/name}}` the package's changes and version.
export function fillTags(body, root) {
  return body.replace(/\{\{(api|names|changes|version):([@\w./-]+)\}\}/g, (_, tag, specifier) => {
    const spec = specifierOf(specifier);
    return TAGS[tag](packageAt(join(root, "node_modules", spec.name)), spec);
  });
}

async function pageOf(file, root, site) {
  const text = await readFile(join(root, "content", file), "utf8");
  const page = parsePage(text, file);
  const path = pathOf(file);
  const body = fillTags(page.body, root);
  return { ...page, body, path, section: sectionOf(path), site };
}

async function write(file, text) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
}

// Builds the whole site into `out`; answers the paths written.
export async function build(root, out) {
  const site = await readJson(join(root, "site.json"));
  await rm(out, { recursive: true, force: true });
  const written = [];
  for (const file of await htmlFilesIn(join(root, "content"))) {
    const page = await pageOf(file, root, site);
    await write(join(out, outputOf(page.path)), layout(page, site));
    written.push(page.path);
  }
  await cp(join(root, "assets"), join(out, "assets"), { recursive: true });
  return written;
}
