// #region stored
import type { Condition, FilterCondition } from "@santojon/resolver";

// What a product keeps, as JSON: the filter type's id and its options.
const stored: FilterCondition[] = [
  { filter: "installed" },
  { filter: "playtimeRange", options: { minHours: 1, maxHours: 20 } },
  { filter: "genres", options: { genres: ["Puzzle"] }, negate: true },
];

const condition: Condition = { match: "all", conditions: stored };
// #endregion

// #region editor
import { FILTERS, OPTIONS, type StoredOption } from "@open-gaming-tools/game-criteria";

const types = Object.keys(FILTERS); // in the order to list them

/** A new condition of a type, with the defaults its definition reads. */
function newCondition(filter: string): FilterCondition {
  const defaults = (OPTIONS[filter] ?? []).flatMap((option) =>
    option.default === undefined ? [] : [[option.name, option.default] as const],
  );
  return { filter, options: Object.fromEntries(defaults) };
}

newCondition("neglected"); // { filter: "neglected", options: { days: 30 } }

/** Which control an option takes; its texts are yours. */
const controlOf = (option: StoredOption) =>
  option.kind === "choice" ? "select" : option.kind === "number" ? "number" : "text";
// #endregion

// #region validate
import { SCHEMA, SORTS } from "@open-gaming-tools/game-criteria";
import { type Request, validateRequest } from "@santojon/resolver";

const requestFor = (view: string, wanted: Condition, sort: string[]): Request => ({
  source: { kind: "filter", condition: wanted },
  sort: { keys: sort },
  limit: 50,
  viewId: view,
  seed: 1,
  clock: { now: Date.now(), offsetMinutes: -new Date().getTimezoneOffset() },
  definitions: { filters: FILTERS, sorts: SORTS },
});

const findings = validateRequest(requestFor("short", condition, ["playtime"]), SCHEMA);
const errors = findings.filter((finding) => finding.severity === "error"); // []
// #endregion

// #region raw
import {
  addedTime,
  discountOf,
  installedOf,
  kindOf,
  knownTime,
  ratingOf,
  sizeInMiB,
} from "@open-gaming-tools/game-criteria";

interface Listed {
  id: number;
  kind?: string;
  installed?: boolean;
  bytes?: number;
  lastPlayed?: number;
  purchased?: number;
  added?: number;
  deckRating?: string;
  price?: { discount?: number };
}

function recordOf(game: Listed) {
  const installed = installedOf(game.kind, game.installed, game.bytes);
  return {
    id: game.id,
    "game.installed": installed,
    "game.kind": kindOf(game.kind),
    "game.sizeOnDisk": sizeInMiB(game.bytes, installed),
    "game.lastPlayed": knownTime(game.lastPlayed), // 0 means never, so it is not known
    "game.added": addedTime(game.purchased, game.added),
    "game.deckCompatibility": ratingOf(game.deckRating),
    "game.discount": discountOf(game.price), // undefined without a price, 0 without a discount
  };
}
// #endregion

// #region explain
import { explain, snapshotFrom } from "@santojon/resolver";

const { snapshot } = snapshotFrom(
  [
    { id: 10, installed: true, kind: "game", bytes: 2 ** 30, lastPlayed: 0 },
    { id: 20, installed: false, kind: "game", lastPlayed: 1_700_000_000_000 },
  ].map(recordOf),
  SCHEMA,
);
if (!snapshot) throw new Error("The games do not build");

const why = explain(requestFor("why", { filter: "installed" }, ["alphabetical"]), snapshot, 20);
why.included; // false
why.steps.at(-1)?.step; // "condition"
// #endregion

export { controlOf, errors, newCondition, recordOf, types, why };
