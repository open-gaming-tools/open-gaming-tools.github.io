import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { changeLine, releasesOf } from "./changes";

const changelog = readFileSync(new URL("fixtures/tools/CHANGELOG.md", import.meta.url), "utf8");

test("the releases come with their date and changes, newest first", () => {
  expect(releasesOf(changelog)).toEqual([
    {
      version: "1.2.0",
      date: "2026-12-01",
      changes: [
        "**Breaking:** Rename `size` to `Size` ([#4](https://github.com/example/tools/pull/4))",
        "Weigh a tool",
      ],
    },
    { version: "1.1.0", date: "2026-11-20", changes: ["Make tools <fast>"] },
  ]);
});

test("a change keeps its code, emphasis and links, and nothing else as markup", () => {
  expect(changeLine("**Breaking:** `a` [#4](https://x.test/4) <b>")).toBe(
    '<strong>Breaking:</strong> <code>a</code> <a href="https://x.test/4">#4</a> &lt;b&gt;',
  );
});
