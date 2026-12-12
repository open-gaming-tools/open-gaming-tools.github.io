import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { packageAt, specifierOf } from "../scripts/lib/package.js";

const tools = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "tools");

test("a specifier names the package and the entry", () => {
  assert.deepEqual(specifierOf("@scope/name/engine"), {
    name: "@scope/name",
    entry: "engine",
    subpath: "./engine",
  });
  assert.deepEqual(specifierOf("@scope/name"), { name: "@scope/name", entry: "", subpath: "." });
  assert.equal(specifierOf("plain/sub").name, "plain");
});

test("a package gives its version, the types of each entry and its changelog", () => {
  const tool = packageAt(tools);
  assert.equal(tool.version, "1.2.0");
  assert.equal(tool.typesOf("."), join(tools, "types", "index.d.ts"));
  assert.equal(tool.typesOf("./extra"), join(tools, "types", "extra.d.ts"));
  assert.throws(() => tool.typesOf("./missing"), /no types for "\.\/missing"/);
  assert.match(tool.changelog(), /^# Changelog/);
});

test("a package without a changelog says so", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ogt-package-"));
  await writeFile(join(dir, "package.json"), '{ "name": "bare", "version": "0.1.0" }');
  assert.throws(() => packageAt(dir).changelog(), /bare 0\.1\.0 ships no CHANGELOG\.md/);
});
