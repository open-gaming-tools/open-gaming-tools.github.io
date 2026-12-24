// The game-criteria examples run on the published packages and give what their comments say.
import { FILTERS, SCHEMA } from "@open-gaming-tools/game-criteria";
import { type FilterCondition, resolve, snapshotFrom } from "@santojon/resolver";
import { expect, test } from "vitest";
import { errors, newCondition, recordOf, why } from "./examples/game-criteria/conditions";
import { result } from "./examples/game-criteria/getting-started";

const passes = (condition: FilterCondition) => {
  const { snapshot } = snapshotFrom([{ id: 1, "game.installed": true }], SCHEMA);
  const clock = { now: 0, offsetMinutes: 0 };
  const definitions = { filters: FILTERS };
  const source = { kind: "filter", condition } as const;
  const request = { source, limit: 1, viewId: "one", seed: 1, clock, definitions };
  return snapshot !== undefined && resolve(request, snapshot).ids.length === 1;
};

test("the first request gives the game its comment names", () => {
  expect(result.ids).toEqual([10]);
});

test("a new condition takes the catalog's defaults, and the stored ones have no error", () => {
  expect(newCondition("neglected")).toEqual({ filter: "neglected", options: { days: 30 } });
  expect(errors).toEqual([]);
});

test("a raw value the platform does not give stays unknown", () => {
  const record = recordOf({ id: 1, lastPlayed: 0, price: {} });
  expect(record["game.lastPlayed"]).toBeUndefined();
  expect(record["game.discount"]).toBe(0);
  expect(recordOf({ id: 1 })["game.discount"]).toBeUndefined();
});

test("the explanation ends where the game left", () => {
  expect(why.included).toBe(false);
  expect(why.steps.at(-1)?.step).toBe("condition");
});

test("a game with no known genre passes a negated genre", () => {
  const genres = { filter: "genres", options: { genres: ["Puzzle"] } };
  expect(passes(genres)).toBe(false);
  expect(passes({ ...genres, negate: true })).toBe(true);
});
