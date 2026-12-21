import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { domainsOf } from "./capabilities";
import { exportsOf } from "./types";

const types = fileURLToPath(new URL("fixtures/tools/types/capabilities.d.ts", import.meta.url));
const symbols = exportsOf(types);
const domains = domainsOf(symbols, { Workshop: ["createBench"], Light: ["createLamp"] });

test("the capabilities are the create functions, in the domains given", () => {
  expect(domains.map((domain) => domain.title)).toEqual(["Workshop", "Light"]);
  expect(domains.flatMap((domain) => domain.capabilities.map((each) => each.name))).toEqual([
    "createBench",
    "createLamp",
  ]);
});

test("a capability says only what the package shows", () => {
  expect(domains[0]?.capabilities[0]).toEqual({
    name: "createBench",
    summary: "Makes a reader of the bench.",
    since: "0.2.0",
    maturity: "published",
    example: true,
    anchor: "createbench",
  });
  expect(domains[1]?.capabilities[0]?.since).toBeUndefined();
});

test("a reader in no domain, or a domain that names a missing one, fails the build", () => {
  expect(() => domainsOf(symbols, { Workshop: ["createBench"] })).toThrow(
    "in no domain: createLamp",
  );
  expect(() =>
    domainsOf(symbols, { Workshop: ["createBench", "createSaw"], Light: ["createLamp"] }),
  ).toThrow("not exported: createSaw");
});
