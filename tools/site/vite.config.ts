import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";

// The page the game is played in on the public site, and the game itself in a worker (docs/design/the-public-site.md). Built by tools/site/build.ts (`npm run site:build`), which puts the
// rest of the site beside it: this alone is not the site.
const HERE = import.meta.dirname, shim = (n: string) => join(HERE, "shims", `${n}.ts`);
const NODE: Record<string, string> = { fs: "fs", "fs/promises": "fs", path: "path", crypto: "crypto", http: "http", readline: "readline" };

/** What the game asks of Node, given by the stand-ins. The paid services' packages are left out whole. */
export const nodeInTheBrowser = (): Plugin => ({ name: "node-in-the-browser", enforce: "pre",
  resolveId(id) {
    if (id.startsWith("node:")) return shim(NODE[id.slice(5)] ?? "rest");
    return id === "ws" ? shim("ws") : id === "@typesafe-ai/sdk" || id.startsWith("@anthropic-ai/sdk") ? shim("rest") : null;
  },
  // A file beside a module, named by its address, is one that a tool writes or runs (a sail table, the gate). Vite would put each on the site as it stands.
  transform: (code, id) => (/\/src\/(?!.*\/node_modules\/)/.test(id) && !id.startsWith(HERE) && code.includes("import.meta.url") ? code.replace(/new URL\(([^()]*), import\.meta\.url\)/g, 'new URL($1, "file:///game/")') : null),
});

/** The licence of every package that has gone into the bundle, for the credits (build.ts): one without a licence stops the build. */
function licences(): Plugin {
  const found = new Set<string>();
  return { name: "licences",
    generateBundle(_o, bundle) {
      for (const c of Object.values(bundle)) if (c.type === "chunk") for (const m of Object.keys(c.modules)) {
        const at = /^.*\/node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(m.replace(/^\0/, "")); if (at) found.add(at[0]);
      }
      const texts = [...found].sort().map((dir) => {
        const file = ["LICENSE", "LICENSE.md", "LICENSE.txt", "LICENCE", "license"].map((f) => join(dir, f)).find(existsSync), { name } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { name: string };
        if (!file) throw new Error(`${name} is in the game, and no licence of it was found`);
        return { name, text: readFileSync(file, "utf8").trim() };
      });
      const kept = process.env.SITE_LICENCES;
      if (kept && texts.length) writeFileSync(kept, JSON.stringify(texts));
    } };
}

export default defineConfig({
  root: HERE, base: "./", publicDir: false,
  // Only src/cli asks where it stands, and only to find the project's own folder.
  define: { "import.meta.dirname": JSON.stringify("/game/src/cli"), __BUILD__: JSON.stringify(process.env.SITE_BUILD ?? "") },
  plugins: [nodeInTheBrowser()],
  worker: { format: "es", plugins: () => [nodeInTheBrowser(), licences()] },
  build: { target: "es2023", outDir: process.env.SITE_OUT ?? "dist", emptyOutDir: true, sourcemap: false, chunkSizeWarningLimit: 20_000, rollupOptions: { input: [join(HERE, "play/index.html")] } },
});
