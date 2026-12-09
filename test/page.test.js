import assert from "node:assert/strict";
import { test } from "node:test";
import { outputOf, parsePage, pathOf, sectionOf } from "../scripts/lib/page.js";

test("a page takes its title and description from the comment lines", () => {
  const page = parsePage(
    "<!-- title: Hello -->\n<!-- description: A page. -->\n<h1>Hi</h1>\n",
    "a.html",
  );
  assert.equal(page.title, "Hello");
  assert.equal(page.description, "A page.");
  assert.equal(page.body, "<h1>Hi</h1>");
});

test("a page without a title is refused", () => {
  assert.throws(() => parsePage("<h1>Hi</h1>", "a.html"), /a\.html/);
});

test("files map to the addresses they are served at", () => {
  assert.equal(pathOf("index.html"), "/");
  assert.equal(pathOf("steam/index.html"), "/steam/");
  assert.equal(pathOf("steam/api.html"), "/steam/api/");
  assert.equal(pathOf("404.html"), "/404.html");
});

test("addresses map to the files written", () => {
  assert.equal(outputOf("/"), "index.html");
  assert.equal(outputOf("/steam/api/"), "steam/api/index.html");
  assert.equal(outputOf("/404.html"), "404.html");
});

test("the section is the first segment of the address", () => {
  assert.equal(sectionOf("/"), "");
  assert.equal(sectionOf("/steam/api/"), "steam");
  assert.equal(sectionOf("/404.html"), "404");
});
