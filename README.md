# open-gaming-tools.github.io

<div align="center">

<p>
  <img src="assets/logo.svg" alt="Open Gaming Tools" width="160">
</p>

[![CI](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/ci.yml)
[![Pages](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/pages.yml/badge.svg)](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/pages.yml)
[![Website](https://img.shields.io/website?url=https%3A%2F%2Fopen-gaming-tools.github.io&label=website)](https://open-gaming-tools.github.io)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

</div>

The website of [Open Gaming Tools](https://github.com/open-gaming-tools): the home page and the guides
and API reference of each package. It is plain HTML written by hand, built into `dist/` by a small
Node script with no dependency besides Biome.

## Layout

| Path | Holds |
|---|---|
| `content/` | One HTML file per page: comment lines for the title and description, then the body. `content/steam/api.html` is served at `/steam/api/`. |
| `data/*-api.json` | The API reference of each package, as `steam-api.json` and `game-criteria-api.json`; `{{api:steam/root}}` and `{{api:steam/engine}}` in `content/steam/api.html` render the first. |
| `site.json` | The site name, the top navigation and each section's side navigation. |
| `assets/` | The stylesheet, the icon and the logo, copied as they are. |
| `scripts/` | The generator (`build.js`), the link check and a local server. |

## Working on it

```sh
pnpm install
pnpm run check   # format, lint, tests, build and link check
pnpm run build   # writes dist/
pnpm run serve   # serves dist/ at http://localhost:8080
```

To change the API reference, edit the package's `data/<package>-api.json`: each symbol has a name, a declaration, a
description and, optionally, its fields. To add a page, add a file under `content/` and, for a
section, a line in `site.json`.

## Publishing

The `Pages` workflow builds the site and publishes it with GitHub Pages on every push to `main`, and
only while the repository is public.

## License

MIT.
