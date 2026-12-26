import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

/** The harbour's ships are the deck view's, and their flags are its blown cloth (tools/deck/public/bunting): it is served here from there, and kept in one place. */
function bunting(): Plugin {
  const from = `${import.meta.dirname}/../deck/public/bunting/`;
  return {
    name: "bunting",
    generateBundle() { for (const f of readdirSync(from)) this.emitFile({ type: "asset", fileName: `bunting/${f}`, source: readFileSync(from + f) }); },
    configureServer(s) { s.middlewares.use("/bunting", (q, r, next) => { const f = readdirSync(from).find((n) => q.url?.split("?")[0] === `/${n}`); if (f) r.end(readFileSync(from + f)); else next(); }); },
  };
}

// The evening scene (docs/design/scenes-in-pictures.md), the scenes that are played from a book (docs/design/the-lightbox.md). `npm run scene` builds
// them and serves them with its evenings.
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  publicDir: "public",
  plugins: [bunting()],
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000, rollupOptions: { input: ["index.html", "letter.html", "scene.html", "week.html", "flagship.html"].map((f) => `${import.meta.dirname}/${f}`) } },
  server: { port: 5181, proxy: { "/evening": "http://localhost:5180" } },
});
