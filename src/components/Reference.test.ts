import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import ApiSymbol from "./ApiSymbol.astro";
import Changes from "./Changes.astro";
import Reference from "./Reference.astro";

const container = await AstroContainer.create();

test("a symbol renders its heading, declaration, description and fields", async () => {
  const symbol = {
    name: "makeThing",
    kind: "function",
    declaration: "function makeThing(a: Array<string>): Thing",
    description: ["Makes a `Thing`."],
    examples: ["makeThing(1 < 2);"],
    category: undefined,
    fields: [{ name: "a", type: "string", description: "The `a`." }],
  };
  const html = await container.renderToString(ApiSymbol, { props: { symbol } });
  expect(html).toMatch(/<h3 id="makething"><code>makeThing<\/code><\/h3>/);
  expect(html).toMatch(/Array&lt;string&gt;/);
  expect(html).toMatch(/<p>Makes a <code>Thing<\/code>.<\/p>/);
  expect(html).toMatch(/<th>Name<\/th>/);
  expect(html).toMatch(/<pre><code>makeThing\(1 &lt; 2\);<\/code><\/pre>/);
});

test("the reference of an installed package carries the anchors its readers link to", async () => {
  const html = await container.renderToString(Reference, {
    props: { of: "@open-gaming-tools/steam" },
  });
  expect(html).toMatch(/<h2 id="functions">Functions<\/h2>/);
  expect(html).toMatch(/<h3 id="createclientui">/);
});

test("an entry's names come apart, each as code", async () => {
  const html = await container.renderToString(Reference, {
    props: { of: "@open-gaming-tools/steam/engine", names: true },
  });
  expect(html).toMatch(/<code>RELIED_PROPS<\/code>/);
  expect(html).toMatch(/<p class="names"><code>[^<]+<\/code> <code>/);
});

test("each release of the changelog has its own anchor and date", async () => {
  const html = await container.renderToString(Changes, {
    props: { of: "@open-gaming-tools/steam" },
  });
  expect(html).toMatch(/<h2 id="0-1-0">0\.1\.0<\/h2>/);
  expect(html).toMatch(/<time datetime="\d{4}-\d{2}-\d{2}">/);
});
