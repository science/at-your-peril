import { defineConfig } from "vite";

// The evening scene (docs/design/scenes-in-pictures.md). `npm run scene` builds it and serves it with its evenings.
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  publicDir: "public",
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  server: { port: 5181, proxy: { "/evening": "http://localhost:5180" } },
});
