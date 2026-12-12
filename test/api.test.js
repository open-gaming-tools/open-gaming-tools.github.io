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

test("text helpers escape and build anchors", () => {
  assert.equal(inline("a <b> `c`"), "a &lt;b&gt; <code>c</code>");
  assert.equal(slug("Engine entry"), "engine-entry");
});

test("an entry renders its parts, with symbols or names alone", () => {
  const html = renderApi({
    parts: [
      {
        title: "Functions",
        symbols: [{ name: "a", declaration: "d", description: "x", examples: ["a(1 < 2);"] }],
      },
      { title: "Engine types", names: ["T", "U"] },
    ],
  });
  assert.match(html, /<h2 id="functions">Functions<\/h2>/);
  assert.match(html, /<pre><code>a\(1 &lt; 2\);<\/code><\/pre>/);
  assert.match(
    html,
    /<h2 id="engine-types">Engine types<\/h2>\n<p class="names"><code>T<\/code> <code>U<\/code><\/p>/,
  );
});
