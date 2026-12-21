// How the playground writes values, games and truth trees as text.
import { FIELDS, type GameField } from "@open-gaming-tools/game-criteria";
import type { FieldValue, ItemId, TruthNode } from "@santojon/resolver";

const BY_ID = new Map(FIELDS.map((f) => [f.id, f] as const));

const minutes = (m: number) => (m < 60 ? `${m} min` : `${(m / 60).toFixed(m % 60 ? 1 : 0)} h`);
const mib = (n: number) => (n < 1024 ? `${n.toFixed(0)} MiB` : `${(n / 1024).toFixed(1)} GiB`);
const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const BY_KIND: Partial<Record<string, (n: number) => string>> = {
  duration: minutes,
  datetime: date,
  percentage: (n) => `${n}%`,
};

function numberText(field: GameField | undefined, n: number): string {
  if (field?.unit === "MiB") return mib(n);
  const kind = field?.type.kind ?? "number";
  return (BY_KIND[kind] ?? String)(n);
}

/** A field's value as a reader reads it, in its unit; "not known" without one. */
export function valueText(fieldId: string, value: FieldValue | undefined): string {
  if (value === undefined) return "not known";
  if (Array.isArray(value)) return value.length === 0 ? "none" : value.join(", ");
  if (typeof value === "number") return numberText(BY_ID.get(fieldId), value);
  return String(value);
}

/** A steady hue for a game's tile, from its id, so a game keeps its look between runs. */
export function hueOf(id: ItemId): number {
  let hash = 2_166_136_261;
  for (const ch of String(id)) hash = Math.imul(hash ^ ch.charCodeAt(0), 16_777_619) >>> 0;
  // The golden angle spreads near ids around the wheel.
  return Math.round((hash * 137.508) % 360);
}

/** Up to two letters for a tile: the initials of the first words. */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

const LABELS: Record<TruthNode["kind"], (n: never) => string> = {
  field: (n: Extract<TruthNode, { kind: "field" }>) =>
    `${n.field} ${n.operator}${n.expected === undefined ? "" : ` ${JSON.stringify(n.expected)}`}` +
    ` · seen ${n.seen === undefined ? n.state : JSON.stringify(n.seen)}` +
    (n.answeredBy ? ` · answered by ${n.answeredBy}` : ""),
  clock: (n: Extract<TruthNode, { kind: "clock" }>) => `clock ${n.part} ${n.operator}`,
  group: (n: Extract<TruthNode, { kind: "group" }>) => `${n.match} of`,
  filter: (n: Extract<TruthNode, { kind: "filter" }>) =>
    `filter ${n.type}${n.options ? ` ${JSON.stringify(n.options)}` : ""}${n.why ? ` · ${n.why}` : ""}`,
  cut: (n: Extract<TruthNode, { kind: "cut" }>) => `cut · ${n.why}`,
  requirements: () => "requirements",
};

/** One line for a node of a truth tree: what it tests and what it saw. */
export const nodeText = (node: TruthNode): string =>
  `${node.negated ? "not " : ""}${(LABELS[node.kind] as (n: TruthNode) => string)(node)}`;

/** A node's children, in the tree's order. */
export function childrenOf(node: TruthNode): readonly TruthNode[] {
  if (node.kind === "group") return node.members;
  if (node.kind === "filter") return node.reading ? [node.reading] : [];
  if (node.kind === "requirements") return [...node.required, ...node.excluded];
  return [];
}
