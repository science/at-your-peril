import { defineConfig } from "vite";

// The captain's view (docs/design/the-captains-view.md). `npm run deck:build` writes dist/, which
// `npm start -- --viz` serves at /deck/. `npm run deck` is the dev server, which proxies the /pov
// channel to a game started with --viz.
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  // When the page was built, so that it can tell it is out of date (the user's UAT, 2026-12-18).
  define: { __PAGE_BUILT__: JSON.stringify(Date.now()) },
  server: { host: "0.0.0.0", port: 5175, proxy: { "/pov": { target: "ws://localhost:5174", ws: true } } },
});
