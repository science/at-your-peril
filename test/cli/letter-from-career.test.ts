/**
 * The letter in the career (T200, W4): a first command's day ended for real, the evening in the cabin, the letter partly in the captain's own words, Sir
 * Edmund's answer, and what of it stays in the career; as the terminal loop plays it, with a stand-in for Jev.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Ask } from "../../src/core/questions.ts";
import { flowLine, flowSaid, openCareer } from "../../src/cli/career-flow.ts";
import { careerMain } from "../../src/cli/play-career.ts";
import { careerStore, writeCareerDay, type CareerStore } from "../../src/cli/saves.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { papers } from "../../src/exercise/papers.ts";
import type { World } from "../../src/orders/world.ts";

const world = (name: string): World => JSON.parse(readFileSync(new URL(`../../tools/scene/days/${name}.json`, import.meta.url), "utf8")).world;
function careerAfter(name: string, alter: (w: World) => void = () => undefined): CareerStore {
  const store = careerStore("hale", mkdtempSync(join(tmpdir(), "ayp-letter-"))), c = newCareer("Thomas Hale", "parson"), w = world(name);
  const { checkpoint: _none, ...as } = c;
  alter(w); store.save({ ...c, checkpoint: as as Career }); writeCareerDay(store, w);
  return store;
}
const jev: Ask = async (about, q) => {
  if ("insult" in q) return { insult: /jobber/.test(Object.values(about)[0]!) ? 0.9 : 0, threat: 0, nonsense: 0 } as never;
  const sure = (x: string) => ({ choice: x, probabilities: { [x]: 0.95 } });
  return { chief: sure("people"), boast: 0, humble: 0, ask: sure("nothing"), fault: sure("own_fault"), dead: 2 } as never;
};
async function say(store: CareerStore, ...lines: string[]) {
  const { flow, lines: first } = openCareer(store, { own: true }), out = [...first];
  let then: unknown; for (const l of lines) { const r = await flowSaid(flow, l, jev); out.push(...r.lines); then = r.then; }
  return { flow, out, then, text: out.join(" ").replace(/\s+/g, " ") };
}

describe("the letter after the first command, in the career", () => {
  it("is written that evening, answered the day she is home, and kept; and Sir Edmund is seen before the Gazette comes", async () => {
    const store = careerAfter("clean");
    expect(store.load()!.letters).toEqual([]);
    // The day's events, and then what came of them (T214, E2).
    expect(store.load()!.log.events.map((e) => e.kind)).toEqual(["birth", "escort-struck", "escort-struck", "escort-not-possessed", "prize-taken", "people-lost", "mission-ended"]);
    const r = await say(store, "", "", "1", "The gun crews won this, and I mean to see they are thanked.", "1", "1", "1", "", "", "");
    expect(r.text).toMatch(/go below to your cabin.*Mr Kitto.*The gun crews won this.*fair copy.*forenoon of Friday the 21st.*Admiral's answer.*tomorrow, Saturday the 22nd of October, at ten in the forenoon/);
    expect(r.text).toMatch(/great satisfaction/); expect(r.text).toMatch(/The Fountain, Plymouth Dock.*They deserved it, every man of them/); expect(r.text).not.toMatch(/read out on the forecastle/);
    const c = store.load()!;
    expect(c.evening).toBeUndefined(); expect(c.firstLetter).toMatchObject({ printed: "whole", reading: { credit: "people" } }); expect(c.gazetted).toHaveLength(1);
    expect(c.letters.map((l) => l.from)).toEqual(["Thomas Hale", "Admiral Sir Edmund Carrow"]); expect(c.letters[0]!.lines.join(" ")).toContain("The gun crews won this");
    expect(papers(c).join(" ").replace(/\s+/g, " ")).toMatch(/The gun crews won this.*your most obedient humble servant, Thomas Hale/);
    const inn = await say(store, "1", "3", "1", "1"); expect(inn.text).toMatch(/recommend me to Sir Edmund.*THE SUMMONS/); expect(store.load()!.ashby).toBe("flag");
    const later = await say(store, "", ...Array<string>(6).fill("1"), "", "");
    expect(later.text).toMatch(/YOUR ORDERS.*THE GAZETTE.*read out on the forecastle.*THE PRIZE AGENT/); expect(later.text).not.toMatch(/THE LETTERS/);
    for (const l of [...r.out, ...later.out, ...papers(c)]) expect(l.length, l).toBeLessThanOrEqual(100);
  });
  it("is taken up again where it was left, when the game is closed in the middle of it", async () => {
    const store = careerAfter("clean");
    await say(store, "", "", "=We took her.");
    const r = await say(store);
    expect(r.text).toMatch(/We took her\..*(to whom is it owing|somebody to thank)/);
  });
  it("tells an officer who fired under false colours that he is superseded in answer to his own letter, and then the career has ended", async () => {
    const store = careerAfter("costly", (w) => { w.convoy!.firedUnderFalseColours = true; w.convoy!.firedUnder = "french"; });
    const r = await say(store, "", "", "1", "1", "1", "1", "1", "1", "", "", "");
    expect(r.text).toMatch(/It is in the log.*You are superseded in the command.*told me of it yourself.*Your career has ended/);
  });
  it("ends the career of a captain who insists on what no officer could send, with the day to be played again if he likes", async () => {
    const store = careerAfter("clean"), r = await say(store, "", "", "You are a jobber, sir.", "=", "1", "1", "1", "1", "", "", "");
    expect(r.text).toMatch(/stopped writing.*let it stand.*very fair.*excused from opening the next.*Your career has ended: you were superseded in the command for a letter no officer could send/);
    expect(flowLine(r.flow, "1").then).toEqual({ level: "first-command" });
    expect(store.load()!.path[0]).toBe("first-command"); expect(store.load()!.firstLetter).toBeUndefined();
  });
  it("of a day in which nothing struck is written and answered, and leaves nothing: the day is to be played again", async () => {
    const store = careerAfter("clean", (w) => { for (const v of w.ships) if (v.rulings && v !== w.ships[0]) delete v.rulings.beaten; for (const x of w.convoy!.vessels) { delete x.state; delete x.retakenBy; } });
    expect(store.load()!.missions["first-command"]!.outcome).toBe("empty");
    expect(store.load()!.log.events.map((e) => e.kind)).toEqual(["birth", "mission-ended"]);
    const before = store.load()!, r = await say(store, "", "", "1", "1", "1", "1", "1", "1", "", "", "");
    expect(r.text).toMatch(/am disappointed.*Play it again/);
    const { evening: _e, ...rest } = before; expect(store.load()).toEqual(rest);
  });
  it("in a sloop taken by the French has no cabin to be written in: the clerk's stands", () => {
    const store = careerAfter("costly", (w) => { w.convoy!.ended = "taken"; });
    expect(store.load()!.evening).toBeUndefined(); expect(store.load()!.letters).toHaveLength(1);
  });
  it("is played by the agent's harness a line at a time, and asks about nothing twice", async () => {
    const root = mkdtempSync(join(tmpdir(), "ayp-letter-")), asked: string[] = [], ask: Ask = async (about, q) => { asked.push(Object.values(about)[0]!); return jev(about, q); };
    await careerMain(["new", "hale"], root); await careerMain(["say", "hale", "1", "Thomas Hale"], root);
    const store = careerStore("hale", join(root, "games", "career-hale")); writeCareerDay(store, world("clean"));
    const flow = join(root, "games", "career-hale", "flow.json"); (await import("node:fs")).writeFileSync(flow, "{}");
    await careerMain(["say", "hale"], root, () => 1, { ask });
    for (const l of ["", "", "The people did it.", "1"]) await careerMain(["say", "hale", l], root, () => 1, { ask });
    expect((await careerMain(["look", "hale"], root, () => 1, { ask })).join(" ")).toMatch(/The people did it\./);
    expect(asked).toHaveLength(1);
  });
});
