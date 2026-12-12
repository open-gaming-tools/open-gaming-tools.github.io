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

// One documented symbol: a heading with an anchor, its declaration, what it does, its fields and
// its examples.
export function renderSymbol(symbol) {
  const id = slug(symbol.name);
  return [
    `<h3 id="${id}"><code>${escapeHtml(symbol.name)}</code></h3>`,
    code(symbol.declaration),
    paragraphs(symbol.description),
    fieldsTable(symbol.fields),
    ...(symbol.examples ?? []).map(code),
  ]
    .filter(Boolean)
    .join("\n");
}

const nameList = (names) =>
  `<p class="names">${names.map((name) => `<code>${escapeHtml(name)}</code>`).join(" ")}</p>`;

const renderPart = (part) =>
  [
    `<h2 id="${part.id ?? slug(part.title)}">${escapeHtml(part.title)}</h2>`,
    ...(part.symbols ?? []).map(renderSymbol),
    part.names ? nameList(part.names) : "",
  ]
    .filter(Boolean)
    .join("\n");

// The reference of one entry point: its parts, each with documented symbols or a list of names.
export const renderApi = (entry) => entry.parts.map(renderPart).join("\n");
