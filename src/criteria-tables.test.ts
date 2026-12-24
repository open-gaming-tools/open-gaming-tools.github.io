import { FIELDS, FILTERS } from "@open-gaming-tools/game-criteria";
import { expect, test } from "vitest";
import { familyTables, optionText, sortRows, typeText } from "./criteria-tables";

const families = familyTables();

test("every field and filter type is in one family", () => {
  expect(families.flatMap(({ fields }) => fields)).toHaveLength(FIELDS.length);
  const types = families.flatMap(({ filters }) => filters.map(({ type }) => type));
  expect(types.sort()).toEqual(Object.keys(FILTERS).sort());
});

test("a type says its unit, and an enum its values", () => {
  const typeOf = (id: string) => FIELDS.filter((field) => field.id === id).map(typeText)[0];
  expect(typeOf("game.sizeOnDisk")).toBe("number, MiB");
  expect(typeOf("game.vr")).toBe("one of none, supported, only");
  expect(typeOf("game.name")).toBe("string");
});

test("an option says what it takes and its default", () => {
  expect(optionText({ name: "days", kind: "number", unit: "days", default: 30 })).toBe(
    "number; days; default 30",
  );
  expect(optionText({ name: "min", kind: "number", min: 0, max: 100 })).toBe("number; 0 to 100");
  expect(optionText({ name: "text", kind: "text", default: "" })).toBe("text");
});

test("a sort key says what it orders by", () => {
  const partsOf = (key: string) => sortRows().find((row) => row.key === key)?.parts;
  expect(partsOf("price_low")).toEqual(["game.price, lowest first", "game.sortName, lowest first"]);
  expect(partsOf("closest_to_completion")?.[0]).toBe(
    "the games a test of game.achievementPercent passes, first",
  );
});
