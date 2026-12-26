import { defineConfig } from "vite";

// The cutter in the surf (docs/design/the-cutter-game.md): a game by itself, with nothing behind it. `npm run cutter` serves it at http://localhost:5190/.
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  server: { host: "0.0.0.0", port: 5190, strictPort: true, fs: { allow: [`${import.meta.dirname}/../..`] } },
  preview: { host: "0.0.0.0", port: 5190, strictPort: true },
});
