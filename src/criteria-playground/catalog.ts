// What the page shows of the catalog: each filter type's family, read from the fields its
// definition tests, and the contract cases run in the reader's browser against the published
// packages.
import { FIELDS, type Family, FILTERS, SCHEMA, SORTS } from "@open-gaming-tools/game-criteria";
import { CONTRACT } from "@open-gaming-tools/game-criteria/contract";
import { type Request, resolve, snapshotFrom } from "@santojon/resolver";

const FAMILY_OF_FIELD = new Map(FIELDS.map((f) => [f.id, f.family] as const));

/** The fields a definition tests, in the order it names them. */
export function fieldsRead(definition: unknown): string[] {
  const found = JSON.stringify(definition).matchAll(/"field":"(game\.[A-Za-z]+)"/g);
  return [...new Set([...found].map((m) => m[1] ?? ""))];
}

/** A filter type's family: that of the first field its definition tests. */
export const familyOfFilter = (type: string): Family | undefined =>
  FAMILY_OF_FIELD.get(fieldsRead(FILTERS[type])[0] ?? "");

export interface ContractCheck {
  readonly total: number;
  readonly failed: readonly string[];
}

export interface ContractReport {
  readonly filters: ContractCheck;
  readonly sorts: ContractCheck;
}

const same = (a: readonly unknown[], b: readonly unknown[]) =>
  JSON.stringify(a) === JSON.stringify(b);

/** Every filter and sort case of the package's contract, run here with the engine. */
export function checkContract(): ContractReport {
  const records = CONTRACT.games.map((g) => ({ id: g.id, ...g.values }));
  const { snapshot } = snapshotFrom(records, SCHEMA);
  if (!snapshot) throw new Error("The contract games do not fit SCHEMA");
  const ids = (more: Partial<Request>) =>
    resolve(
      {
        source: { kind: "filter" },
        limit: 10_000,
        viewId: "contract",
        seed: 1,
        clock: CONTRACT.clock,
        definitions: { filters: FILTERS, sorts: SORTS },
        ...more,
      },
      snapshot,
    ).ids;
  const filters = CONTRACT.filters.filter(
    (c) => !same(ids({ source: { kind: "filter", condition: c.condition } }), c.ids),
  );
  const sorts = CONTRACT.sorts.filter((c) => !same(ids({ sort: c.sort }), c.ids));
  return {
    filters: { total: CONTRACT.filters.length, failed: filters.map((c) => c.name) },
    sorts: { total: CONTRACT.sorts.length, failed: sorts.map((c) => c.name) },
  };
}
