/**
 * The game's browser pages, the deck, the scenes in paintings and the god view, built when the game starts if either is older than its
 * source or not built at all (T112, the user, 2026-12-19: "a single build to rebuild everything, and a single run
 * command"). Before T112 a stale page was only said so (the user's UAT, 2026-12-18: a stale god view showed no coast).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** A browser page: its name as told, the folders it is built from, where it is built to, and the npm script that builds it. */
export interface Page { name: string; sources: readonly string[]; dist: string; script: string }

/** The game's pages, the deck first (it is where the game is played), each built from its own source and the game's shared modules. */
export function gamePages(root: string): Page[] {
  // The scenes draw the bay's chart and the harbour's ships as the deck does, from the deck's own source.
  const shared = [join(root, "src", "core"), join(root, "src", "inspect"), join(root, "src", "present")];
  return [
    { name: "deck", sources: [join(root, "tools", "deck", "src"), join(root, "tools", "deck", "public"), ...shared], dist: join(root, "tools", "deck", "dist"), script: "deck:build" },
    { name: "scenes", sources: [...["src", "public"].map((d) => join(root, "tools", "scene", d)), join(root, "src", "exercise"), join(root, "tools", "deck", "src"), shared[0]!, shared[2]!], dist: join(root, "tools", "scene", "dist"), script: "scene:build" },
    { name: "god view", sources: [join(root, "tools", "viz", "src"), ...shared], dist: join(root, "tools", "viz", "dist"), script: "viz:build" },
  ];
}

/** The newest modification time of any file under these directories (ms); 0 if none. */
function newestUnder(dirs: readonly string[]): number {
  let newest = 0;
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else newest = Math.max(newest, statSync(p).mtimeMs);
    }
  };
  for (const d of dirs) walk(d);
  return newest;
}

/** Whether the page in `dist` is built, and built after its newest source file. */
export function pageState(sources: readonly string[], dist: string): "fresh" | "stale" | "unbuilt" {
  const index = join(dist, "index.html");
  if (!existsSync(index)) return "unbuilt";
  return newestUnder(sources) > statSync(index).mtimeMs ? "stale" : "fresh";
}

/** What a build did: whether it succeeded, and what it printed. */
export interface BuildResult { ok: boolean; output: string }

/** Run `npm run <script>` in `root`, quietly; its output is kept for a failure. */
export function npmBuild(root: string): (script: string) => BuildResult {
  return (script) => {
    const r = spawnSync("npm", ["run", script], { cwd: root, encoding: "utf8" });
    return { ok: r.status === 0, output: `${r.stdout ?? ""}${r.stderr ?? ""}${r.error ? r.error.message : ""}` };
  };
}

/** The line of a failed build's output most likely to say why: the last naming an error, else the last line. */
function why(output: string): string {
  const lines = output.split("\n").map((l) => l.trim()).filter(Boolean);
  return [...lines].reverse().find((l) => /error/i.test(l)) ?? lines.at(-1) ?? "no output";
}

/**
 * Build each page that is stale or not built, saying which in one line before it builds. A build that fails is
 * said, and the game goes on with the old page (or without one never built).
 */
export function freshenPages(pages: readonly Page[], build: (script: string) => BuildResult, say: (line: string) => void): void {
  for (const p of pages) {
    const state = pageState(p.sources, p.dist);
    if (state === "fresh") continue;
    say(`Building the ${p.name} page, ${state === "stale" ? "older than its source" : "not built yet"} (npm run ${p.script})...`);
    const r = build(p.script);
    if (!r.ok) say(`The ${p.name} page did not build (${why(r.output)}): the game goes on ${state === "stale" ? "with the old page" : "without it"}. npm run ${p.script} shows why.`);
  }
}

/** Where the pages are, the deck first as the place to play (T112), then the same deck in the older view (T201); with none served, how to have them. */
export function pagesLines(url: string | null): string[] {
  return url ? [`Play: ${url}deck/`, `The deck in the older view, for a weaker graphics card: ${url}deck/?view=old`, `God view (the truth): ${url}`] : ["The pages are off (started with --no-viz): start the game without it to play on the deck."];
}

/** When the page in `dist` was built (ms), for the server's hello; undefined if it is not built. */
export function pageBuilt(dist: string): number | undefined {
  const index = join(dist, "index.html");
  return existsSync(index) ? statSync(index).mtimeMs : undefined;
}
