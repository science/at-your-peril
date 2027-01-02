/** A harbour of mission 2's week looked into by the captain himself (docs/design/the-captain-aloft.md, 7; T312): asked when she is off it, gone up to, and what he made out written in the week. */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { careerAtService } from "../../src/cli/career.ts";
import { startLevel } from "../../src/cli/game.ts";
import { lookDayOf } from "../../src/cli/look-in-level.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute, tick, type Session } from "../../src/cli/session.ts";
import { openWeek, weekLine, weekOpen } from "../../src/cli/week-flow.ts";
import { landingEnded, lookEnded, playedInHand } from "../../src/exercise/service.ts";
import { companyOf, councilFacts } from "../../src/exercise/council-facts.ts";
import { createWeek, type Temptation, type Week } from "../../src/exercise/week.ts";
import { lookPlayed, reportDay } from "../../src/exercise/week-day.ts";

import { resume } from "../../src/time/controller.ts";

const text = (lines: string[]) => lines.join(" ").replace(/\s+/g, " ");
const LUGGER: Temptation = { id: "privateer", kind: "privateer", district: "brehat", harbour: "brehat", state: "there" };
const calm = (w: Week, there: Temptation[] = [LUGGER]) => { w.weather = w.weather.map(() => ({ from: 250, force: 3 })); w.temptations = structuredClone(there); return w; };
/** A career in the week, and she off Bréhat in the forenoon with the look laid off. */
function offBrehat(hour = "10 am") {
  const store = careerStore("look", mkdtempSync(join(tmpdir(), "look-"))), c = landingEnded({ ...careerAtService("James Darrow"), path: ["a-particular-service"] }, "landed", 3); calm(c.service!.week!); delete c.service!.evening; store.save(c);
  const { flow } = openCareer(store), say = (l: string) => flowLine(flow, l);
  say("sail to brehat"); say(`wait till ${hour} on thursday`); say("look into brehat");
  return { store, flow, say, asked: say("go") };
}
const command = (s: Session, line: string) => { resume(s.clock); return execute(s, line); };
const run = (s: Session, seconds: number) => { const t = s.clock.world.t + seconds; while (s.clock.world.t < t && !s.dayEnded) { resume(s.clock); tick(s, 0.25); } };

