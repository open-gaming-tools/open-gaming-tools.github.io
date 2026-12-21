import { installed, specifierOf } from "./package";
import { slug } from "./text";
import { type ApiSymbol, exportsOf } from "./types";

/**
 * How far a capability has gone. The catalog only says what the installed package shows: it is
 * exported, and since which release. Evidence from real clients is a separate step and is not
 * claimed here.
 */
export type Maturity = "published";

export interface Capability {
  /** The function that makes the reader, such as `createClientLook`. */
  name: string;
  /** The first sentence of its doc comment. */
  summary: string;
  /** The release its `@since` tag names, if it has one. */
  since: string | undefined;
  maturity: Maturity;
  /** Whether its doc comment carries an example. */
  example: boolean;
  /** Its anchor on the API reference page. */
  anchor: string;
}

export interface Domain {
  id: string;
  title: string;
  capabilities: Capability[];
}

/** A capability is a function of the entry whose name starts with `create`: one reader each. */
const isCapability = (symbol: ApiSymbol) =>
  symbol.kind === "function" && /^create[A-Z]/.test(symbol.name);

// Up to the first full stop that ends a sentence; a stop inside code or a version does not.
const firstSentence = (text: string) => /^[\s\S]*?\.(?=\s+[A-Z`]|$)/.exec(text)?.[0] ?? text;

const capabilityOf = (symbol: ApiSymbol): Capability => ({
  name: symbol.name,
  summary: firstSentence(symbol.description[0] ?? ""),
  since: symbol.since,
  maturity: "published",
  example: symbol.examples.length > 0,
  anchor: slug(symbol.name),
});

// What is wrong between the published readers and the domains that name them, if anything.
function problemOf(published: string[], named: Set<string>): string {
  const loose = published.filter((name) => !named.has(name));
  const missing = [...named].filter((name) => !published.includes(name));
  const parts = [];
  if (loose.length) parts.push(`in no domain: ${loose.join(", ")}`);
  if (missing.length) parts.push(`not exported: ${missing.join(", ")}`);
  return parts.join("; ");
}

/**
 * The capabilities among the exports, in the domains given, each domain in the order given. It
 * throws when a capability is in no domain or a domain names one that is not exported.
 */
export function domainsOf(
  symbols: ApiSymbol[],
  domains: Readonly<Record<string, readonly string[]>>,
): Domain[] {
  const capabilities = new Map(symbols.filter(isCapability).map((symbol) => [symbol.name, symbol]));
  const problem = problemOf([...capabilities.keys()], new Set(Object.values(domains).flat()));
  if (problem) throw new Error(`The capability domains are out of date (${problem})`);
  return Object.entries(domains).map(([title, names]) => ({
    id: slug(title),
    title,
    capabilities: names.map((name) => capabilityOf(capabilities.get(name) as ApiSymbol)),
  }));
}

/** The catalog of an entry as installed, such as `@open-gaming-tools/steam`. */
export function capabilitiesOf(
  specifier: string,
  domains: Readonly<Record<string, readonly string[]>>,
): Domain[] {
  const { name, subpath } = specifierOf(specifier);
  return domainsOf(exportsOf(installed(name).typesOf(subpath)), domains);
}
