# open-gaming-tools.github.io

<div align="center">

<p>
  <img src="public/assets/logo.svg" alt="Open Gaming Tools" width="160">
</p>

[![CI](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/ci.yml)
[![Pages](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/pages.yml/badge.svg)](https://github.com/open-gaming-tools/open-gaming-tools.github.io/actions/workflows/pages.yml)
[![Website](https://img.shields.io/website?url=https%3A%2F%2Fopen-gaming-tools.github.io&label=website)](https://open-gaming-tools.github.io)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

</div>

The website of [Open Gaming Tools](https://github.com/open-gaming-tools): the home page, the guides
and API reference of each package and the DeckProbe page, built into `dist/`. The guides
are written by hand; the version, the changes and the API reference come from each package as
published, installed as a dev dependency.

## Layout

| Path | Holds |
|---|---|
| `src/pages/` | One page per address: `src/pages/steam/api.astro` is served at `/steam/api/`. |
| `src/examples/` | The code examples of each guide, one file per page, shown by region. |
| `src/components/` | The API reference, the changes and an example as the pages show them. |
| `src/reference/` | Reads an installed package: its version, its declarations and its `CHANGELOG.md`. |
| `src/search/` | The search: the index, written from the pages as built, and its dialog. |
| `src/site.ts` | The site name, the top navigation and each section's side navigation. |
| `public/assets/` | The stylesheet, the icon and the logo, served as they are. |

A page takes what a package publishes through components, each naming the package or one of its
entries as you would import it. An entry whose every export has a `@category` tag is split by
category, and any other by kind.

| In a page | Becomes |
|---|---|
| `<Reference of="@open-gaming-tools/steam" />` | The reference of the entry, from its declarations and their doc comments. |
| `<Reference of="@open-gaming-tools/steam/engine" names />` | The names the entry exports. |
| `<Changes of="@open-gaming-tools/steam" />` | The releases in the package's `CHANGELOG.md`. |
| `{versionOf("@open-gaming-tools/steam")}` | The version installed. |

## Working on it

```sh
pnpm install
pnpm run dev       # serves the site at http://localhost:4321 and reloads on change
pnpm run build     # writes dist/
pnpm run preview   # serves dist/
pnpm run check     # format, types, lint, examples, tests, build and link check
```

The examples in `src/examples/` are compiled against the installed packages by `check:examples`,
so one that no longer matches the types fails the check. A page shows one with
`<Example code={examples} region="first-read" />`, the lines between `// #region first-read` and
the next `// #endregion` of its file. To change the reference, change the doc comments in the
package and release it. To add a page, add a file under `src/pages/` and, for a section, a line in
`src/site.ts`.

Renovate brings in each release of the documented packages and of `@santojon/resolver`, which the
examples use, as soon as it is published, and merges it once CI passes; nothing else is updated
that way.

## Publishing

The `Pages` workflow runs the check, which builds the site, and publishes that build with GitHub
Pages on every push to `main`, and only while the repository is public.

## License

MIT.
