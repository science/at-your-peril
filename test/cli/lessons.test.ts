/** The lessons as they are played (learning-the-ropes.md): the book, what he may say of the lesson itself, what is marked, and the way on. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { bookOf } from "../../src/cli/learning.ts";
import { playersMenu, playersSections } from "../../src/cli/players.ts";
import { levelStore } from "../../src/cli/saves.ts";
import { execute, submit, type Session } from "../../src/cli/session.ts";
import { LESSONS, lessonLevel } from "../../src/learn/lessons.ts";
import { byTheBook } from "../learn/by-the-book.ts";

const begin = (name: string, dir = mkdtempSync(join(tmpdir(), "learn-"))): { s: Session; dir: string } => {
  const st = startLevel(name, { seed: 1, autoPause: "normal", station: null, save: "me", dir, players: true, par: false });
  if ("error" in st) throw new Error(st.error);
  return { s: st.session, dir };
};
const done = (dir: string) => playersSections(levelStore("me", dir).load(), null)[0]!.levels.filter((l) => l.done).map((l) => l.name);

describe("a lesson", () => {
  it("opens with the book, where he is, and one thing to do", () => {
    const { s } = begin("learn-talk"), b = bookOf(s.learn!, s.clock)!;
    expect(b.open).toBe(true);
    expect(b.opening).toEqual(LESSONS[0]!.opening);
    expect(b.line).toBe("what do I do now?");
    expect(b.aims.map((a) => a.done)).toEqual([false, false, false]);
  });
  it("the later ones open shut", () => { const { s } = begin("learn-buoy"); expect(bookOf(s.learn!, s.clock)!.open).toBeUndefined(); });
  it("what he types is taken as it comes from the page too, and an unread line is said to be so", async () => {
    const { s } = begin("learn-talk");
    await submit(s, "wibble the grockle");
    expect(bookOf(s.learn!, s.clock)!.amiss).toMatch(/did not follow “wibble the grockle”/);
    await submit(s, "where is the wind?");
    expect(bookOf(s.learn!, s.clock)!.aims[0]!.done).toBe(true);
    expect(bookOf(s.learn!, s.clock)!.amiss).toBeUndefined();
  });
  it("done, it is marked, its last page has the way on, and the ship may be sailed on", () => {
    const { s, dir } = begin("learn-talk"), r = byTheBook(s);
    expect(done(dir)).toEqual([LESSONS[0]!.title]);
    expect(r.said.join("\n")).toContain(LESSONS[0]!.ending[1]!);
    expect(execute(s, "sail on").join()).toMatch(/yours/);
    execute(s, "next lesson");
    expect([s.quit, s.goOn]).toEqual([true, lessonLevel(LESSONS[1]!.id)]);
  });
  it("“I know this” marks it and goes on", () => {
    const { s, dir } = begin("learn-tack");
    execute(s, "I know this");
    expect(done(dir)).toEqual(["Up the wind"]);
    expect(s.goOn).toBe(lessonLevel(LESSONS[LESSONS.findIndex((l) => l.id === "tack") + 1]!.id));
  });
  it("left, it is not marked; and it may be begun again", () => {
    const a = begin("learn-tack"); execute(a.s, "another lesson"); expect([a.s.quit, a.s.goOn]).toEqual([true, ""]); expect(done(a.dir)).toEqual([]);
    const b = begin("learn-tack"); execute(b.s, "begin again"); expect(b.s.goOn).toBe("learn-tack");
    const c = begin("learn-tack"); execute(c.s, "take command"); expect(c.s.goOn).toBe("career");
  });
  it("the menu points at the first not done", () => {
    const { dir, s } = begin("learn-talk"); execute(s, "I know this");
    const next = playersMenu("me", dir).paper.menu!.flatMap((x) => x.levels).filter((l) => l.next);
    expect(next.map((l) => l.name)).toEqual([LESSONS[1]!.title]);
  });
  it("in no level of the career is there a book, nor in a trial of the ordinary game", () => {
    expect(begin("first-command").s.learn).toBeUndefined();
    const st = startLevel("out-and-back", { seed: 1, autoPause: "normal", station: null, save: null, par: false });
    expect("session" in st && st.session.learn).toBeUndefined();
  });
  it("what the officers are asked is answered as the book has it, in their own words", () => {
    const { s } = begin("learn-guns");
    expect(execute(s, "what do I do now?").join()).toMatch(/quarters/);
  });
});
