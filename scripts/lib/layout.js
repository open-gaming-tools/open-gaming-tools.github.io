import { escapeHtml } from "./text.js";

const link = (item, current) => {
  const here = item.path === current ? ' aria-current="page"' : "";
  return `<a href="${item.path}"${here}>${escapeHtml(item.title)}</a>`;
};

const topNav = (site, section) =>
  site.nav
    .map((item) => {
      const active = item.path === `/${section}/` || (section === "" && item.path === "/");
      return link(item, active ? item.path : "");
    })
    .join("\n        ");

const sideNav = (items, current) => {
  if (!items) return "";
  const links = items.map((item) => `<li>${link(item, current)}</li>`).join("\n          ");
  return `<nav class="side" aria-label="Section">\n        <ul>\n          ${links}\n        </ul>\n      </nav>`;
};

const titleOf = (page, site) => (page.path === "/" ? site.name : `${page.title} · ${site.name}`);

// One complete page: the header with the top navigation, the section's side navigation when it has
// one, and the body.
export function layout(page, site) {
  const section = page.section;
  const side = sideNav(site.sections[section], page.path);
  const description = page.description
    ? `\n    <meta name="description" content="${escapeHtml(page.description)}">`
    : "";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(titleOf(page, site))}</title>${description}
    <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
    <link rel="stylesheet" href="/assets/style.css">
  </head>
  <body>
    <header class="top">
      <a class="brand" href="/">${escapeHtml(site.name)}</a>
      <nav aria-label="Main">
        ${topNav(site, section)}
        <a href="${escapeHtml(site.repository)}">GitHub</a>
      </nav>
    </header>
    <div class="page${side ? " with-side" : ""}">
      ${side}
      <main>
${page.body}
      </main>
    </div>
    <footer>
      <p>MIT licensed. <a href="${escapeHtml(site.repository)}">${escapeHtml(site.name)} on GitHub</a>.</p>
      <p>Not affiliated with or endorsed by Valve Corporation. Steam and Steam Deck are trademarks of Valve Corporation in the U.S. and/or other countries.</p>
    </footer>
  </body>
</html>
`;
}
