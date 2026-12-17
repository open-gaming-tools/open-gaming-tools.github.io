import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Specifier {
  name: string;
  entry: string;
  subpath: string;
}

interface Target {
  types?: string;
  import?: { types?: string };
}

interface Manifest {
  name: string;
  version: string;
  types?: string;
  exports?: Record<string, Target>;
}

/** `@scope/name/engine` is the package `@scope/name` and its entry `./engine`. */
export function specifierOf(specifier: string): Specifier {
  const parts = specifier.split("/");
  const length = specifier.startsWith("@") ? 2 : 1;
  const entry = parts.slice(length).join("/");
  return { name: parts.slice(0, length).join("/"), entry, subpath: entry ? `./${entry}` : "." };
}

const typesIn = (target: Target | undefined) => target?.import?.types ?? target?.types;

/** A published package, read from its folder: its version, each entry's types and its changelog. */
export function packageAt(dir: string) {
  const manifest: Manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const rootTypes = (subpath: string) => (subpath === "." ? manifest.types : undefined);
  return {
    name: manifest.name,
    version: manifest.version,
    typesOf(subpath: string): string {
      const types = typesIn(manifest.exports?.[subpath]) ?? rootTypes(subpath);
      if (!types) throw new Error(`${manifest.name} has no types for "${subpath}"`);
      return join(dir, types);
    },
    changelog(): string {
      const file = join(dir, "CHANGELOG.md");
      if (existsSync(file)) return readFileSync(file, "utf8");
      throw new Error(`${manifest.name} ${manifest.version} ships no CHANGELOG.md`);
    },
  };
}

/** The package as installed for the site. */
export const installed = (name: string) => packageAt(join(process.cwd(), "node_modules", name));

export const versionOf = (name: string): string => installed(name).version;
