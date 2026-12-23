import { defineConfig } from "astro/config";
import { searchIndex } from "./src/search/search-index.ts";

export default defineConfig({
  site: "https://open-gaming-tools.github.io",
  trailingSlash: "always",
  compressHTML: false,
  integrations: [searchIndex()],
});
