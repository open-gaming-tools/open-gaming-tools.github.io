import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import Page from "./Page.astro";

async function render(path: string, props: { title: string; description?: string }) {
  const container = await AstroContainer.create();
  return container.renderToString(Page, {
    props,
    request: new Request(`https://example.com${path}`),
    slots: { default: "<p>Body</p>" },
  });
}

test("a section page has the side navigation and marks the current page", async () => {
  const html = await render("/steam/concepts/", { title: "Concepts" });
  expect(html).toMatch(/class="side"/);
  expect(html).toMatch(/<a href="\/steam\/concepts\/" aria-current="page">Concepts<\/a>/);
  expect(html).toMatch(/<a href="\/steam\/" aria-current="page">steam<\/a>/);
  expect(html).toMatch(/<title>Concepts · Open Gaming Tools<\/title>/);
});

test("the home page has no side navigation and the bare site name as its title", async () => {
  const html = await render("/", { title: "Open Gaming Tools" });
  expect(html).not.toMatch(/class="side"/);
  expect(html).toMatch(/<title>Open Gaming Tools<\/title>/);
});

test("the keyboard reaches the content first", async () => {
  const html = await render("/steam/", { title: "steam" });
  expect(html).toMatch(/<body>\s*<a class="skip" href="#content">/);
  expect(html).toMatch(/<main id="content">/);
});

test("every page carries the trademark notice", async () => {
  const html = await render("/404.html", { title: "Page not found" });
  expect(html).toMatch(/Not affiliated with or endorsed by Valve Corporation\./);
  expect(html).toMatch(/trademarks of\s+Valve Corporation in the U\.S\. and\/or other countries\./);
});

test("the description and the title are escaped", async () => {
  const html = await render("/steam/", { title: "A <b>", description: 'say "hi"' });
  expect(html).toMatch(/A &lt;b&gt;/);
  expect(html).toMatch(/content="say &quot;hi&quot;"/);
});
