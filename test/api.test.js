import assert from "node:assert/strict";
import { test } from "node:test";
import { renderApi, renderSymbol } from "../scripts/lib/api.js";
import { inline, slug } from "../scripts/lib/text.js";

test("a symbol renders its heading, declaration, description and fields", () => {
  const html = renderSymbol({
    name: "makeThing",
    declaration: "function makeThing(a: Array<string>): Thing",
    description: "Makes a `Thing`.",
    fields: [{ name: "a", type: "string", description: "The `a`." }],
  });
  assert.match(html, /<h3 id="makething"><code>makeThing<\/code><\/h3>/);
  assert.match(html, /Array&lt;string&gt;/);
  assert.match(html, /<p>Makes a <code>Thing<\/code>.<\/p>/);
  assert.match(html, /<th>Name<\/th>/);
});

test("a symbol without fields has no table", () => {
  const html = renderSymbol({ name: "T", declaration: "type T = 1", description: "One." });
  assert.doesNotMatch(html, /<table>/);
});

test("an entry renders its parts and groups", () => {
  const html = renderApi({
    parts: [
      { title: "Readers", symbols: [{ name: "a", declaration: "d", description: "x" }] },
      { title: "More", groups: [{ title: "Group one", names: ["x", "y"] }] },
    ],
  });
  assert.match(html, /<h2 id="readers">Readers<\/h2>/);
  assert.match(html, /<h3 id="group-one">Group one<\/h3>/);
  assert.match(html, /<code>x<\/code> <code>y<\/code>/);
});

test("text helpers escape and build anchors", () => {
  assert.equal(inline("a <b> `c`"), "a &lt;b&gt; <code>c</code>");
  assert.equal(slug("Engine entry"), "engine-entry");
});
