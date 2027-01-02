/** The lessons as they are played (learning-the-ropes.md): the book, what he may say of the lesson itself, what is marked, and the way on. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { bookOf, wanted } from "../../src/cli/learning.ts";
import { playersMenu, playersSections } from "../../src/cli/players.ts";
import { levelStore } from "../../src/cli/saves.ts";
import { execute, submit, tick, type Session } from "../../src/cli/session.ts";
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

describe("said with no Jev to read it", () => {
  it("a bare \"fire\" is asked which, and the answer is taken", () => {
    const { s } = begin("learn-guns"), kind = (line: string) => execute(s, line).join(" ");
    kind("beat to quarters"); kind("run out the guns");
    expect(kind("fire!")).toContain("or a broadside, all together?");
    expect(kind("a broadside")).not.toMatch(/don't understand|or a broadside/);
    expect(kind("fire")).toContain("or a broadside, all together?");
    expect(kind("as they bear")).not.toMatch(/don't understand|or a broadside/);
  });
  it.each(["what?", "huh?", "what can I say?", "what are my options?", "I don't understand"])("at a loss (%s), the book is read out", (line) => expect(execute(begin("learn-buoy").s, line).join(" ")).toContain("Write: make for the red buoy"));
  it.each([["hello", /Good morning, sir/], ["who are you?", /sailing master/], ["well done", /: Sir\.$/], ["unpause", /Carry on/], ["ok", /: Sir\.$/], ["thanks", /: Sir\.$/], ["how does she lie?", /Her head/], ["lay her on the other tack", /Ready about/]])("%s", (line, said) => expect(execute(begin("learn-tack").s, line)[0]).toMatch(said));
  it.each([["restart", "learn-buoy"], ["skip", "learn-sail"], ["I give up", ""]])("%s: where it takes him", (line, to) => { const { s } = begin("learn-buoy"); execute(s, line); expect(s.goOn).toBe(to); });
  it("a line that nobody follows sends him to the book", () => expect(execute(begin("learn-buoy").s, "wibble the grockle").join(" ")).toContain("The book says what is best done now"));
  it("\"the waypoint\" is the one marked last", () => {
    const { s } = begin("learn-chart");
    execute(s, "mark a waypoint a mile south of the mark boat");
    expect(execute(s, "take her there").join(" ")).toContain("Make for waypoint P");
    expect(execute(s, "steer for the waypoint").join(" ")).toContain("Make for waypoint P");
  });
});

describe("the steps' own words, typed as they stand (docs/review/lessons-stranger.md)", () => {
  it("\"make the time go by\" has the clock's controls named to him, and \"faster\", which is the ship's, does not pass for it", () => {
    const { s } = begin("learn-buoy");
    expect(execute(s, "make the time go by").join()).toContain("x20 hurries the clock");
    execute(s, "make for the red buoy"); execute(s, "faster"); tick(s, 1);
    expect(s.learn!.met.has("clock")).toBe(false);
    execute(s, "x20"); tick(s, 1);
    expect(s.learn!.met.has("clock")).toBe(true);
  });
  it.each(["send the people to their guns", "send the men to the guns"])("\"%s\" beats to quarters", (line) => {
    const { s } = begin("learn-guns");
    expect(execute(s, line).join()).toMatch(/Beat to quarters, aye aye/);
    tick(s, 1);
    expect(s.learn!.met.has("quarters")).toBe(true);
  });
  it("\"put up all the sails\" is all of them", () => expect(execute(begin("learn-sail").s, "put up all the sails").join()).toContain("all sail"));
  it("\"turn the other way\" asks tack or wear", () => expect(execute(begin("learn-tack").s, "turn the other way").join()).toContain("Tack or wear?"));
});

describe("an officer's question, answered as people answer", () => {
  it.each(["ok", "okay", "yes please", "sure"])("%s: he does it", (line) => {
    const { s } = begin("learn-talk"); for (const line of ["what do I do now?", "get her under way", "x20"]) execute(s, line);
    for (let i = 0; i < 12; i++) tick(s, 1);
    expect(execute(s, "what do I do now?").join(" ")).toMatch(/Shall (?:I|we)/);
    expect(execute(s, line).join(" ")).toMatch(/aye aye/i);
  });
});

describe("an officer's question that does not stop the clock of itself", () => {
  it("stops it in a lesson hurried on, so that it is not gone before he can answer: once for each", () => {
    // "She'll rake us from ahead, sir. Shall I send Mr Lisle to the forward guns?" stood a second or two at five times, and the book's "yes" went with it (T315).
    const { s } = begin("learn-guns"), w = s.clock.world, ask = (matter: string) => { w.officers.inquiry = { kind: "rake-officer", role: "first-lieutenant", nature: "danger", matter, facts: {}, proposal: null, at: w.t } as never; };
    s.clock.paused = false; s.clock.rate = 5; expect(wanted(s.learn!, s.clock)).toBe(true); // the lesson's own first line
    ask("rake:ahead"); expect(wanted(s.learn!, s.clock)).toBe(true); expect(wanted(s.learn!, s.clock)).toBe(false);
    ask("rake:astern"); expect(wanted(s.learn!, s.clock)).toBe(true);
    s.clock.rate = 1; ask("rake:ahead"); expect(wanted(s.learn!, s.clock)).toBe(false);
  });
});

describe("a strange sail, spoken of", () => {
  const raised = () => { const { s } = begin("learn-strange"); execute(s, "x20"); const said: string[] = []; for (let i = 0; i < 60 && !s.clock.paused; i++) said.push(...tick(s, 1)); return { s, said }; };
  it("the clock stops as she is called, and the lookout's words come before any other", () => {
    const { said } = raised(), n = said.findIndex((l) => /Sail ho/.test(l));
    expect(n).toBeGreaterThanOrEqual(0);
    expect(said.slice(0, n).join(" ")).not.toContain("The clock is stopped");
  });
  it.each(["chase her", "keep station on her", "match her speed", "intercept her", "make for her", "lay her aboard"])("\"%s\": he is told nothing of her name", (line) => {
    const a = execute(raised().s, line).join(" ");
    expect(a).not.toMatch(/Hirondelle|don't understand|what, sir/);
    expect(a).toMatch(/strange sail/i);
  });
  it("with one vessel in sight, a warning shot is for her", () => expect(execute(raised().s, "fire a warning shot").join(" ")).not.toContain("At which vessel"));
  it.each(["go towards her", "go up to her"])("\"%s\": he goes", (line) => expect(execute(raised().s, line).join(" ")).toContain("Make for the strange sail"));
  it("asked what flag she flies, he says that he sees none", () => expect(execute(raised().s, "what flag is she flying?").join(" ")).toMatch(/no colours|her colours/));
  it.each(["where away?", "is she French?", "what flag is she flying?", "can you make her out?", "friend or foe?", "how many guns has she?"])("\"%s\" is answered with what they know", (line) => {
    expect(execute(raised().s, line).join(" ")).toMatch(/strange sail/i);
  });
});
