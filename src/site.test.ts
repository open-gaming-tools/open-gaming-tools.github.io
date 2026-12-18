import { expect, test } from "vitest";
import { isActive, NAV, sectionOf, titleOf } from "./site";

test("the section is the first segment of the path", () => {
  expect(sectionOf("/")).toBe("");
  expect(sectionOf("/steam/api/")).toBe("steam");
  expect(sectionOf("/404.html")).toBe("404");
});

test("the top link of the page's section is the active one", () => {
  const active = (section: string) => NAV.filter((link) => isActive(link, section));
  expect(active("steam").map((link) => link.title)).toEqual(["steam"]);
  expect(active("").map((link) => link.title)).toEqual(["Home"]);
  expect(active("404")).toEqual([]);
});

test("the home page takes the bare site name as its title", () => {
  expect(titleOf("Open Gaming Tools", "/")).toBe("Open Gaming Tools");
  expect(titleOf("Concepts", "/steam/concepts/")).toBe("Concepts · Open Gaming Tools");
});
