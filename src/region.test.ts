import { expect, test } from "vitest";
import { regionOf } from "./region";

const source = [
  "// #region install",
  'import { a } from "a";',
  "// #endregion",
  "",
  "// #region use",
  "a();",
  "",
  "a();",
  "// #endregion",
].join("\n");

test("a region is the lines between its markers", () => {
  expect(regionOf(source, "install")).toBe('import { a } from "a";');
  expect(regionOf(source, "use")).toBe("a();\n\na();");
});

test("a region that is not there is refused", () => {
  expect(() => regionOf(source, "missing")).toThrow(/No example "missing"/);
});
