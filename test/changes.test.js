import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { changeLine, releasesOf, renderChanges } from "../scripts/lib/changes.js";

const changelog = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "fixtures", "tools", "CHANGELOG.md"),
  "utf8",
);

test("the releases come with their date and changes, newest first", () => {
  assert.deepEqual(releasesOf(changelog), [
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
  assert.equal(
    changeLine("**Breaking:** `a` [#4](https://x.test/4) <b>"),
    '<strong>Breaking:</strong> <code>a</code> <a href="https://x.test/4">#4</a> &lt;b&gt;',
  );
});

test("each release has its own anchor", () => {
  const html = renderChanges(changelog);
  assert.match(html, /<h2 id="1-2-0">1\.2\.0<\/h2>\n<p><time datetime="2026-12-01">/);
  assert.match(html, /<li>Make tools &lt;fast&gt;<\/li>/);
});
