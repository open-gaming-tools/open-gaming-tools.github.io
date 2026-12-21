// What the playground runs: a query of stored conditions and sort keys, turned into a request for
// the engine with the catalog's definitions, over a dataset's snapshot. Nothing here touches the
// page, so the same functions run in the browser and in the tests.
import {
  FILTERS,
  OPTIONS,
  SCHEMA,
  SORTS,
  type StoredOption,
} from "@open-gaming-tools/game-criteria";
import {
  type Condition,
  type Explanation,
  explain,
  type FilterCondition,
  type ItemId,
  type Request,
  type Result,
  resolve,
  type Snapshot,
  snapshotFrom,
} from "@santojon/resolver";
import type { Dataset } from "./datasets";

/** What the reader picked: conditions, how they join, sort keys and the most games to show. */
export interface Query {
  readonly match: "all" | "any";
  readonly conditions: readonly FilterCondition[];
  readonly sort: readonly string[];
  readonly reverse: boolean;
  readonly limit: number;
  readonly seed: number;
}

export const EMPTY_QUERY: Query = {
  match: "all",
  conditions: [],
  sort: ["alphabetical"],
  reverse: false,
  limit: 100,
  seed: 1,
};

const snapshots = new Map<string, Snapshot>();

/** The dataset's games as the engine's snapshot, built once; an error names the first finding. */
export function snapshotOf(dataset: Dataset): Snapshot {
  const cached = snapshots.get(dataset.id);
  if (cached) return cached;
  const records = dataset.games.map((game) => ({ id: game.id, ...game.values }));
  const { snapshot, diagnostics } = snapshotFrom(records, SCHEMA);
  if (!snapshot) throw new Error(`The ${dataset.id} snapshot: ${JSON.stringify(diagnostics[0])}`);
  snapshots.set(dataset.id, snapshot);
  return snapshot;
}

const conditionOf = (query: Query): Condition | undefined =>
  query.conditions.length === 0
    ? undefined
    : { match: query.match, conditions: [...query.conditions] };

/** The request the query makes, with the catalog's definitions and the dataset's clock. */
export function requestOf(query: Query, dataset: Dataset): Request {
  const condition = conditionOf(query);
  return {
    source: condition ? { kind: "filter", condition } : { kind: "filter" },
    ...(query.sort.length > 0 ? { sort: { keys: [...query.sort], reverse: query.reverse } } : {}),
    limit: query.limit,
    viewId: "playground",
    seed: query.seed,
    clock: dataset.clock,
    definitions: { filters: FILTERS, sorts: SORTS },
  };
}

export interface Run {
  readonly request: Request;
  readonly result: Result;
}

export function run(query: Query, dataset: Dataset): Run {
  const request = requestOf(query, dataset);
  return { request, result: resolve(request, snapshotOf(dataset)) };
}

/** Why the request includes the game or leaves it out. */
export const explainGame = (query: Query, dataset: Dataset, id: ItemId): Explanation =>
  explain(requestOf(query, dataset), snapshotOf(dataset), id);

/** The options a filter type stores with their defaults, as a new condition starts with them. */
export function defaultsOf(type: string): Record<string, unknown> {
  const options = OPTIONS[type] ?? [];
  const stored = options.filter((o) => o.default !== undefined).map((o) => [o.name, o.default]);
  return Object.fromEntries(stored);
}

const list = (raw: string) =>
  raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "");

const numberOr = (raw: string) => (raw.trim() === "" ? undefined : Number(raw));

// A choice whose default is a number stores its values as numbers.
const choiceOf = (option: StoredOption, raw: string) =>
  typeof option.default === "number" ? Number(raw) : raw;

const READERS: Record<StoredOption["kind"], (raw: string, option: StoredOption) => unknown> = {
  number: (raw) => numberOr(raw),
  numbers: (raw) => list(raw).map(Number),
  text: (raw) => raw,
  texts: (raw) => list(raw),
  choice: (raw, option) => choiceOf(option, raw),
};

/** An option as the reader typed it, in the kind the definition reads; none when left blank. */
export function optionValue(option: StoredOption, raw: string): unknown {
  const value = READERS[option.kind](raw, option);
  const blank = value === undefined || (typeof value === "number" && Number.isNaN(value));
  return blank ? undefined : value;
}

/** The condition with one option set, or taken out when the value is none. */
export function withOption(c: FilterCondition, name: string, value: unknown): FilterCondition {
  const { [name]: _dropped, ...rest } = c.options ?? {};
  const options = value === undefined ? rest : { ...rest, [name]: value };
  return { ...c, options };
}

/** Code that gives the same games: the request as written, over the reader's own snapshot. */
export function codeOf(request: Request): string {
  const { definitions: _catalog, ...stored } = request;
  return `import { resolve, snapshotFrom } from "@santojon/resolver";
import { FILTERS, SCHEMA, SORTS } from "@open-gaming-tools/game-criteria";

// One record per game, a field it has no value for left out:
// { id: 1001, "game.installed": true, "game.playtime": 90, ... }
const { snapshot } = snapshotFrom(records, SCHEMA);
if (!snapshot) throw new Error("the records do not fit SCHEMA");

const request = ${JSON.stringify(stored, null, 2)};

const result = resolve(
  { ...request, definitions: { filters: FILTERS, sorts: SORTS } },
  snapshot,
);
result.ids;
`;
}
