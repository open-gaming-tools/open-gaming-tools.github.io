import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// `@scope/name/engine` is the package `@scope/name` and its entry `./engine`.
export function specifierOf(specifier) {
  const parts = specifier.split("/");
  const length = specifier.startsWith("@") ? 2 : 1;
  const entry = parts.slice(length).join("/");
  return { name: parts.slice(0, length).join("/"), entry, subpath: entry ? `./${entry}` : "." };
}

const manifestOf = (dir) => JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));

const typesIn = (target) => target?.import?.types ?? target?.types;

// One published package, read from its folder: the version, the declaration file of each entry
// and the changelog it ships.
export function packageAt(dir) {
  const manifest = manifestOf(dir);
  return {
    name: manifest.name,
    version: manifest.version,
    typesOf(subpath) {
      const types = typesIn(manifest.exports?.[subpath]) ?? (subpath === "." && manifest.types);
      if (!types) throw new Error(`${manifest.name} has no types for "${subpath}"`);
      return join(dir, types);
    },
    changelog() {
      const file = join(dir, "CHANGELOG.md");
      if (existsSync(file)) return readFileSync(file, "utf8");
      throw new Error(`${manifest.name} ${manifest.version} ships no CHANGELOG.md`);
    },
  };
}
