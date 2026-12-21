// Turns Wikidata's answer about games into the catalog's fields, each value with its origin, and
// adds a simulated personal library on top. Wikidata's data is CC0; what no public source holds
// (installed, playtime, achievements, prices) is simulated from a seed, so every build gives the
// same library. The script in scripts/wikidata-games.ts fetches the answer and writes the file.
import type { FieldValue } from "@santojon/resolver";
import type { Game, Origin } from "./datasets";

/** One row of the SPARQL answer, as the query in QUERY names its variables. */
export interface Row {
  readonly item: string;
  readonly appid: string;
  readonly label: string;
  readonly released?: string;
  readonly genres?: string;
  readonly developers?: string;
  readonly publishers?: string;
  readonly modes?: string;
  readonly franchise?: string;
}

/** The game modes Wikidata names, by English label, as the catalog's play modes. */
const MODES: Readonly<Record<string, string>> = {
  "single-player video game": "single",
  "multiplayer video game": "multi",
  "cooperative video game": "coop",
  "online multiplayer": "online",
  "local multiplayer": "local",
  "split-screen multiplayer": "local",
};

const SEP = "|";
// Sorted, since the query service joins a group's values in no fixed order.
const listOf = (joined: string | undefined) =>
  [...new Set((joined ?? "").split(SEP).filter((part) => part.trim() !== ""))].sort();

type Cells = Array<readonly [string, FieldValue | undefined, Origin]>;

function publicCells(row: Row): Cells {
  const modes = [...new Set(listOf(row.modes).flatMap((m) => MODES[m] ?? []))].sort();
  const released = row.released ? Date.parse(row.released) : undefined;
  return [
    ["game.appId", Number(row.appid), "real"],
    ["game.name", row.label, "real"],
    ["game.sortName", row.label, "derived"],
    ["game.kind", "game", "derived"],
    ["game.releaseDate", Number.isNaN(released) ? undefined : released, "real"],
    ["game.genres", listOf(row.genres), "real"],
    ["game.developers", listOf(row.developers), "real"],
    ["game.publishers", listOf(row.publishers), "real"],
    ["game.playModes", modes, "derived"],
    ["game.franchise", row.franchise, "real"],
  ];
}

const qNumber = (item: string) => Number(item.replace(/^.*\/Q/, ""));

/**
 * One row per app id. When several Wikidata items carry the same app id (a game and its edition),
 * the oldest item, the lowest Q number, stays; the others are named in `dropped`.
 */
export function onePerApp(rows: readonly Row[]): { rows: Row[]; dropped: string[] } {
  const kept = new Map<string, Row>();
  const dropped: string[] = [];
  const sorted = [...rows].sort((a, b) => qNumber(a.item) - qNumber(b.item));
  for (const row of sorted) {
    if (kept.has(row.appid)) dropped.push(row.item);
    else kept.set(row.appid, row);
  }
  return { rows: rows.filter((r) => kept.get(r.appid) === r), dropped };
}

/** A small seeded generator (mulberry32), so a game's simulated values never change. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const DAY_MS = 86_400_000;
const RATINGS = ["verified", "verified", "playable", "unsupported", "unknown"];
const CONTROLLER = ["full", "full", "partial", "none"];

const when = <T>(yes: boolean, value: () => T) => (yes ? value() : undefined);

// The draws come in a fixed order, so a game's values only change when this code does.
function playCells(r: () => number, now: number): Cells {
  const played = r() < 0.8;
  return [
    ["game.playtime", when(played, () => Math.floor(r() * 6000)) ?? 0, "simulated"],
    ["game.lastPlayed", when(played, () => now - Math.floor(r() * 400) * DAY_MS), "simulated"],
    ["game.achievementPercent", when(played, () => Math.floor(r() * 101)), "simulated"],
  ];
}

function diskCells(r: () => number, installed: boolean): Cells {
  const storage = ["internal", "external"];
  return [
    ["game.installed", installed, "simulated"],
    ["game.sizeOnDisk", when(installed, () => Math.round(500 + r() * 90_000)), "simulated"],
    ["game.storage", when(installed, () => storage[Math.floor(r() * 2)]), "simulated"],
  ];
}

function priceCells(r: () => number): Cells {
  const discount = r() < 0.3 ? 10 * Math.ceil(r() * 8) : 0;
  const price = Math.ceil(5 + r() * 55);
  return [
    ["game.originalPrice", price, "simulated"],
    ["game.discount", discount, "simulated"],
    ["game.price", Math.round(price * (1 - discount / 100)), "simulated"],
  ];
}

function libraryCells(appId: number, now: number): Cells {
  const r = seeded(appId);
  const pick = <T>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  return [
    ["game.inLibrary", true, "simulated"],
    ["game.favorite", r() < 0.15, "simulated"],
    ["game.hidden", false, "simulated"],
    ["game.added", now - Math.floor(200 + r() * 2000) * DAY_MS, "simulated"],
    ...diskCells(r, r() < 0.55),
    ...playCells(r, now),
    ["game.deckCompatibility", pick(RATINGS), "simulated"],
    ["game.controllerSupport", pick(CONTROLLER), "simulated"],
    ...priceCells(r),
  ];
}

const known = (cells: Cells) =>
  cells.filter(([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0));

/** A row as a game: the public values first, the simulated library after; empty ones left out. */
export function gameOf(row: Row, now: number): Game {
  const cells = known([...publicCells(row), ...libraryCells(Number(row.appid), now)]);
  return {
    id: Number(row.appid),
    values: Object.fromEntries(cells.map(([field, value]) => [field, value])),
    origins: Object.fromEntries(cells.map(([field, , origin]) => [field, origin])),
  };
}

// A label in English, else in "mul", the label Wikidata now keeps for every language at once.
const labelled = (subject: string, name: string) =>
  `OPTIONAL { ${subject} rdfs:label ?${name}En . FILTER(LANG(?${name}En) = "en") }
    OPTIONAL { ${subject} rdfs:label ?${name}Mul . FILTER(LANG(?${name}Mul) = "mul") }
    BIND(COALESCE(?${name}En, ?${name}Mul) AS ?${name})`;

const listed = (property: string, name: string) =>
  `OPTIONAL {
    ?item wdt:${property} ?${name}Item .
    ${labelled(`?${name}Item`, name)}
  }`;

/** The query, kept with the data so anyone can run it again on the Wikidata Query Service. */
export const QUERY = `SELECT ?item ?appid (SAMPLE(?name) AS ?label) (MIN(?pub) AS ?released)
  (GROUP_CONCAT(DISTINCT ?genre; separator="|") AS ?genres)
  (GROUP_CONCAT(DISTINCT ?developer; separator="|") AS ?developers)
  (GROUP_CONCAT(DISTINCT ?publisher; separator="|") AS ?publishers)
  (GROUP_CONCAT(DISTINCT ?mode; separator="|") AS ?modes)
  (SAMPLE(?series) AS ?franchise)
WHERE {
  VALUES ?appid { APP_IDS }
  ?item wdt:P1733 ?appid ; wdt:P31/wdt:P279* wd:Q7889 .
  ${labelled("?item", "name")}
  OPTIONAL { ?item wdt:P577 ?pub . }
  ${listed("P136", "genre")}
  ${listed("P178", "developer")}
  ${listed("P123", "publisher")}
  ${listed("P404", "mode")}
  ${listed("P8345", "series")}
}
GROUP BY ?item ?appid
ORDER BY xsd:integer(?appid)`;
