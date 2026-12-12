import { escapeHtml, slug } from "./text.js";

const RELEASE = /^## (\S+)(?: - (\d{4}-\d{2}-\d{2}))?\s*$/;

// A change line: `code`, **bold** and [links](https://...), as the changelog writes them.
export const changeLine = (text) =>
  escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

function releaseOf(line) {
  const [, version, date] = RELEASE.exec(line);
  return { version, date, changes: [] };
}

// The releases of a CHANGELOG.md, newest first as it lists them.
export function releasesOf(markdown) {
  const releases = [];
  for (const line of markdown.split("\n")) {
    if (RELEASE.test(line)) releases.push(releaseOf(line));
    else if (line.startsWith("- ")) releases.at(-1)?.changes.push(line.slice(2).trim());
  }
  return releases;
}

const renderRelease = ({ version, date, changes }) =>
  [
    `<h2 id="${slug(version)}">${escapeHtml(version)}</h2>`,
    date ? `<p><time datetime="${date}">${date}</time></p>` : "",
    `<ul>\n${changes.map((change) => `  <li>${changeLine(change)}</li>`).join("\n")}\n</ul>`,
  ]
    .filter(Boolean)
    .join("\n");

export const renderChanges = (markdown) => releasesOf(markdown).map(renderRelease).join("\n\n");
