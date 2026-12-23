// The game-criteria catalog as the rows of its page, read from the installed package.
import {
  FIELDS,
  type Family,
  FILTERS,
  type GameField,
  OPTIONS,
  SORTS,
  type StoredOption,
} from "@open-gaming-tools/game-criteria";
import type { SortPart } from "@santojon/resolver";
import { familyOfFilter, fieldsRead } from "./criteria-playground/catalog";

export const FAMILIES: Readonly<Record<Family, string>> = {
  library: "Library",
  activity: "Activity",
  compatibility: "Compatibility",
  storage: "Storage",
  store: "Store",
  social: "Friends",
  achievements: "Achievements",
};

/** `game.sizeOnDisk`, a number in MiB, is `number, MiB`; an enum lists its values in order. */
export function typeText({ type, unit }: GameField): string {
  if (type.kind === "enum") return `one of ${type.values.join(", ")}`;
  return unit ? `${type.kind}, ${unit}` : type.kind;
}

const boundsText = ({ min, max }: StoredOption) => {
  if (min === undefined) return "";
  return max === undefined ? `from ${min}` : `${min} to ${max}`;
};

const defaultText = ({ default: value }: StoredOption) =>
  value === undefined || value === "" ? "" : `default ${JSON.stringify(value)}`;

/** What an option takes: its kind, unit, bounds, values and default. */
export const optionText = (option: StoredOption): string =>
  [
    option.kind,
    option.unit,
    boundsText(option),
    option.values && `of ${option.values.join(", ")}`,
    defaultText(option),
  ]
    .filter(Boolean)
    .join("; ");

export interface FilterRow {
  type: string;
  fields: string[];
  options: { name: string; text: string }[];
}

const filterRow = (type: string): FilterRow => ({
  type,
  fields: fieldsRead(FILTERS[type]),
  options: (OPTIONS[type] ?? []).map((option) => ({
    name: option.name,
    text: optionText(option),
  })),
});

export interface FamilyTables {
  id: Family;
  title: string;
  fields: GameField[];
  filters: FilterRow[];
}

/** Each family with its fields and the filter types over them, in the catalog's order. */
export function familyTables(): FamilyTables[] {
  return (Object.keys(FAMILIES) as Family[]).map((id) => ({
    id,
    title: FAMILIES[id],
    fields: FIELDS.filter((field) => field.family === id),
    filters: Object.keys(FILTERS)
      .filter((type) => familyOfFilter(type) === id)
      .map(filterRow),
  }));
}

function partText(part: SortPart): string {
  const [what] = fieldsRead(part);
  if ("condition" in part) {
    return `the games a test of ${what} passes, ${part.descending ? "first" : "last"}`;
  }
  return `${what}, ${part.descending ? "highest first" : "lowest first"}`;
}

export interface SortRow {
  key: string;
  parts: string[];
}

export const sortRows = (): SortRow[] =>
  Object.entries(SORTS).map(([key, { parts }]) => ({ key, parts: parts.map(partText) }));
