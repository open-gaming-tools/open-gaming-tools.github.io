import { FILTERS, OPTIONS } from "@open-gaming-tools/game-criteria";
import { CONTRACT } from "@open-gaming-tools/game-criteria/contract";
import { describe, expect, test } from "vitest";
import { checkContract, familyOfFilter, fieldsRead } from "./catalog";
import { CONTRACT_LIBRARY, DATASETS, fieldsNeverKnown } from "./datasets";
import { initialsOf, valueText } from "./format";
import {
  codeOf,
  defaultsOf,
  EMPTY_QUERY,
  explainGame,
  optionValue,
  run,
  withOption,
} from "./model";
import { PRESETS } from "./presets";

describe("the catalog as the page reads it", () => {
  test("every contract case gives the package's ids", () => {
    const report = checkContract();
    expect(report.filters.failed).toEqual([]);
    expect(report.sorts.failed).toEqual([]);
    expect(report.filters.total).toBe(CONTRACT.filters.length);
  });

  test("every filter type falls in a family", () => {
    expect(Object.keys(FILTERS).filter((t) => familyOfFilter(t) === undefined)).toEqual([]);
  });

  test("the fields a definition reads come in its order", () => {
    const definition = { all: [{ field: "game.b" }, { field: "game.a" }, { field: "game.b" }] };
    expect(fieldsRead(definition)).toEqual(["game.b", "game.a"]);
  });
});

describe("the datasets", () => {
  test("say where every value comes from", () => {
    for (const d of DATASETS) {
      for (const g of d.games) {
        expect(Object.keys(g.origins).sort()).toEqual(Object.keys(g.values).sort());
      }
    }
  });

  test("each builds a snapshot, and every example names only the catalog's ids over it", () => {
    for (const d of DATASETS) {
      for (const p of PRESETS) expect(run(p.query, d).result.absent).toEqual([]);
    }
  });

  test("the contract library gives every field to some game", () => {
    expect(fieldsNeverKnown(CONTRACT_LIBRARY)).toEqual([]);
  });
});

describe("a query", () => {
  test("with no condition gives every game in name order", () => {
    const { result } = run(EMPTY_QUERY, CONTRACT_LIBRARY);
    expect(result.ids).toEqual(CONTRACT.sorts.find((c) => c.name === "alphabetical")?.ids);
  });

  test.each(PRESETS.map((p) => [p.id, p] as const))(
    "the %s example names only the catalog's ids and passes games",
    (_, p) => {
      const { result } = run(p.query, CONTRACT_LIBRARY);
      expect(result.absent).toEqual([]);
      expect(result.ids.length).toBeGreaterThan(0);
    },
  );

  test("explains a game left out by the condition that failed", () => {
    const query = { ...EMPTY_QUERY, conditions: [{ filter: "favorites" }] };
    const out = CONTRACT.games.find((g) => g.values["game.favorite"] !== true);
    const e = explainGame(query, CONTRACT_LIBRARY, out?.id ?? 0);
    expect(e.included).toBe(false);
    expect(e.steps.some((s) => !s.kept)).toBe(true);
  });
});

describe("options", () => {
  const option = (type: string, name: string) => {
    const found = OPTIONS[type]?.find((o) => o.name === name);
    if (!found) throw new Error(`${type}.${name}`);
    return found;
  };

  test("read in the kind the definition reads", () => {
    expect(optionValue(option("neglected", "days"), "14")).toBe(14);
    expect(optionValue(option("neglected", "days"), "")).toBeUndefined();
    expect(optionValue(option("appIdList", "appIds"), "1, 2,")).toEqual([1, 2]);
    expect(optionValue(option("genres", "genres"), "RPG, Puzzle")).toEqual(["RPG", "Puzzle"]);
    expect(optionValue(option("controllerSupport", "min"), "2")).toBe(2);
    expect(optionValue(option("reviewScore", "op"), "<=")).toBe("<=");
  });

  test("start at their defaults and leave the condition when blank", () => {
    expect(defaultsOf("neglected")).toEqual({ days: 30 });
    const c = withOption({ filter: "neglected", options: { days: 30 } }, "days", undefined);
    expect(c.options).toEqual({});
  });
});

test("the code holds the request without the catalog's definitions", () => {
  const { request } = run(PRESETS[0]?.query ?? EMPTY_QUERY, CONTRACT_LIBRARY);
  const code = codeOf(request);
  expect(code).toContain('"filter": "installed"');
  expect(code).toContain("definitions: { filters: FILTERS, sorts: SORTS }");
  expect(code).not.toContain('"definitions"');
});

test("values are written in their units and unknown is said", () => {
  expect(valueText("game.playtime", 90)).toBe("1.5 h");
  expect(valueText("game.sizeOnDisk", 2048)).toBe("2.0 GiB");
  expect(valueText("game.releaseDate", Date.parse("2024-11-20T00:00:00Z"))).toBe("2024-11-20");
  expect(valueText("game.genres", undefined)).toBe("not known");
  expect(initialsOf("Aurora Drift: the game")).toBe("AD");
});
