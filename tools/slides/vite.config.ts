import { defineConfig } from "vite";

// The slideshow (tools/slides). Its fonts are the evening scene's, and its pictures are made ready by develop.ts.
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  publicDir: "public",
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
});
