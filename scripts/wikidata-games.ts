// Fetches the games' public metadata from Wikidata (CC0) and writes the playground's catalog with
// a simulated library on top: node scripts/wikidata-games.ts. Run it again to refresh the data;
// the file it writes is committed, so the site never fetches at build or in the reader's browser.
// Node reads HTTPS_PROXY only with NODE_USE_ENV_PROXY=1, where a proxy is needed.
import { writeFileSync } from "node:fs";
import { gameOf, onePerApp, QUERY, type Row } from "../src/criteria-playground/wikidata.ts";

// Well-known games on Steam, by app id. A game Wikidata lacks is left out of the file.
const APP_IDS = [
  70, 220, 400, 440, 570, 620, 8930, 105600, 239140, 250900, 252950, 257850, 268910, 271590, 281990,
  289070, 292030, 322330, 367520, 374320, 377160, 387290, 391540, 412020, 413150, 427520, 435150,
  489830, 504230, 526870, 546560, 548430, 588650, 632360, 646570, 753640, 814380, 892970, 945360,
  1057090, 1086940, 1091500, 1145360, 1174180, 1245620, 1593500, 1794680, 1868140, 1966720, 2379780,
];

const ENDPOINT = "https://query.wikidata.org/sparql";
const query = QUERY.replace("APP_IDS", APP_IDS.map((id) => `"${id}"`).join(" "));

type Binding = Record<string, { value: string } | undefined>;

const rowOf = (b: Binding): Row => ({
  item: b.item?.value ?? "",
  appid: b.appid?.value ?? "",
  label: b.label?.value ?? "",
  released: b.released?.value,
  genres: b.genres?.value,
  developers: b.developers?.value,
  publishers: b.publishers?.value,
  modes: b.modes?.value,
  franchise: b.franchise?.value,
});

const response = await fetch(`${ENDPOINT}?query=${encodeURIComponent(query)}`, {
  headers: { accept: "application/sparql-results+json", "user-agent": "fixture-builder/0.1" },
});
if (!response.ok) throw new Error(`Wikidata answered ${response.status}`);
const answer = (await response.json()) as { results: { bindings: Binding[] } };

const retrieved = new Date();
// Noon UTC of the day it was fetched: the clock the simulated times count back from.
const now = Date.UTC(
  retrieved.getUTCFullYear(),
  retrieved.getUTCMonth(),
  retrieved.getUTCDate(),
  12,
);
const { rows, dropped } = onePerApp(answer.results.bindings.map(rowOf));
const games = rows.map((row) => gameOf(row, now));

const dataset = {
  id: "wikidata",
  title: "Wikidata catalog with a simulated library",
  summary:
    "Names, Steam app ids, release dates, genres, developers, publishers, franchises and game " +
    "modes from Wikidata, as it was on the date below; the library on top (installed, playtime, " +
    "achievements, prices, Deck ratings) is simulated from each app id.",
  retrieved: retrieved.toISOString(),
  clock: { now, offsetMinutes: 0 },
  items: Object.fromEntries(rows.map((row) => [row.appid, row.item])),
  // Items that carry an app id another, older item already has.
  dropped,
  query,
  sources: [
    { name: "Wikidata", url: "https://www.wikidata.org/", license: "CC0 1.0" },
    {
      name: "Simulated library",
      url: "https://github.com/open-gaming-tools/open-gaming-tools.github.io/blob/main/src/criteria-playground/wikidata.ts",
      license: "MIT",
    },
  ],
  games,
};

const out = new URL("../src/criteria-playground/data/wikidata-games.json", import.meta.url);
writeFileSync(out, `${JSON.stringify(dataset, null, 2)}\n`);
console.log(`${games.length} of ${APP_IDS.length} games written to ${out.pathname}`);
