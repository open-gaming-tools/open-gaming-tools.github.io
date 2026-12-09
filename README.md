# open-gaming-tools.github.io

The website of [Open Gaming Tools](https://github.com/open-gaming-tools): the home page and the guides
and API reference of each package. It is plain HTML written by hand, built into `dist/` by a small
Node script with no dependency besides Biome.

## Layout

| Path | Holds |
|---|---|
| `content/` | One HTML file per page: comment lines for the title and description, then the body. `content/steam/api.html` is served at `/steam/api/`. |
| `data/steam-api.json` | The API reference of `@open-gaming-tools/steam`; `{{api:steam/root}}` and `{{api:steam/engine}}` in `content/steam/api.html` render it. |
| `site.json` | The site name, the top navigation and each section's side navigation. |
| `assets/` | The stylesheet and the icon, copied as they are. |
| `scripts/` | The generator (`build.js`), the link check and a local server. |

## Working on it

```sh
pnpm install
pnpm run check   # format, lint, tests, build and link check
pnpm run build   # writes dist/
pnpm run serve   # serves dist/ at http://localhost:8080
```

To change the API reference, edit `data/steam-api.json`: each symbol has a name, a declaration, a
description and, optionally, its fields. To add a page, add a file under `content/` and, for a
section, a line in `site.json`.

## Publishing

The `Pages` workflow builds the site and publishes it with GitHub Pages on every push to `main`, and
only while the repository is public.

## License

MIT.
