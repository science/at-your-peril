/**
 * The same orders give the same game in every browser, and here in Node (docs/design/sharing-the-game.md; T296): a stretch of the first command and one of the sham fight, every frame of them
 * hashed, in the engines of Chrome, Firefox and Safari. A player's record can be played again by us only while this holds. With the site's other browser tests: `./scripts/test.sh site`.
 */
import { join } from "node:path";
import { chromium, firefox, webkit } from "playwright";
import { beforeAll, describe, expect, it } from "vitest";
import { build, type Rolldown } from "vite";
import { goldenRun } from "../../scripts/golden.ts";
import { nodeInTheBrowser } from "../../tools/site/vite.config.ts";

const RUN = process.env.SITE_E2E === "1";
const GAMES = ["first-command", "sham-fight"];
/** What the game asks of Node's `process` as its modules load. */
const NODE = 'globalThis.process = { argv: ["node", "same-game"], env: {}, stdout: {}, version: "browser", execArgv: [], cwd: () => "/game", on: () => {} };';
type Played = { hash: string; lines: string[] };

describe.skipIf(!RUN)("one game in every browser", () => {
  let code = "", here: Played[] = [];
  beforeAll(async () => {
    const made = await build({
      configFile: false, logLevel: "error", publicDir: false, plugins: [nodeInTheBrowser()], define: { "import.meta.dirname": JSON.stringify("/game/src/cli"), "import.meta.url": JSON.stringify("file:///game/same-game.js") },
      build: { write: false, target: "es2023", minify: false, rollupOptions: { input: join(import.meta.dirname, "same-game-page.ts"), output: { format: "es", codeSplitting: false } } },
    }) as Rolldown.RolldownOutput;
    code = made.output[0].code;
    here = GAMES.map((n) => goldenRun(n));
  }, 180_000);

  it.each(Object.entries({ chromium, firefox, webkit }))("%s plays it as Node does", { timeout: 180_000 }, async (_name, kind) => {
    const browser = await kind.launch();
    try {
      const page = await browser.newPage();
      const wrong: string[] = []; page.on("pageerror", (e) => wrong.push(e.message));
      await page.addScriptTag({ content: NODE });
      await page.addScriptTag({ content: code, type: "module" });
      await page.waitForFunction(() => "sameGame" in window, undefined, { timeout: 30_000 }).catch(() => { throw new Error(`the game did not load: ${wrong.join("; ")}`); });
      const there = await page.evaluate((names) => (window as unknown as { sameGame(n: string[]): Played[] }).sameGame(names), GAMES);
      GAMES.forEach((g, i) => { expect(there[i]!.lines, g).toEqual(here[i]!.lines); expect(there[i]!.hash, `${g}: every frame of it`).toBe(here[i]!.hash); });
    } finally { await browser.close(); }
  });
});
