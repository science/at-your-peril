/**
 * At start with --viz: a browser page older than its source is said so (the user's UAT, 2026-12-18: a stale god
 * view showed no coast). The page is built by hand (npm run viz:build, deck:build); the game only reads the times.
 */
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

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

/** The note for a page built before its newest source file; null when it is up to date or not built at all. */
export function pageNote(name: string, sources: readonly string[], dist: string, build: string): string | null {
  const index = join(dist, "index.html");
  if (!existsSync(index)) return null;
  return newestUnder(sources) > statSync(index).mtimeMs ? `(The ${name} page is older than its source: ${build}, then reload the page.)` : null;
}

/** When the page in `dist` was built (ms), for the server's hello; undefined if it is not built. */
export function pageBuilt(dist: string): number | undefined {
  const index = join(dist, "index.html");
  return existsSync(index) ? statSync(index).mtimeMs : undefined;
}
