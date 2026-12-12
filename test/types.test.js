import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { exportsOf, namesOf, partsOf } from "../scripts/lib/types.js";

const types = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "tools", "types");
const symbols = exportsOf(join(types, "index.d.ts"));
const named = (name) => symbols.find((symbol) => symbol.name === name);

test("every export is read, aliases of a chunk included, in alphabetical order", () => {
  assert.deepEqual(
    symbols.map((symbol) => symbol.name),
    ["makeTool", "NAMES", "Size", "Tool", "ToolName", "weigh"],
  );
});

test("a function has its declaration, its paragraphs and its examples", () => {
  const make = named("makeTool");
  assert.equal(make.kind, "function");
  assert.equal(make.declaration, "function makeTool(name: ToolName): Tool");
  assert.deepEqual(make.description, ["Makes a tool; see `Tool.swing`.", "Nothing is made twice."]);
  assert.deepEqual(make.examples, ['const saw = makeTool("saw");']);
});

test("a constant holding a function reads as a function", () => {
  assert.equal(named("weigh").kind, "function");
  assert.equal(named("weigh").declaration, "function weigh(tool: Tool): number");
  assert.equal(named("NAMES").declaration, "const NAMES: readonly ToolName[]");
});

test("an interface lists its fields, methods and since notes", () => {
  const tool = named("Tool");
  assert.equal(tool.declaration, "interface Tool");
  assert.deepEqual(tool.fields, [
    { name: "name", type: "ToolName", description: "Its name." },
    { name: "weight?", type: "number", description: "Its weight, in grams. Since 1.1.0." },
    { name: "swing(times, hard)", type: "void", description: "Swings it." },
  ]);
});

test("a long union has one member per line", () => {
  assert.match(named("Size").declaration, /^type Size =\n {2}\| "extra-small"\n/);
  assert.equal(named("ToolName").declaration, 'type ToolName = "hammer" | "saw"');
});

test("the parts go by kind, headed by the entry", () => {
  assert.deepEqual(
    partsOf(symbols).map((part) => part.title),
    ["Functions", "Constants", "Interfaces", "Types"],
  );
  const extra = exportsOf(join(types, "extra.d.ts"));
  assert.deepEqual(namesOf(extra, "extra"), [{ title: "Extra constants", names: ["DEFAULT"] }]);
});

test("an entry whose every export has a category goes by category", () => {
  const kit = exportsOf(join(types, "kit.d.ts"));
  assert.equal(kit.find((symbol) => symbol.name === "hone").description[0], "Sharpens a blade.");
  assert.deepEqual(namesOf(kit, "kit"), [
    { id: "kit-blades", title: "Blades", names: ["type Blade"] },
    { id: "kit-sharpening", title: "Sharpening", names: ["GRITS", "hone"] },
  ]);
});
