import { expect, test } from "vitest";
import { routeOf } from "./pages/sitemap.xml";

test("a page file's route is its address with a trailing slash", () => {
  expect(routeOf("./index.astro")).toBe("/");
  expect(routeOf("./steam/index.astro")).toBe("/steam/");
  expect(routeOf("./steam/api.astro")).toBe("/steam/api/");
});
