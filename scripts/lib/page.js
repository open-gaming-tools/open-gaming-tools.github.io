const HEADER = /^<!--\s*(\w+):\s*(.*?)\s*-->\s*$/;

// A content file starts with comment lines (`<!-- title: ... -->`, `<!-- description: ... -->`);
// the rest is the page's body.
export function parsePage(text, file) {
  const lines = text.split("\n");
  const meta = {};
  let at = 0;
  for (; at < lines.length; at++) {
    const found = HEADER.exec(lines[at]);
    if (!found) break;
    meta[found[1]] = found[2];
  }
  if (!meta.title) throw new Error(`${file}: the first line must be <!-- title: ... -->`);
  return { ...meta, body: lines.slice(at).join("\n").trim() };
}

// content/steam/api.html is served at /steam/api/; content/index.html at /. A file named 404.html
// keeps its name, as GitHub Pages expects.
export function pathOf(file) {
  const bare = file.replace(/\.html$/, "");
  if (bare === "404") return "/404.html";
  if (bare === "index") return "/";
  if (bare.endsWith("/index")) return `/${bare.slice(0, -"index".length)}`;
  return `/${bare}/`;
}

export const outputOf = (path) =>
  path.endsWith(".html") ? path.slice(1) : `${path.slice(1)}index.html`;

export const sectionOf = (path) => path.split("/")[1]?.replace(/\.html$/, "") ?? "";
