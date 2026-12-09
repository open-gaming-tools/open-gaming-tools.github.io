import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { renderApi } from "./api.js";
import { layout } from "./layout.js";
import { outputOf, pathOf, parsePage, sectionOf } from "./page.js";

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

async function htmlFilesIn(dir, base = "") {
  const found = [];
  for (const entry of await readdir(join(dir, base), { withFileTypes: true })) {
    const name = join(base, entry.name);
    if (entry.isDirectory()) found.push(...(await htmlFilesIn(dir, name)));
    else if (name.endsWith(".html")) found.push(name);
  }
  return found.sort();
}

// `{{api:<data file>/<entry>}}` becomes that entry's reference, from data/<data file>-api.json.
export async function fillApi(body, dataDir) {
  const tags = [...body.matchAll(/\{\{api:([\w-]+)\/([\w-]+)\}\}/g)];
  let filled = body;
  for (const [tag, file, id] of tags) {
    const data = await readJson(join(dataDir, `${file}-api.json`));
    const entry = data.entries.find((candidate) => candidate.id === id);
    if (!entry) throw new Error(`${tag}: no entry "${id}" in ${file}-api.json`);
    filled = filled.replace(tag, renderApi(entry));
  }
  return filled;
}

async function pageOf(file, root, site) {
  const text = await readFile(join(root, "content", file), "utf8");
  const page = parsePage(text, file);
  const path = pathOf(file);
  const body = await fillApi(page.body, join(root, "data"));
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
