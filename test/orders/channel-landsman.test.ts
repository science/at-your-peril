/**
 * The pilot's channel as a landsman played it from the pages, who did what his officers told him (docs/review/mission-2-newcomer-3.md, 2026-12-30), with what the second
 * newcomer of that night met in the same place: things said that were not so, and questions put to him for no purpose.
 */
import { describe, expect, it } from "vitest";
import { alertsOf, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { channelStage } from "../../src/orders/channel.ts";
import { outOrders } from "../../src/orders/channel-aims.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { shutIn } from "../../src/orders/channel-sand.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { seatedIn } from "../../src/orders/seats.ts";
import { at, inPool, lightAnswered, say, until } from "../support/pool.ts";

const OUT = PILOTS_LINE + 180;
/** The four ashore, and as many of the soldiers aboard as there will be. */
function ashore(w: World): void {
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  Object.assign(soldiersOf(w)!, { where: "ship" }); w.service!.ended = "landed";
}
/** Under way for the bar under her topsails, `along` the line, the four ashore. */
function goingOut(along: number, t = at(18, 40)): { s: Session; w: World } {
  const { s, w } = inPool(t), me = ours(w);
  ashore(w);
  for (const a of me.anchors!) if (a.where === "down") Object.assign(a, { where: "bow" });
  delete me.crew.moored; 
  Object.assign(me.ship, onTheLine(along), { heading: OUT, u: 1.5, v: 0, r: 0 });
  say(s, "set the topsails"); say(s, "steer north by west"); say(s, "wait 3");
  w.officers.inquiry = null; delete w.levelOrders!.proposed;
  return { s, w };
}
const RUN_ON = /Run on until something turns up/;

describe("next, in the channel", () => {
  it("under way for the bar it runs on, and asks nothing: she is on her way out", () => {
    const { s, w } = goingOut(-900), t = w.t;
    expect(channelStage(w)).toBe("line");
    s.clock.autoPause = "normal";
    expect(say(s, "next") + say(s, "next")).not.toMatch(RUN_ON);
    expect(w.t).toBeGreaterThan(t);
  });
  it("shut in at her anchor for the night it runs on to whatever comes, as he was told that it would", () => {
    const { s, w } = inPool(at(20, 30));
    ashore(w); say(s, "wait 15"); const t = w.t; s.clock.autoPause = "normal"; w.officers.inquiry = null; delete w.levelOrders!.proposed;
    expect(say(s, "next") + say(s, "next")).not.toMatch(RUN_ON);
    expect(w.t).toBeGreaterThan(t);
  });
});

describe("the anchor coming up, and her head ordered out already", () => {
  it("he is not asked again to have her steer the way out", () => {
    const { s, w } = inPool(at(18, 30));
    ashore(w); w.officers.inquiry = null; ours(w).ship.heading = OUT;
    say(s, "wait 15"); say(s, "turn her head to north by west"); say(s, "wait 3"); w.officers.inquiry = null;
    say(s, "weigh anchor");
    expect(ours(w).anchors!.some((a) => a.work?.kind === "heave")).toBe(true);
    expect(outOrders(w, false)).toEqual([]);
  });
});

describe("the night's work over, with the jolly boat pulling after her", () => {
  /** Hove to outside, the boat on her way. */
  const outside = () => {
    const g = goingOut(-2600);
    say(g.s, "heave to"); say(g.s, "wait 4");
    g.w.officers.inquiry = null; delete g.w.levelOrders!.proposed;
    g.s.clock.paused = true;
    expect(channelStage(g.w)).toBe("offing");
    return g;
  };
  const leaves = (s: Session) => alertsOf(s).filter((a) => /nothing more for us to do/.test(a.text));
  it("he is not told that there is nothing more to do till she is aboard", () => {
    const { s, w } = outside(), p = onTheLine(-1900);
    expect(leaves(s)).toHaveLength(1);
    w.channel!.guide = { stage: "coming", want: "lie", x: p.x, y: p.y };
    expect(leaves(s)).toHaveLength(0);
  });
  it("in the career there is one thing to be done, and it is to stand out to sea", () => {
    const { s } = outside();
    s.inCareer = true;
    expect(leaves(s)[0]!.answers).toEqual(["stand out to sea"]);
    expect(leaves(s)[0]!.text).not.toMatch(/leave it there/);
  });
});

describe("the four seated in the cutter before the light has shown", () => {
  it("he is told that she waits for it and for his word, and is asked for it as soon as the light is answered", () => {
    const { s, w } = inPool(at(16, 15));
    const told = say(s, "put the passengers in the cutter") + until(s, () => seatedIn(w)?.left === 0, 20);
    expect(told).not.toMatch(/as soon as their friends' light shows/);
    expect(told).toMatch(/ask for your word/);
    expect(say(s, "where are the passengers?") + say(s, "where is the cutter?")).not.toMatch(/as soon as their friends' light/);
    lightAnswered(w); w.officers.inquiry = null; ours(w).lights = "darkened";
    expect(say(s, "wait 2")).toMatch(/The passengers are in the cutter, sir: are they to go in\?/);
  });
  it("ordered in before it, she does go as soon as it shows", () => {
    const { s } = inPool(at(16, 15));
    say(s, "put the passengers in the cutter");
    expect(say(s, "land the passengers at the cove")).toMatch(/light/);
  });
});

describe("what he asks", () => {
  it("what am I looking for? with the marks to be found and no light due for hours is of the marks", () => {
    const { s, w } = inPool(at(14, 45)), me = ours(w);
    for (const a of me.anchors!) if (a.where === "down") Object.assign(a, { where: "bow" });
    delete me.crew.moored; Object.assign(me.ship, onTheLine(-3600, 600));
    for (const line of ["what am I looking for?", "what are we looking for?"]) {
      const said = say(s, line);
      expect(said).toMatch(/spire|tree|marks/); expect(said).not.toMatch(/flashes/);
    }
  });
  it("and in the evening it is of the light", () => {
    const { s } = inPool(at(16, 40));
    expect(say(s, "what are we looking for?")).toMatch(/flashes/);
  });
  it("what boats do we have? names all three", () => {
    const { s } = inPool(at(16, 15));
    const said = say(s, "what boats do we have?");
    for (const b of [/cutter/, /jolly boat/, /launch/]) expect(said).toMatch(b);
  });
});

describe("the last page of the night", () => {
  it("in the career its button goes on, for the story does; alone, it leaves the level", () => {
    for (const [career, words] of [[true, "Go on"], [false, "Leave the level"]] as const) {
      const { s } = goingOut(-2600);
      if (career) s.inCareer = true;
      say(s, "stand out to sea"); if (!s.dayEnded) say(s, "yes");
      expect(s.dayEnded).toBe(true);
      expect(s.readings!.at(-1)!.buttons!.map((b) => b.words)).toEqual([words]);
    }
  });
});

describe("shut in at her anchor, and told that she will sit down there", () => {
  it("the pilot does not go on telling him in how many minutes", () => {
    const { s, w } = inPool(at(17, 0)), me = ours(w), losing = () => pilotageChecks(w).some((f) => f.kind === "losing-water");
    ashore(w); say(s, "wait 15"); me.ship.u = me.ship.v = 0;
    expect(me.crew.moored).toBeTruthy();
    let before = 0, after = 0;
    for (let t = at(17, 30); t < at(21, 0); t += 300) { w.t = t; delete me.pilotSeen; if (losing()) shutIn(w) ? after++ : before++; }
    expect(before).toBeGreaterThan(0); expect(after).toBe(0);
  });
});
