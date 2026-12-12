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
and API reference of each package. The guides are plain HTML written by hand; the version, the
changes and the API reference come from each package as published, installed as a dev dependency.
A small Node script builds it all into `dist/`, with Biome and the TypeScript compiler as its only
other dependencies.

## Layout

| Path | Holds |
|---|---|
| `content/` | One HTML file per page: comment lines for the title and description, then the body. `content/steam/api.html` is served at `/steam/api/`. |
| `site.json` | The site name, the top navigation and each section's side navigation. |
| `assets/` | The stylesheet, the icon and the logo, copied as they are. |
| `scripts/` | The generator (`build.js`), the checks of the examples and the links, and a local server. |

A page takes what a package publishes through tags, each naming the package or one of its entries
as you would import it. An entry whose every export has a `@category` tag is split by category, and
any other by kind.

| Tag | Becomes |
|---|---|
| `{{api:@open-gaming-tools/steam}}` | The reference of the entry, from its declarations and their doc comments. |
| `{{names:@open-gaming-tools/steam/engine}}` | The names the entry exports. |
| `{{changes:@open-gaming-tools/steam}}` | The releases in the package's `CHANGELOG.md`. |
| `{{version:@open-gaming-tools/steam}}` | The version installed. |

## Working on it

```sh
pnpm install
pnpm run check   # format, lint, tests, examples, build and link check
pnpm run build   # writes dist/
pnpm run serve   # serves dist/ at http://localhost:8080
```

The code examples of the guides are compiled against the installed packages, so one that no longer
matches the types fails the check; a shell example is marked `class="language-sh"` and left out.
To change the reference, change the doc comments in the package and release it. To add a page, add
a file under `content/` and, for a section, a line in `site.json`.

Renovate brings in each release of the documented packages and of `@santojon/resolver`, which the
examples use, a day after it is published, the same wait pnpm keeps, and merges it once CI passes;
nothing else is updated that way.

## Publishing

The `Pages` workflow builds the site and publishes it with GitHub Pages on every push to `main`, and
only while the repository is public.

## License

MIT.
