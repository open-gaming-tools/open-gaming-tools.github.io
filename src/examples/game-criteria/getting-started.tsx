// #region first-request
import { resolve, snapshotFrom } from "@santojon/resolver";
import { FILTERS, knownTime, SCHEMA, SORTS } from "@open-gaming-tools/game-criteria";

// A last-played time of 0 means never.
const games = [
  { id: 10, installed: true, lastPlayed: Date.parse("2026-03-02T20:00:00Z"), playtime: 600 },
  { id: 20, installed: true, lastPlayed: Date.parse("2026-11-28T21:00:00Z"), playtime: 90 },
  { id: 30, installed: true, lastPlayed: 0, playtime: 0 },
  { id: 40, installed: false, lastPlayed: Date.parse("2025-07-14T18:00:00Z"), playtime: 1200 },
];

const { snapshot, diagnostics } = snapshotFrom(
  games.map((game) => ({
    id: game.id,
    "game.installed": game.installed,
    "game.lastPlayed": knownTime(game.lastPlayed),
    "game.playtime": game.playtime,
  })),
  SCHEMA,
);
if (!snapshot) throw new Error(JSON.stringify(diagnostics));

// Installed games not played for a month, the most played first.
const result = resolve(
  {
    source: {
      kind: "filter",
      condition: {
        match: "all",
        conditions: [{ filter: "installed" }, { filter: "neglected", options: { days: 30 } }],
      },
    },
    sort: { keys: "playtime" },
    limit: 20,
    viewId: "backlog",
    seed: 1,
    clock: { now: Date.parse("2026-12-01T12:00:00Z"), offsetMinutes: 0 },
    definitions: { filters: FILTERS, sorts: SORTS },
  },
  snapshot,
);

result.ids; // [10]
// #endregion

// #region contract
import { CONTRACT } from "@open-gaming-tools/game-criteria/contract";

for (const filter of CONTRACT.filters) {
  // Resolve filter.condition over CONTRACT.games and CONTRACT.clock; expect filter.ids.
}
// #endregion

export { result };
