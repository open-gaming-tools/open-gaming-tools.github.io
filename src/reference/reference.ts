import { type Release, releasesOf } from "./changes";
import { installed, specifierOf } from "./package";
import { exportsOf, namesOf, type Part, partsOf } from "./types";

/** The reference of an entry as installed, such as `@scope/name/engine`, or only its names. */
export function referenceOf(specifier: string, names = false): Part[] {
  const { name, entry, subpath } = specifierOf(specifier);
  const symbols = exportsOf(installed(name).typesOf(subpath));
  return names ? namesOf(symbols, entry) : partsOf(symbols, entry);
}

/** The releases in the installed package's changelog. */
export const releasesIn = (name: string): Release[] => releasesOf(installed(name).changelog());