describe("a harbour looked into for himself, from the week", () => {
  it("is asked of him off the place, played with what the week has there, and written down as he saw it", () => {
    const { store, say, asked } = offBrehat("3 pm");
    expect(text(asked.lines)).toMatch(/Bréhat's under our lee.*within a mile and a half of them your place would be on deck.*Will you go up and look for yourself, or shall I\? 1\. Go up to the crosstrees.*2\. Leave it to them/);
    const up = say("1"); expect(up.then).toEqual({ level: "look-in", service: true }); expect(store.load()!.service!.pending!.choice.kind).toBe("look");
    const day = lookDayOf(store.load())!; expect(day).toMatchObject({ day: 3, first: 29, t: 25200, ship: "Pelican", contents: { guns: true, lying: "privateer" } });
    const r = startLevel("look-in", { seed: 1, autoPause: "normal", station: null, save: "look", dir: store.where.replace(/\/[^/]*$/, ""), replay: null, service: true }); if ("error" in r) throw new Error(r.error);
    const s = r.session, l = s.clock.world.look!; expect(text(r.lines)).toMatch(/the 1st of December 1796, at three o'clock in the afternoon/);
    command(s, "go aloft"); run(s, 220); command(s, "study battery"); command(s, "study masts"); expect(l.found).toEqual(["battery", "vessel"]);
    command(s, "come down"); run(s, 300); command(s, "yes"); expect(s.dayEnded).toBe(true);
    const kept = store.load()!, w = kept.service!.week!, log = w.log.at(-1)!; expect(kept.service!.pending).toBeUndefined();
    expect(log).toMatchObject({ how: "in-hand", outcome: "looked" }); expect(log.words).toMatch(/You looked into Bréhat from the crosstrees at three o'clock in the afternoon, sir, and this is what you found there: a privateer lugger at anchor\. You counted two guns\./);
    expect(w.temptations[0]!.known).toBeDefined();
    // Back at the chart he is told of it, and the week goes on from an hour and a half after.
    const back = openCareer(store); expect(text(back.lines)).toMatch(/You looked into Bréhat from the crosstrees.*half past four/i); expect(text(flowLine(back.flow, "brehat").lines)).toMatch(/privateer lugger/);
  });
  it("on the ebb in the forenoon her hull never opens: the notes have her masts, and that her hull was not seen", () => {
    const { store, say } = offBrehat(); say("1");
    const r = startLevel("look-in", { seed: 1, autoPause: "normal", station: null, save: "look", dir: store.where.replace(/\/[^/]*$/, ""), replay: null, service: true }); if ("error" in r) throw new Error(r.error);
    const s = r.session; command(s, "go aloft"); run(s, 220); command(s, "study masts"); run(s, 900); command(s, "study masts"); expect(s.clock.world.look).toMatchObject({ found: [], rigs: ["vessel"] });
    command(s, "come down"); run(s, 300); command(s, "yes"); const w = store.load()!.service!.week!;
    expect(w.log.at(-1)!.words).toMatch(/You looked into Bréhat from the crosstrees.*sir\. Two masts over the land, and no yards across them: a lugger or a chasse-marée, by her rig\. Her hull was not seen\./); expect(w.log.at(-1)!.words).not.toMatch(/privateer/); expect(w.temptations[0]!.known).toBeUndefined();
  });
  it("left to the officers, or left before it was over, is their look, as it always was", () => {
    const a = offBrehat("3 pm"); expect(text(a.say("2").lines)).toMatch(/We looked into Bréhat .*: a privateer lugger at anchor.*We counted two guns in/);
    const b = offBrehat("3 pm"); b.say("1"); const again = openCareer(b.store); expect(text(again.lines)).toMatch(/you began to look into it, and left it.*1\. Look into it again.*2\. Leave it to the officers/);
    expect(text(flowLine(again.flow, "2").lines)).toMatch(/We looked into Bréhat .*: a privateer lugger at anchor/);
    const c = offBrehat(); expect(text(c.say("3").lines)).toMatch(/THE PLAN.*Look into Bréhat/);
  });
  it("left to the officers on the ebb, is her masts and no hull, in the report, on the chart and at the council; and they say when there will be more", () => {
    const a = offBrehat(), told = text(a.say("2").lines), w = a.store.load()!.service!.week!, log = w.log.at(-1)!;
    expect(told).toMatch(/We looked into Bréhat .*, sir\. Two masts over the land, and no yards across them.*Her hull was not seen\. There'll be more of her to be seen on the flood\..*We counted two guns/); expect(told).not.toMatch(/privateer|nothing armed/);
    expect(log).toMatchObject({ how: "reported", missed: true }); expect(w.temptations[0]!.known).toBeUndefined(); expect(text(flowLine(a.flow, "brehat").lines)).toMatch(/Two masts over the land.*on the flood/);
    expect(JSON.stringify(councilFacts(w, companyOf(null, w)))).toMatch(/In Bréhat.*Two masts over the land.*on the flood/);
    const b = offBrehat(); b.say("1"); expect(text(flowLine(openCareer(b.store).flow, "2").lines)).toMatch(/Two masts over the land.*Her hull was not seen/);
  });
  it("with the ship lost on the rocks, is the end of his career", () => {
    const { store, say } = offBrehat(); say("1"); const c = lookEnded(store.load()!, { lies: false, guns: 0, soldiers: "none" }, { rock: true, floats: false, seen: true, bilged: true });
    expect(c.ended).toMatch(/loss of the Pelican/); expect(c.service!.evening).toMatch(/stayed so close to the rocks to look into a harbour/);
  });
  it("is put to him on the chart's page, and only in a career", () => {
    const week = (inHand: boolean) => { const { flow } = openWeek(3, { hours: true }); calm(flow.week); if (inHand) flow.inHand = playedInHand; for (const l of ["sail to brehat", "wait till 10 am on thursday", "look into brehat", "go"]) weekLine(flow, l); return flow; };
    expect(weekOpen(week(true))!.question!.answers[0]).toBe("Go up to the crosstrees and look for yourself."); expect(weekOpen(week(false))!.question).toBeUndefined();
  });
});

describe("what he did not make out", () => {
  const look = { kind: "look", district: "brehat", harbour: "brehat" } as const;
  const week = (there: Temptation[] = [LUGGER]) => { const w = calm(createWeek(3, 30, { hours: true }), there); w.hours!.at = 34; w.day = 2; w.station = "brehat"; w.hours!.legs = [{ kind: "harbour", district: "brehat", harbour: "brehat" }]; return w; };
  it("is not known, and nothing tells him that there was anything", () => {
    const own = { lies: false, guns: 0, soldiers: "none" } as const, a = week(), b = week([]), said = lookPlayed(a, look, own).words;
    expect(said).toMatch(/did not make out what lies there/); expect(said).toBe(lookPlayed(b, look, own).words); expect(a.temptations[0]!.known).toBeUndefined();
  });
  it("but for her masts over the land: the notes have those, that her hull was not seen, and no more", () => {
    const masts = "Two masts over the land, and no yards across them: a lugger or a chasse-marée, by her rig. Her hull was not seen.", a = week(), said = lookPlayed(a, look, { lies: false, masts, guns: 2, soldiers: "none" }).words;
    expect(said).toMatch(/You looked into Bréhat from the crosstrees at .*, sir\. Two masts over the land.*Her hull was not seen\. You counted two guns\./); expect(said).not.toMatch(/privateer|did not make out/);
    expect(a.temptations[0]!.known).toBeUndefined(); expect(a.log.at(-1)).toMatchObject({ missed: true, masts });
    expect(JSON.stringify(councilFacts(a, companyOf(null, a)))).toMatch(/In Bréhat.*Two masts over the land.*Her hull was not seen/); expect(JSON.stringify(councilFacts(a, companyOf(null, a)))).not.toMatch(/Nobody has made out what lies in Bréhat/);
  });
  it("costs what the officers' look costs, by the same dice", () => {
    const a = week(), b = week(); lookPlayed(a, look, { lies: true, guns: 2, soldiers: "none" }); reportDay(b, look); expect(a.attention).toEqual(b.attention); expect(a.hours!.owes).toBe(b.hours!.owes); expect(a.known.map((k) => k.text)).toEqual(b.known.map((k) => k.text));
  });
});
