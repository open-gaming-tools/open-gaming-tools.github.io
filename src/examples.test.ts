// The examples that need no client run on the published packages and give what their comments say.
import { FILTERS, SCHEMA } from "@open-gaming-tools/game-criteria";
import { type FilterCondition, resolve, snapshotFrom } from "@santojon/resolver";
import { expect, test } from "vitest";
import { errors, newCondition, recordOf, why } from "./examples/game-criteria/conditions";
import { result } from "./examples/game-criteria/getting-started";
import { game, identities, index, played } from "./examples/game-identity/getting-started";
import { chosen } from "./examples/game-progress/getting-started";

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

test("two groups that share an id are one game, and its play adds up", () => {
  expect(identities.map((identity) => identity.key)).toEqual(["shortcut:2789567361"]);
  expect(index.of({ store: "steam", id: "620" }).refs).toHaveLength(1);
  expect(game?.origins.map((origin) => origin.source)).toEqual(["saves manifest", "shortcuts"]);
  expect(played).toBe(1945);
});

test("the achievements to show start with the last unlocked, a hidden one last", () => {
  expect(chosen.marks.map((mark) => mark.id)).toEqual(["falsehood", "charmed", "secret"]);
  expect(chosen.marks[1]?.progress).toBe(0.8);
});
