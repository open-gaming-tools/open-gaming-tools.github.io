/**
 * The lines between `// #region <name>` and the next `// #endregion` of an examples file. A page
 * shows its examples from one file, so they compile together as one module.
 */
export function regionOf(source: string, name: string): string {
  const lines = source.split("\n");
  const start = lines.indexOf(`// #region ${name}`);
  if (start < 0) throw new Error(`No example "${name}"`);
  const end = lines.indexOf("// #endregion", start);
  return lines.slice(start + 1, end).join("\n");
}
