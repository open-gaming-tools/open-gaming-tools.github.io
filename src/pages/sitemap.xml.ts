import { SITE_URL } from "../site";

// Every page of the site, from the files under src/pages: the not-found page has no address.
const files = Object.keys(import.meta.glob("./**/*.astro"));

/** `./steam/api.astro` is served at `/steam/api/`, an index file at its folder. */
export const routeOf = (file: string): string =>
  `${file
    .replace(/^\.\//, "/")
    .replace(/\.astro$/, "")
    .replace(/(^|\/)index$/, "")}/`.replace(/\/+/g, "/");

export function GET() {
  const routes = files
    .filter((file) => !file.endsWith("404.astro"))
    .map(routeOf)
    .sort();
  const urls = routes.map((route) => `<url><loc>${new URL(route, SITE_URL).href}</loc></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "content-type": "application/xml" } });
}
