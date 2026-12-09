import { escapeHtml, inline, slug } from "./text.js";

const row = (cells) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`;

const fieldsTable = (fields) => {
  if (!fields?.length) return "";
  const rows = fields.map((field) =>
    row([
      `<code>${escapeHtml(field.name)}</code>`,
      `<code>${escapeHtml(field.type)}</code>`,
      inline(field.description),
    ]),
  );
  return `<table>\n<thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>\n<tbody>\n${rows.join("\n")}\n</tbody>\n</table>`;
};

const paragraphs = (text) =>
  [text]
    .flat()
    .filter(Boolean)
    .map((part) => `<p>${inline(part)}</p>`)
    .join("\n");

const code = (text) => `<pre><code>${escapeHtml(text)}</code></pre>`;

// One documented symbol: a heading with an anchor, its declaration, what it does and its fields.
export function renderSymbol(symbol) {
  const id = slug(symbol.name);
  return [
    `<h3 id="${id}"><code>${escapeHtml(symbol.name)}</code></h3>`,
    code(symbol.declaration),
    paragraphs(symbol.description),
    fieldsTable(symbol.fields),
  ]
    .filter(Boolean)
    .join("\n");
}

const nameList = (names) =>
  `<p class="names">${names.map((name) => `<code>${escapeHtml(name)}</code>`).join(" ")}</p>`;

export function renderGroup(group) {
  return [
    `<h3 id="${slug(group.title)}">${escapeHtml(group.title)}</h3>`,
    paragraphs(group.description),
    nameList(group.names),
  ]
    .filter(Boolean)
    .join("\n");
}

const renderPart = (part) =>
  [
    `<h2 id="${slug(part.title)}">${escapeHtml(part.title)}</h2>`,
    paragraphs(part.description),
    ...(part.symbols ?? []).map(renderSymbol),
    ...(part.groups ?? []).map(renderGroup),
  ]
    .filter(Boolean)
    .join("\n");

// The reference of one entry point, from data/<package>-api.json.
export const renderApi = (entry) => entry.parts.map(renderPart).join("\n");
