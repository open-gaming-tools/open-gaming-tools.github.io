import { SCHEMA } from "@open-gaming-tools/game-criteria";
import { snapshotFrom } from "@santojon/resolver";
import { expect, test } from "vitest";
import { gameOf, onePerApp, QUERY, type Row, seeded } from "./wikidata";

// A row in the shape the query gives; made up for the test, not read from Wikidata.
const ROW: Row = {
  item: "http://www.wikidata.org/entity/Q1",
  appid: "123",
  label: "Example Game",
  released: "2020-05-01T00:00:00Z",
  genres: "puzzle video game|platform game",
  developers: "Example Studio",
  publishers: "",
  modes: "single-player video game|cooperative video game|unheard-of mode",
};
const NOW = Date.UTC(2026, 11, 21, 12);

test("the public values are real or derived, the library simulated", () => {
  const game = gameOf(ROW, NOW);
  expect(game.values["game.name"]).toBe("Example Game");
  expect(game.origins["game.name"]).toBe("real");
  expect(game.values["game.releaseDate"]).toBe(Date.parse("2020-05-01T00:00:00Z"));
  expect(game.values["game.genres"]).toEqual(["platform game", "puzzle video game"]);
  expect(game.values["game.playModes"]).toEqual(["coop", "single"]);
  expect(game.origins["game.playModes"]).toBe("derived");
  expect(game.origins["game.installed"]).toBe("simulated");
});

test("a value the source lacks gets no cell", () => {
  const game = gameOf(ROW, NOW);
  expect("game.publishers" in game.values).toBe(false);
  expect("game.franchise" in game.values).toBe(false);
  expect(Object.keys(game.origins).sort()).toEqual(Object.keys(game.values).sort());
});

test("the simulated library is the same on every run and fits the schema", () => {
  expect(gameOf(ROW, NOW)).toEqual(gameOf(ROW, NOW));
  expect(seeded(5)()).toBe(seeded(5)());
  const { snapshot, diagnostics } = snapshotFrom([{ id: 123, ...gameOf(ROW, NOW).values }], SCHEMA);
  expect(diagnostics).toEqual([]);
  expect(snapshot).toBeDefined();
});

test("the query keeps a place for the app ids", () => {
  expect(QUERY).toContain("VALUES ?appid { APP_IDS }");
});

test("an app id two items carry keeps the older item", () => {
  const edition = {
    ...ROW,
    item: "http://www.wikidata.org/entity/Q20",
    label: "Example Game: Deluxe",
  };
  const other = { ...ROW, appid: "456", item: "http://www.wikidata.org/entity/Q5" };
  const { rows, dropped } = onePerApp([edition, other, ROW]);
  expect(rows.map((r) => r.item)).toEqual([other.item, ROW.item]);
  expect(dropped).toEqual([edition.item]);
});
