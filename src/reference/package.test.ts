import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { packageAt, specifierOf } from "./package";

const tools = fileURLToPath(new URL("fixtures/tools", import.meta.url));

test("a specifier names the package and the entry", () => {
  expect(specifierOf("@scope/name/engine")).toEqual({
    name: "@scope/name",
    entry: "engine",
    subpath: "./engine",
  });
  expect(specifierOf("@scope/name")).toEqual({ name: "@scope/name", entry: "", subpath: "." });
  expect(specifierOf("plain/sub").name).toBe("plain");
});

test("a package gives its version, the types of each entry and its changelog", () => {
  const tool = packageAt(tools);
  expect(tool.version).toBe("1.2.0");
  expect(tool.typesOf(".")).toBe(join(tools, "types", "index.d.ts"));
  expect(tool.typesOf("./extra")).toBe(join(tools, "types", "extra.d.ts"));
  expect(() => tool.typesOf("./missing")).toThrow(/no types for "\.\/missing"/);
  expect(tool.changelog()).toMatch(/^# Changelog/);
});

test("a package without a changelog says so", () => {
  const dir = mkdtempSync(join(tmpdir(), "ogt-package-"));
  writeFileSync(join(dir, "package.json"), '{ "name": "bare", "version": "0.1.0" }');
  expect(() => packageAt(dir).changelog()).toThrow(/bare 0\.1\.0 ships no CHANGELOG\.md/);
});
