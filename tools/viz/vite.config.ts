import { defineConfig } from "vite";

// The god-view page. `npm run viz:build` writes dist/, which `npm start -- --viz` serves.
// `npm run viz` is the dev server, which proxies the live link to a game started with --viz.
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  server: { port: 5173, proxy: { "/ws": { target: "ws://localhost:5174", ws: true } } },
});
