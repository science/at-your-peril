/**
 * The play harness mended (tickets.md, T31, from the playtest's "The harness"): a long game's frames are
 * written one at a time and the picture is given a thinned copy, not one string of the whole game; the damage
 * mode is kept in the game; and a move starts from a snapshot kept beside the game, when it is exactly the
 * game the log would replay, instead of replaying from 08:00.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fixtureBay } from "../../src/coast/fixture-bay.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { pictureRecording } from "../../src/cli/picture.ts";
import { main, moveGame, newGame, readGame, resumeGame, writeGame } from "../../src/cli/play.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { snapshot } from "../../src/inspect/frame.ts";

const hash = (s: Session) => createHash("sha1").update(JSON.stringify(snapshot(s.clock.world, []))).digest("hex");
/** The whole world as data: what the next step reads, which the frame may not show yet. */
const whole = (s: Session) => createHash("sha1").update(JSON.stringify(s.clock.world)).digest("hex");
const OPTS = { par: false } as const;
const root = () => mkdtempSync(join(tmpdir(), "play-t31-"));

describe("a move from a snapshot kept beside the game (T31)", () => {
  for (const [level, seed, first, second] of [
    ["sham-fight", 4, ["beat to quarters"], ["keep station on her beam, two cables off", "run out your guns"]],
    ["first-command", 6, ["make all plain sail"], ["make for the Deux Frères"]],
    // The agent's UAT of the career (T78): the master closing a vessel keeps his speed by the stock ladder until he
    // has the class's own, and the snapshot must not lose that it is the stock one.
    ["first-command", 7, ["hoist our colours", "close the Vigilante"], ["resume"]],
  ] as const) {
    it(`${level} (seed ${seed}): is the same game, printed the same, as the move played from the start`, () => {
      const one = moveGame(newGame(level, seed, OPTS).log, [...first], { ...OPTS, minutes: 5, keep: true });
      expect(one.snapshot).not.toBeNull();
      const replayed = moveGame(one.log, [...second], { ...OPTS, minutes: 5 });
      const kept = moveGame(one.log, [...second], { ...OPTS, minutes: 5, from: one.snapshot! });
      expect(kept.from).toBe("snapshot");
      expect(replayed.from).toBe("replay");
      expect(kept.lines).toEqual(replayed.lines);
      expect(writeGame(kept.log)).toBe(writeGame(replayed.log));
      expect(hash(kept.session)).toBe(hash(replayed.session));
      expect(whole(kept.session)).toBe(whole(replayed.session));
      // And on again from there: the snapshot carries all she needs, the officers' questions and reports among it.
      const kept2 = moveGame(kept.log, ["status"], { ...OPTS, minutes: 5, from: moveGame(one.log, [...second], { ...OPTS, minutes: 5, from: one.snapshot!, keep: true }).snapshot! });
      const replayed2 = moveGame(replayed.log, ["status"], { ...OPTS, minutes: 5 });
      expect(kept2.lines).toEqual(replayed2.lines);
      expect(hash(kept2.session)).toBe(hash(replayed2.session));
    }, 600_000);
  }

  it("at the command line: kept after a move, used by the next, and not used once the game file is changed", async () => {
    const dir = root();
    const file = join(dir, "g.jsonl");
    await main(["new", "sham-fight", "--seed", "4", "--game", file], dir);
    await main(["move", file, "beat to quarters", "--for", "3", "--no-picture"], dir);
    expect(existsSync(join(dir, "g.snap"))).toBe(true);
    const log = readGame(readFileSync(file, "utf8"));
    const want = moveGame(log, ["heave to"], { minutes: 3 }).lines;
    expect(await main(["move", file, "heave to", "--for", "3", "--no-picture"], dir)).toEqual(want);
    // The game file edited by hand (an order taken out): the snapshot no longer matches it, and the game is replayed.
    const edited = readGame(readFileSync(file, "utf8"));
    edited.entries = edited.entries.filter((e) => e.line !== "heave to");
    writeFileSync(file, writeGame(edited));
    const again = moveGame(edited, ["tack"], { minutes: 3 }).lines;
    expect(await main(["move", file, "tack", "--for", "3", "--no-picture"], dir)).toEqual(again);
  }, 600_000);
});

