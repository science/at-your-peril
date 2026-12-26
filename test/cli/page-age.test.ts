/**
 * The pages are built when the game starts, if they are older than their source or not built (T112, the user,
 * 2026-12-19; before it, the user's UAT of 2026-12-18 found a stale page showing no coast). The deck is named first.
 */
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { freshenPages, gamePages, pageState, pagesLines, type Page } from "../../src/cli/page-age.ts";

function tree(srcAge: number, distAge: number | null): { src: string; dist: string } {
  const root = mkdtempSync(join(tmpdir(), "page-age-")), src = join(root, "src"), dist = join(root, "dist");
  mkdirSync(join(src, "deep"), { recursive: true });
  writeFileSync(join(src, "deep", "main.ts"), "x");
  const now = Date.now() / 1000;
  utimesSync(join(src, "deep", "main.ts"), now - srcAge, now - srcAge);
  if (distAge !== null) {
    mkdirSync(dist);
    writeFileSync(join(dist, "index.html"), "x");
    utimesSync(join(dist, "index.html"), now - distAge, now - distAge);
  }
  return { src, dist };
}

describe("a page's state", () => {
  it("is stale when older than its newest source file, fresh when newer, unbuilt with no index.html", () => {
    const old = tree(60, 3600), fresh = tree(3600, 60), none = tree(60, null);
    expect(pageState([old.src], old.dist)).toBe("stale");
    expect(pageState([fresh.src], fresh.dist)).toBe("fresh");
    expect(pageState([none.src], none.dist)).toBe("unbuilt");
  });
});

describe("the pages built at start", () => {
  const page = (name: string, t: { src: string; dist: string }, script: string): Page => ({ name, sources: [t.src], dist: t.dist, script });

  it("builds a stale or unbuilt page, saying which, and leaves a fresh one", () => {
    const said: string[] = [], built: string[] = [];
    freshenPages(
      [page("deck", tree(60, 3600), "deck:build"), page("god view", tree(3600, 60), "viz:build"), page("chart", tree(60, null), "chart:build")],
      (script) => { built.push(script); return { ok: true, output: "" }; },
      (line) => said.push(line),
    );
    expect(built).toEqual(["deck:build", "chart:build"]);
    expect(said).toEqual([
      "Building the deck page, older than its source (npm run deck:build)...",
      "Building the chart page, not built yet (npm run chart:build)...",
    ]);
  });

  it("a build that fails says so, and the game goes on with the old page, or without one never built", () => {
    const said: string[] = [];
    freshenPages(
      [page("deck", tree(60, 3600), "deck:build"), page("god view", tree(60, null), "viz:build")],
      () => ({ ok: false, output: "vite v8\nbuilding...\nerror TS2304: Cannot find name 'x'.\n" }),
      (line) => said.push(line),
    );
    expect(said).toEqual([
      "Building the deck page, older than its source (npm run deck:build)...",
      "The deck page did not build (error TS2304: Cannot find name 'x'.): the game goes on with the old page. npm run deck:build shows why.",
      "Building the god view page, not built yet (npm run viz:build)...",
      "The god view page did not build (error TS2304: Cannot find name 'x'.): the game goes on without it. npm run viz:build shows why.",
    ]);
  });

  it("the game's pages, the deck first, each with its own source and the game's shared modules", () => {
    const pages = gamePages("/r");
    expect(pages.map((p) => [p.name, p.script, p.dist])).toEqual([
      ["deck", "deck:build", "/r/tools/deck/dist"],
      ["scenes", "scene:build", "/r/tools/scene/dist"],
      ["god view", "viz:build", "/r/tools/viz/dist"],
    ]);
    expect(pages[0]!.sources).toEqual(["/r/tools/deck/src", "/r/tools/deck/public", "/r/src/core", "/r/src/inspect", "/r/src/present"]);
    // The scenes' pages draw the bay's chart with the deck's own drawing (T227).
    expect(pages[1]!.sources).toEqual(expect.arrayContaining(["/r/tools/scene/src", "/r/src/exercise", "/r/tools/deck/src", "/r/src/present"]));
  });
});

describe("where the pages are", () => {
  it("the deck first, as the place to play, its new view beside it (T194), then the god view as the truth (T112)", () => {
    expect(pagesLines("http://localhost:5174/")).toEqual(["Play: http://localhost:5174/deck/", "The deck in the older view, for a weaker graphics card: http://localhost:5174/deck/?view=old", "God view (the truth): http://localhost:5174/"]);
  });

  it("with the pages off, how to have them", () => {
    expect(pagesLines(null)).toEqual(["The pages are off (started with --no-viz): start the game without it to play on the deck."]);
  });
});
