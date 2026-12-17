import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { exportsOf, namesOf, partsOf } from "./types";

const types = (file: string) =>
  fileURLToPath(new URL(`fixtures/tools/types/${file}`, import.meta.url));
const symbols = exportsOf(types("index.d.ts"));
const named = (name: string) => symbols.find((symbol) => symbol.name === name);

test("every export is read, aliases of a chunk included, in alphabetical order", () => {
  expect(symbols.map((symbol) => symbol.name)).toEqual([
    "makeTool",
    "NAMES",
    "Size",
    "Tool",
    "ToolName",
    "weigh",
  ]);
});

test("a function has its declaration, its paragraphs and its examples", () => {
  expect(named("makeTool")).toMatchObject({
    kind: "function",
    declaration: "function makeTool(name: ToolName): Tool",
    description: ["Makes a tool; see `Tool.swing`.", "Nothing is made twice."],
    examples: ['const saw = makeTool("saw");'],
  });
});

test("a constant holding a function reads as a function", () => {
  expect(named("weigh")).toMatchObject({
    kind: "function",
    declaration: "function weigh(tool: Tool): number",
  });
  expect(named("NAMES")?.declaration).toBe("const NAMES: readonly ToolName[]");
});

test("an interface lists its fields, methods and since notes", () => {
  const tool = named("Tool");
  expect(tool?.declaration).toBe("interface Tool");
  expect(tool?.fields).toEqual([
    { name: "name", type: "ToolName", description: "Its name." },
    { name: "weight?", type: "number", description: "Its weight, in grams. Since 1.1.0." },
    { name: "swing(times, hard)", type: "void", description: "Swings it." },
  ]);
});

test("a long union has one member per line", () => {
  expect(named("Size")?.declaration).toMatch(/^type Size =\n {2}\| "extra-small"\n/);
  expect(named("ToolName")?.declaration).toBe('type ToolName = "hammer" | "saw"');
});

test("the parts go by kind, headed by the entry", () => {
  expect(partsOf(symbols).map((part) => part.title)).toEqual([
    "Functions",
    "Constants",
    "Interfaces",
    "Types",
  ]);
  expect(namesOf(exportsOf(types("extra.d.ts")), "extra")).toEqual([
    { title: "Extra constants", names: ["DEFAULT"] },
  ]);
});

test("an entry whose every export has a category goes by category", () => {
  const kit = exportsOf(types("kit.d.ts"));
  expect(kit.find((symbol) => symbol.name === "hone")?.description[0]).toBe("Sharpens a blade.");
  expect(namesOf(kit, "kit")).toEqual([
    { id: "kit-blades", title: "Blades", names: ["type Blade"] },
    { id: "kit-sharpening", title: "Sharpening", names: ["GRITS", "hone"] },
  ]);
});