describe("the frames of a long game (T31)", () => {
  it("are written a frame at a time: two moves, the second from the snapshot, write what one replay of the game writes", async () => {
    const dir = root();
    const file = join(dir, "g.jsonl");
    await main(["new", "sham-fight", "--seed", "4", "--game", file], dir);
    await main(["move", file, "beat to quarters", "--for", "3"], dir);
    await main(["move", file, "heave to", "--for", "3"], dir);
    const written = readFileSync(join(dir, "g.frames.jsonl"), "utf8");
    const all = join(root(), "all.jsonl");
    writeFileSync(all, writeGame(readGame(readFileSync(file, "utf8"))));
    // The same game in one move of no orders and no time, written from the start.
    const log = readGame(readFileSync(file, "utf8"));
    const whole = moveGame(log, [], { minutes: 0, frames: join(dir, "whole.frames.jsonl") });
    expect(whole.from).toBe("replay");
    expect(written).toBe(readFileSync(join(dir, "whole.frames.jsonl"), "utf8"));
  }, 600_000);

  it("a move with no picture between two with pictures: the frames still run to where the game stands (the agent's UAT, 2026-12-19: a picture at 20:50 drew 16:58)", async () => {
    const dir = root();
    const file = join(dir, "g.jsonl");
    await main(["new", "sham-fight", "--seed", "4", "--game", file], dir);
    await main(["move", file, "beat to quarters", "--for", "3"], dir);
    await main(["move", file, "heave to", "--for", "3", "--no-picture"], dir);
    await main(["move", file, "tack", "--for", "3"], dir);
    const written = readFileSync(join(dir, "g.frames.jsonl"), "utf8");
    const log = readGame(readFileSync(file, "utf8"));
    moveGame(log, [], { minutes: 0, frames: join(dir, "whole.frames.jsonl") });
    expect(written).toBe(readFileSync(join(dir, "whole.frames.jsonl"), "utf8"));
  }, 600_000);

  it("carry the coast's grid in their first line, so a picture or a recording opened later draws the land (NB13)", () => {
    const dir = root();
    const { log } = newGame("landing", 1, OPTS);
    moveGame(log, [], { minutes: 0, frames: join(dir, "l.frames.jsonl") });
    const header = JSON.parse(readFileSync(join(dir, "l.frames.jsonl"), "utf8").split("\n")[0]!) as { coastGrid?: { cols: number; depth: number[] } };
    // The fixture bay's grid (280 columns since its soundings reach the landing's start, the landing at the chart).
    expect(header.coastGrid?.cols).toBe(fixtureBay().cols);
    expect(header.coastGrid?.depth.length).toBeGreaterThan(0);
  }, 600_000);

  it("are given to the picture thinned to a bounded number, the first and last kept and no event lost", () => {
    const dir = root();
    const file = join(dir, "f.jsonl");
    const frame = (t: number, events: object[] = []) => JSON.stringify({ v: 1, t, events, ships: [{ pose: { x: t, y: 0, heading: 0 }, motion: { speedKn: 1 } }] });
    const lines = [JSON.stringify({ type: "recording", v: 1, scenario: "x", seed: 1 })];
    for (let i = 0; i < 5000; i++) lines.push(frame(i * 2, i % 97 === 0 ? [{ type: `E${i}` }] : []));
    writeFileSync(file, lines.join("\n") + "\n");
    const pic = pictureRecording(file, 400).split("\n").filter((l) => l.trim());
    expect(JSON.parse(pic[0]!).type).toBe("recording");
    const frames = pic.slice(1).map((l) => JSON.parse(l) as { t: number; events: { type: string }[] });
    expect(frames.length).toBeLessThanOrEqual(401);
    expect(frames[0]!.t).toBe(0);
    expect(frames.at(-1)!.t).toBe(4999 * 2);
    expect(frames.flatMap((f) => f.events.map((e) => e.type))).toEqual(Array.from({ length: 52 }, (_, k) => `E${k * 97}`));
  });
});

describe("the damage mode kept in the game (T31)", () => {
  it("play.ts new --damage umpires keeps it in the game, and every move is played under it", async () => {
    const dir = root();
    const file = join(dir, "g.jsonl");
    await main(["new", "first-command", "--seed", "6", "--damage", "umpires", "--game", file], dir);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.damage).toBe("umpires");
    expect(resumeGame(log, OPTS).session.clock.world.damage).toBe("umpires");
    expect((await main(["new", "first-command", "--damage", "both"], dir)).join("\n")).toMatch(/Usage/);
  }, 600_000);

  it("a level started with a damage mode plays under it, and the REPL's record keeps it for the replay", () => {
    const r = startLevel("first-command", { seed: 6, autoPause: "normal", station: null, save: null, par: false, damage: "umpires" });
    if ("error" in r) throw new Error(r.error);
    expect(r.session.clock.world.damage).toBe("umpires");
    const file = join(root(), "rec.jsonl");
    execute(r.session, `record ${file}`);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.damage).toBe("umpires");
    // A replay plays under the game's own mode.
    const again = startLevel("first-command", { seed: 6, autoPause: "normal", station: null, save: null, par: false, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(again.session.clock.world.damage).toBe("umpires");
    // A level's own mode is not written into the log: the first command is real of itself.
    const own = startLevel("first-command", { seed: 6, autoPause: "normal", station: null, save: null, par: false });
    if ("error" in own) throw new Error(own.error);
    const f2 = join(root(), "rec2.jsonl");
    execute(own.session, `record ${f2}`);
    expect(readGame(readFileSync(f2, "utf8")).header.damage).toBeUndefined();
  });
});
