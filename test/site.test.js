import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build, fillTags } from "../scripts/lib/build.js";
import { checkLinks } from "../scripts/lib/links.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const temporary = () => mkdtemp(join(tmpdir(), "ogt-site-"));

test("the site builds every page and the links hold", async () => {
  const out = await temporary();
  const written = await build(root, out);
  for (const path of [
    "/",
    "/steam/",
    "/steam/getting-started/",
    "/steam/concepts/",
    "/steam/api/",
    "/steam/changes/",
  ]) {
    assert.ok(written.includes(path), `${path} was not built`);
  }
  assert.ok(existsSync(join(out, "404.html")));
  assert.ok(existsSync(join(out, "assets", "style.css")));
  assert.deepEqual(await checkLinks(out), []);
});

test("the API pages carry the reference of the installed packages", async () => {
  const out = await temporary();
  await build(root, out);
  const html = await readFile(join(out, "steam", "api", "index.html"), "utf8");
  assert.match(html, /id="createclientui"/);
  assert.match(html, /id="engine-entry"/);
  assert.match(html, /<code>RELIED_PROPS<\/code>/);
});

test("the tags read the package they name", async () => {
  const at = await temporary();
  await mkdir(join(at, "node_modules", "@example"), { recursive: true });
  await symlink(
    join(root, "test", "fixtures", "tools"),
    join(at, "node_modules", "@example", "tools"),
  );
  assert.equal(fillTags("v{{version:@example/tools}}", at), "v1.2.0");
  assert.match(fillTags("{{api:@example/tools}}", at), /<h3 id="maketool">/);
  assert.match(fillTags("{{names:@example/tools/extra}}", at), /Extra constants/);
  assert.match(fillTags("{{changes:@example/tools}}", at), /<h2 id="1-2-0">/);
});

test("the link check reports a missing page and a missing anchor", async () => {
  const out = await temporary();
  await mkdir(join(out, "a"), { recursive: true });
  await writeFile(
    join(out, "a", "index.html"),
    '<a href="/b/">b</a><a href="#nowhere">n</a><a href="https://example.com/">e</a><h2 id="here">h</h2><a href="#here">ok</a>',
  );
  const problems = await checkLinks(out);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /\/b\/ points to nothing/);
  assert.match(problems[1], /#nowhere has no such anchor/);
});
