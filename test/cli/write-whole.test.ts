/**
 * A save is never emptied before it is written (src/cli/write-whole.ts; found 2026-12-31, when a browser test read a career's file between the two and found nothing in it). What was in the file is held
 * open here through the save: a file that is emptied and written again shows that to whoever has it open, and one that is replaced leaves him the old one, whole, as a crash would.
 */
import { closeSync, existsSync, mkdtempSync, openSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { dayKeeper, putBack, savesNow } from "../../src/cli/kept-day.ts";
import { newGame, save as saveGame } from "../../src/cli/play.ts";
import { careerStore, fileStore, levelStore } from "../../src/cli/saves.ts";
import { newLevelRecord } from "../../src/cli/levels.ts";
import { createSession } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { writeWhole } from "../../src/cli/write-whole.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { newProgress } from "../../src/exercise/progress.ts";

const tmp = () => mkdtempSync(join(tmpdir(), "ayp-whole-"));
const OLD = '{"old":"the save as it was"}\n';
/** The file written over by that, and what one who had it open all the while has of the old one. */
function heldThrough(file: string, write: () => void, old = OLD): string {
  writeFileSync(file, old);
  const held = openSync(file, "r");
  try { write(); expect(readFileSync(file, "utf8")).not.toBe(old); return readFileSync(held, "utf8"); } finally { closeSync(held); }
}

it("a write that fails half way leaves the old save whole, and nothing beside it, and is told of", () => {
  const dir = tmp(), file = join(dir, "hale.career.json"); writeFileSync(file, OLD);
  expect(() => writeWhole(file, "the new one, and a long one", (to, data) => { writeFileSync(to, (data as string).slice(0, 5)); throw new Error("ENOSPC: no space left on device"); })).toThrow(/no space/);
  expect(readFileSync(file, "utf8")).toBe(OLD); expect(readdirSync(dir)).toEqual(["hale.career.json"]);
  writeWhole(file, "the new one"); expect(readFileSync(file, "utf8")).toBe("the new one"); expect(readdirSync(dir)).toEqual(["hale.career.json"]);
});

it("so is every save that the game writes: the progress, the levels, the career, one taken up again, the day kept, the saves put back, a game played by moves", () => {
  const dir = tmp(), at = (suffix: string) => join(dir, `hale${suffix}`), c = newCareer("Thomas Hale");
  expect(heldThrough(at(".json"), () => fileStore("hale", dir).save(newProgress("Apollo")))).toBe(OLD);
  expect(heldThrough(at(".levels.json"), () => levelStore("hale", dir).save(newLevelRecord()))).toBe(OLD);
  expect(heldThrough(at(".career.json"), () => careerStore("hale", dir).save(c))).toBe(OLD);
  const store = careerStore("hale", dir), day = new Date(2026, 11, 31); store.shelf!.putBy(day); const [put] = store.shelf!.list();
  const other = `${JSON.stringify({ ...c, name: "Edward Marlow" })}\n`; expect(heldThrough(at(".career.json"), () => store.shelf!.takeUp(put!.save, day), other)).toBe(other); expect(store.load()!.name).toBe("Thomas Hale");
  const session = createSession(SCENARIOS["out-and-back"]!.create(1), { scenario: "out-and-back", seed: 1 }), keeper = dayKeeper("hale", { level: "out-and-back", seed: 1 } as never, null, dir);
  expect(heldThrough(at(".day.json"), () => keeper.keep(session))).toBe(OLD);
  const kept = savesNow("hale", dir); expect(heldThrough(at(".career.json"), () => putBack("hale", kept, dir))).toBe(OLD);
  expect(heldThrough(join(dir, "game.jsonl"), () => saveGame(join(dir, "game.jsonl"), newGame("out-and-back", 1).log))).toBe(OLD);
  expect(readdirSync(dir).filter((f) => !/\.jsonl?$/.test(f))).toEqual([]);
});

it("and nothing that keeps a player's save writes it in any other way", () => {
  for (const f of ["saves", "kept-day", "play", "play-career"]) { const file = join(import.meta.dirname, `../../src/cli/${f}.ts`); expect(existsSync(file)).toBe(true); expect(readFileSync(file, "utf8"), f).not.toMatch(/\bwriteFileSync\b/); }
});
