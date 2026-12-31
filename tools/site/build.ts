/**
 * `npm run site:build`: the public site, whole, in tools/site/dist (docs/design/the-public-site.md). Plain files, which any host can serve from any folder. The game's pages are built, then the
 * game in its worker (vite.config.ts), and beside them are copied the things that gather.ts names; anything else stops it.
 */
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { creditsPage, type Licence } from "./credits.ts";
import { LEFT_BEHIND, wrongWith } from "./gather.ts";
import type { SiteList } from "./src/told.ts";

const HERE = import.meta.dirname, ROOT = join(HERE, "../.."), OUT = join(HERE, "dist"), COAST = ["saint-brieuc.bin.gz", "saint-brieuc.chart.json", "saint-brieuc.json", "streams.json", "tide-saint-malo.json", "tide-saint-quay.json"];

function run(what: string, args: string[], env: Record<string, string> = {}): void {
  console.log(what);
  const r = spawnSync("npx", args, { cwd: ROOT, encoding: "utf8", env: { ...process.env, ...env } });
  if (r.status !== 0) { console.error(`${r.stdout}${r.stderr}`); throw new Error(`${what} failed`); }
}
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const git = (...a: string[]): string => spawnSync("git", a, { cwd: ROOT, encoding: "utf8" }).stdout.trim();

function main(): void {
  const build = git("rev-parse", "--short=10", "HEAD") || "unknown", work = mkdtempSync(join(tmpdir(), "ayp-site-")), licences = join(work, "licences.json"), out = join(work, "site");
  try {
    run("The deck's page...", ["vite", "build", "--config", "tools/deck/vite.config.ts", "--logLevel", "warn"]);
    run("The scenes' pages...", ["vite", "build", "--config", "tools/scene/vite.config.ts", "--logLevel", "warn"]);
    run("The game...", ["vite", "build", "--config", "tools/site/vite.config.ts", "--logLevel", "warn"], { SITE_OUT: out, SITE_LICENCES: licences, SITE_BUILD: build });
    console.log("The rest of the site...");
    for (const f of ["index.html", "site.css", "play.css", "page.js"]) cpSync(join(HERE, "pages", f), join(out, f));
    for (const p of ["deck", "scene"]) {
      cpSync(join(ROOT, "tools", p, "dist"), join(out, p), { recursive: true, filter: (from) => !LEFT_BEHIND.includes(`${p}/${relative(join(ROOT, "tools", p, "dist"), from)}`) });
      for (const f of readdirSync(join(out, p)).filter((n) => n.endsWith(".html"))) {
        const at = join(out, p, f), html = readFileSync(at, "utf8");
        if (!html.includes("<head>")) throw new Error(`${p}/${f} has no head to put page.js in`);
        writeFileSync(at, html.replace("<head>", '<head><script src="../page.js"></script>'));
      }
    }
    mkdirSync(join(out, "coast"), { recursive: true });
    for (const f of COAST) cpSync(join(ROOT, "data/coast", f), join(out, "coast", f.replace(".bin.gz", ".packed")));
    mkdirSync(join(out, "credits"), { recursive: true });
    const read = (...p: string[]): string => readFileSync(join(ROOT, ...p), "utf8");
    writeFileSync(join(out, "credits/index.html"), creditsPage(readFileSync(join(HERE, "pages/credits/index.html"), "utf8"), {
      deck: read("tools/deck/public/NOTICES.txt"), scene: read("tools/scene/public/NOTICES.txt"), harbour: read("tools/scene/public/harbour/SOURCES.txt"), ofl: read("tools/scene/fonts/OFL.txt"), sums: read("src/core/maths-notices.txt"), packages: JSON.parse(readFileSync(licences, "utf8")) as Licence[],
    }));
    const engine = files(join(out, "assets")).filter((f) => !/\/(index|worker|play)-[^/]+$/.test(f)).map((f) => relative(out, f));
    writeFileSync(join(out, "site.json"), `${JSON.stringify({ build, made: new Date().toISOString(), engine: { files: engine, bytes: engine.reduce((n, f) => n + statSync(join(out, f)).size, 0) } } satisfies SiteList)}\n`);

    const all = files(out), wrong = all.flatMap((f) => wrongWith(relative(out, f), statSync(f).size, () => readFileSync(f, "utf8")));
    if (wrong.length) { for (const w of wrong) console.error(`NOT FOR THE PUBLIC: ${w}`); throw new Error(`${wrong.length} things may not go on the site; nothing has been put in ${relative(ROOT, OUT)}`); }
    // Only a site that has passed takes the old one's place.
    if (existsSync(OUT)) rmSync(OUT, { recursive: true });
    mkdirSync(dirname(OUT), { recursive: true });
    try { renameSync(out, OUT); } catch { cpSync(out, OUT, { recursive: true }); }
    console.log(`The site is in ${relative(ROOT, OUT)}: ${all.length} files, ${(all.map((f) => statSync(join(OUT, relative(out, f))).size).reduce((a, b) => a + b, 0) / 1e6).toFixed(0)} MB, made from ${build}.`);
  } finally { rmSync(work, { recursive: true }); }
}
try { main(); } catch (err) { console.error((err as Error).message); process.exit(1); }
