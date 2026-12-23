/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

export default getViteConfig({
  // The reference tests compile a package's declarations, which takes seconds on a slow machine.
  test: { include: ["src/**/*.test.ts"], testTimeout: 30_000 },
});
