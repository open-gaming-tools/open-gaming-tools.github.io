// The libraries the playground resolves over, each with where every value comes from. A value is
// real when a public source gives it as it is, derived when the playground turned a public value
// into a field, and invented or simulated when no public source holds it.
import { FIELDS } from "@open-gaming-tools/game-criteria";
import { CONTRACT } from "@open-gaming-tools/game-criteria/contract";
import type { Clock, FieldValue, ItemId } from "@santojon/resolver";

export type Origin = "real" | "derived" | "simulated" | "invented";

export interface Source {
  readonly name: string;
  readonly url: string;
  readonly license: string;
}

/** A game with the values it has, by field id; a field it lacks is not known. */
export interface Game {
  readonly id: ItemId;
  readonly values: Readonly<Partial<Record<string, FieldValue>>>;
  /** Where each value comes from, by field id. */
  readonly origins: Readonly<Partial<Record<string, Origin>>>;
}

export interface Dataset {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** The time conditions read, so the same request gives the same games for every reader. */
  readonly clock: Clock;
  readonly games: readonly Game[];
  readonly sources: readonly Source[];
  /** When the public data was read, for a generated catalog. */
  readonly retrieved?: string;
  /** Each game's page at its source, by game id. */
  readonly items?: Readonly<Record<string, string>>;
}

const originsOf = (values: Game["values"], origin: Origin) =>
  Object.fromEntries(Object.keys(values).map((field) => [field, origin] as const));

/** The invented library the package ships for consumers to check themselves against. */
export const CONTRACT_LIBRARY: Dataset = {
  id: "contract",
  title: "Contract library",
  summary:
    "The invented library that ships in the package's /contract entry: every value is made up, " +
    "and some games leave fields out on purpose, so they read as not known.",
  clock: CONTRACT.clock,
  games: CONTRACT.games.map((game) => ({
    id: game.id,
    values: game.values,
    origins: originsOf(game.values, "invented"),
  })),
  sources: [
    {
      name: "@open-gaming-tools/game-criteria/contract",
      url: "https://github.com/open-gaming-tools/game-criteria/blob/main/src/contract.json",
      license: "MIT",
    },
  ],
};

// Catalogs that scripts/wikidata-games.ts wrote, committed under data/; none until it has run.
const generated = Object.values(
  import.meta.glob<Dataset>("./data/*.json", { eager: true, import: "default" }),
);

/** The generated catalogs first, as the closer to a real library, then the contract library. */
export const DATASETS: readonly Dataset[] = [...generated, CONTRACT_LIBRARY];

/** The fields a dataset gives no game a value for. */
export const fieldsNeverKnown = (dataset: Dataset): string[] =>
  FIELDS.map((f) => f.id).filter((id) => dataset.games.every((g) => g.values[id] === undefined));
