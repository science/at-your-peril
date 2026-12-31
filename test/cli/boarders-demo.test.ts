/** The level `boarders` played as a player types it (docs/design/boarding-while-fighting.md, B1): every order an officer names is read, the ship cannot be sailed while she is fast, and it ends told. */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { parseArgs } from "../../src/cli/args.ts";
import { levelAim } from "../../src/orders/level-orders.ts";
import { overThere } from "../../src/orders/boarding.ts";

const fresh = (seed: number) => createSession(boardersLevel(seed), { scenario: "boarders", seed, autoPause: "normal" });
const repelling = (seed: number) => createSession(boardersLevel(seed, { repel: true }), { scenario: "boarders-repel", seed, autoPause: "normal" });
const say = (s: Session, l: string) => execute(s, l).join("\n");
const NOT_READ = /don't (follow|understand)|didn't (catch|follow)|I see no|Which|not sure|\?$/i;
function on(s: Session, until: RegExp, most = 40): string {
  let read = "";
  for (let i = 0; i < most && !until.test(read); i++) read += `\n${say(s, "next")}`;
  expect(read).toMatch(until);
  return read;
}

describe("a brig boarded, played", () => {
  it("opens with how she lies and three things to do, each a button and each understood", () => {
    const s = fresh(1), read = on(s, /She's fast, sir/, 2);
    expect(read).toMatch(/our bowsprit's over her forecastle/);
    const buttons = alertsOf(s).flatMap((a) => a.answers);
    expect(buttons).toEqual(expect.arrayContaining(["stand by to board", "clear her quarterdeck with grape", "marines, fire at her quarterdeck"]));
  });
  it("answers every order that is ever put in an officer's mouth, in four fights", () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = fresh(seed), seen = new Set<string>();
      say(s, "next"); say(s, "stand by to board"); say(s, "clear her quarterdeck with grape");
      for (let i = 0; i < 60 && !s.dayEnded; i++) {
        const read = say(s, i === 6 ? "boarders away" : i === 9 ? "second party after him" : "next");
        for (const m of read.replace(/\s+/g, " ").matchAll(/Ashby[^⚑]*?\(([^()]*)\)/g)) for (const o of m[1]!.split("; or ")) if (!/^1st/.test(o)) seen.add(o.trim());
      }
      expect(s.dayEnded, `seed ${seed}`).toBe(true);
      const t = fresh(seed); say(t, "next");
      for (const o of seen) expect(say(t, o), o).not.toMatch(NOT_READ);
    }
  });
  it("sends them over and brings them back", () => {
    const s = fresh(2);
    on(s, /She's fast/, 2); say(s, "boarders");
    on(s, /in the waist, sir/); expect(say(s, "boarders away")).toMatch(/over the gangway/);
    on(s, /over her rail/);
    for (let i = 0; i < 4 && !overThere(s.clock.world.handToHand!.fight); i++) say(s, "next");
    expect(overThere(s.clock.world.handToHand!.fight)).toBeGreaterThan(0);
    expect(say(s, "how does Mr Lisle do?")).toMatch(/Mr Lisle/);
    expect(say(s, "come back!")).toMatch(/come back/);
    on(s, /back aboard/);
    expect(overThere(s.clock.world.handToHand!.fight)).toBe(0);
  });
  it("is neither steered nor sailed while she is fast", () => {
    const s = fresh(1); say(s, "next");
    for (const o of ["steer north", "set the courses", "tack"]) expect(say(s, o), o).toMatch(/fast to her/);
  });
  it("asks once before she is cut clear with our people in her, and then cuts", () => {
    const s = fresh(2);
    on(s, /She's fast/, 2); say(s, "stand by to board"); on(s, /in the waist, sir/); say(s, "boarders away"); on(s, /over her rail/);
    expect(say(s, "cut her clear")).toMatch(/If I cut now they stay there/);
    expect(say(s, "cut her clear")).toMatch(/Axes there/);
  });
  it("ends, and says what it cost", () => {
    const s = fresh(3);
    say(s, "next"); say(s, "stand by to board"); say(s, "clear her quarterdeck with grape");
    on(s, /The level is over/, 80);
    expect(levelAim(s.clock.world)).toBeTruthy();
    expect(s.dayEnded).toBe(true);
  });
  it("plays the same twice", () => {
    const play = () => { const s = fresh(5); return ["next", "boarders", "next", "boarders away", "next", "next", "next"].map((l) => say(s, l)).join("\n"); };
    expect(play()).toBe(play());
  });
});

describe("a brig that boards us, played", () => {
  it("reads every order that is put in an officer's mouth, in four fights, and each of them ends", () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = repelling(seed), seen = new Set<string>();
      for (let i = 0; i < 90 && !s.dayEnded; i++) {
        const read = say(s, i === 1 ? "repel boarders" : i === 2 ? "load with grape and hold it" : i === 12 ? "second party to the quarterdeck" : i === 20 ? "boarders away" : "next");
        for (const m of read.replace(/\s+/g, " ").matchAll(/Ashby[^⚑]*?\(([^()]*)\)/g)) for (const o of m[1]!.split("; or ")) if (!/^1st|:/.test(o)) seen.add(o.trim());
      }
      expect(s.dayEnded, `seed ${seed}`).toBe(true);
      const t = repelling(seed); say(t, "next");
      for (const o of seen) expect(say(t, o), o).not.toMatch(/don't (follow|understand)|didn't (catch|follow)|I see no|Which|not sure/i);
    }
  });
  it("is begun by --repel, and by no other level", () => {
    expect(parseArgs(["boarders", "--repel"]).scenario).toBe("boarders-repel");
    expect(() => parseArgs(["raid", "--repel"])).toThrow(/boarders/);
  });
});
