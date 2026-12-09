import assert from "node:assert/strict";
import { test } from "node:test";
import { layout } from "../scripts/lib/layout.js";

const site = {
  name: "Tools",
  repository: "https://example.com/org",
  nav: [
    { title: "Home", path: "/" },
    { title: "steam", path: "/steam/" },
  ],
  sections: { steam: [{ title: "Overview", path: "/steam/" }] },
};

test("a section page has the side navigation and marks the current page", () => {
  const html = layout(
    { title: "Overview", path: "/steam/", section: "steam", body: "<p>x</p>" },
    site,
  );
  assert.match(html, /class="side"/);
  assert.match(html, /<a href="\/steam\/" aria-current="page">Overview<\/a>/);
  assert.match(html, /<title>Overview · Tools<\/title>/);
});

test("the home page has no side navigation and the bare site name as its title", () => {
  const html = layout({ title: "Tools", path: "/", section: "", body: "<p>x</p>" }, site);
  assert.doesNotMatch(html, /class="side"/);
  assert.match(html, /<title>Tools<\/title>/);
});

test("every page carries the trademark notice", () => {
  const html = layout({ title: "T", path: "/x/", section: "x", body: "" }, site);
  assert.match(html, /Not affiliated with or endorsed by Valve Corporation\./);
  assert.match(html, /trademarks of Valve Corporation in the U\.S\. and\/or other countries\./);
});

test("the description and the title are escaped", () => {
  const html = layout(
    { title: "A <b>", description: 'say "hi"', path: "/x/", section: "x", body: "" },
    site,
  );
  assert.match(html, /A &lt;b&gt;/);
  assert.match(html, /content="say &quot;hi&quot;"/);
});
