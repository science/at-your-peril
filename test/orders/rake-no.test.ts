/**
 * Playtest (2026-12-11, seeds 1 and 2; the user's own journal): the master asked whether to turn away from being
 * raked, was told no, and asked again a minute later with the words changed from "she'll cross our bow" to "she's
 * raking us", and again from bow to stern. One matter for the one ship, whichever end and whether now or coming:
 * after a no he waits as for any danger told no, five minutes and more.
 *
 * T261 (the user, 2026-12-28: "pausing everytime we are about to get raked after the captain answers "no" to one of these
 * questions is quite annoying and disruptive"): asked once for each ship in a fight. Told no, or no answer given and the
 * captain holding on, he only says it, and normal auto-pause runs on.
 */
import { describe, expect, it } from "vitest";
import { answerQuestion, closeInquiry } from "../../src/orders/officers.ts";
import { ours, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { engaged, sail } from "./support.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { KNOT } from "../../src/core/units.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { describeEvent } from "../../src/present/text.ts";
import { interrupts } from "../../src/time/controller.ts";
import { beatRetreat, beatToQuarters } from "../../src/orders/quarters.ts";

const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;

const asked = (events: GameEvent[]) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === "rake-coming");

describe("the raking question, told no", () => {
  it("is not asked again within five minutes, though she comes to rake us now, or across the other end", () => {
    const w = engaged({ east: -400, south: -120 });
    closeInquiry(w);
    const her = target(w).ship;
    her.heading = 180;
    her.u = 3;
    expect(asked(sail(w, 20))).toHaveLength(1);
    answerQuestion(w, false);
    // Now she lies across our stern, her broadside on it: raking us, not coming to.
    const me = ours(w).ship;
    her.x = me.x - 300 * Math.sin((me.heading * Math.PI) / 180);
    her.y = me.y - 300 * Math.cos((me.heading * Math.PI) / 180);
    her.heading = me.heading + 90;
    her.u = 0;
    expect(asked(sail(w, 290))).toEqual([]);
  });

  it("our own rake in hand: he does not offer to turn away from hers (the coordinator's default 6, 2026-12-19)", () => {
    const w = engaged({ east: -400, south: -120 });
    closeInquiry(w);
    const her = target(w).ship;
    her.heading = 180;
    her.u = 3;
    issueOrder(w, { kind: "chase", target: "target", name: her.name, how: "rake" });
    expect(asked(sail(w, 20))).toEqual([]);
  });

  it("'bear up and rake her' with too little way on her to make the turn is refused, with the reason (the coordinator's default 6, 2026-12-19)", () => {
    const w = engaged({ east: -400, south: -120 });
    closeInquiry(w);
    Object.assign(ours(w).ship, { u: 1.5 * KNOT, v: 0 });
    const c = compileDirective(w, { intent: { kind: "rake", target: "target" } } as never) as { specs?: unknown[]; error?: string };
    expect(c.specs).toBeUndefined();
    expect(c.error).toMatch(/^We've only one and a half knots of way on her, sir: too little to turn across her stern\. Let her gather way first\.$/);
  });
});

/** She lies across our stern, her broadside on it, wherever we go; the other officers' questions put by. */
function hanging(w: World, seconds: number): GameEvent[] {
  const out: GameEvent[] = [], me = ours(w).ship, her = target(w).ship;
  for (let i = 0; i < seconds; i++) {
    const a = (me.heading * Math.PI) / 180;
    Object.assign(her, { x: me.x - 300 * Math.sin(a), y: me.y - 300 * Math.cos(a), heading: (me.heading + 90) % 360, u: 0, v: 0, r: 0 });
    out.push(...sail(w, 1).filter((e) => e.data?.kind === "rake-coming" || e.data?.kind === "rake-officer"));
    if (w.officers.inquiry && w.officers.inquiry.kind !== "rake-coming") closeInquiry(w);
  }
  return out;
}
const fight = (): World => { const w = engaged({ east: -400, south: -120 }); closeInquiry(w); return w; };
const said = (w: World, events: GameEvent[]) => events.map((e) => describeEvent(e, w)!);
const TAKE_IT = "If you intend to close with her, we'll just have to take it. If you want me to turn away from the fire, just say so.";

describe("raking fire told once (T261)", () => {
  it("the first time he says what it is, and that it is the captain's to take it or turn away", () => {
    const w = fight();
    expect(said(w, hanging(w, 20))).toEqual([`Master: The Target is raking us across the stern, sir! ${TAKE_IT}`]);
    const v = engaged({ east: -400, south: -300 }), her = target(v).ship; // she crosses our wake in a minute or two
    closeInquiry(v);
    her.heading = 180;
    her.u = 3;
    expect(said(v, asked(sail(v, 60)))[0]).toBe(`Master: The Target looks to be on course to rake us, sir. ${TAKE_IT}`);
  });

  it.each([["told no", (w: World) => { answerQuestion(w, false); }], ["the captain holding on, his own order given", (w: World) => { closeInquiry(w); }]])("%s: never asked again in the fight, but said now and then, and normal auto-pause runs on", (_how, answer) => {
    const w = fight();
    hanging(w, 20);
    answer(w);
    const later = hanging(w, 1500);
    expect(asked(later)).toEqual([]);
    expect(said(w, later).length).toBeGreaterThanOrEqual(1);
    expect(said(w, later).length).toBeLessThanOrEqual(4);
    expect(new Set(said(w, later))).toEqual(new Set(["Master: The Target is raking us across the stern, sir!"]));
    for (const e of later) {
      for (const rate of [1, 20, Infinity]) expect(interrupts(e, rate, "normal"), `x${rate}`).toBe(false);
      expect(interrupts(e, 1, "aggressive")).toBe(true);
    }
  });

  it("a new fight, the people sent from quarters and beaten to them again: asked once more", () => {
    const w = fight();
    hanging(w, 20);
    answerQuestion(w, false);
    beatRetreat(w);
    beatToQuarters(w);
    ours(w).quarters!.readyAt = w.t;
    expect(asked(hanging(w, 700))).toHaveLength(1);
  });

  it("told yes, he may ask again when she comes to rake us again, in fewer words", () => {
    const w = fight();
    hanging(w, 20);
    answerQuestion(w, true);
    const again = asked(hanging(w, 200));
    expect(again.length).toBeGreaterThanOrEqual(1);
    expect(said(w, again)[0]).toMatch(/^Master: The Target is raking us across the stern, sir! Shall we alter course \w+ points? to (starboard|larboard), sir\?$/);
    answerQuestion(w, false);
    expect(asked(hanging(w, 1500))).toEqual([]);
  });

  it("asked what he would advise after the no, the master offers the turn still", () => {
    const w = fight();
    hanging(w, 20);
    answerQuestion(w, false);
    hanging(w, 1);
    expect(execute(createSession(w, { autoPause: "off" }), "what would you advise?").join(" ")).toMatch(/raking us across the stern, sir! Shall we alter course/);
  });

  it("the officer offered to the guns she will rake does not stop the clock", () => {
    const e = { t: 0, type: "Inquiry", significance: 1, data: { kind: "rake-officer" } } as GameEvent;
    for (const rate of [1, 20, Infinity]) expect(interrupts(e, rate, "normal")).toBe(false);
    expect(interrupts(e, 1, "aggressive")).toBe(true);
  });
});

describe("the captain's words for it", () => {
  const raked = () => { const w = fight(); hanging(w, 20); return { w, s: createSession(w, { autoPause: "normal" }) }; };
  it.each(["turn away from the fire", "turn away", "yes, turn us away", "turn her away from her fire"])("%s: he turns her", (line) => {
    const { w, s } = raked();
    expect(execute(s, line).join(" ")).toMatch(/^Master: Aye aye, sir: I'll /);
    expect(ours(w).order?.spec).toMatchObject({ kind: "steer", rake: "target" });
  });
  it.each(["we'll take it", "we'll just have to take it", "I intend to close with her", "hold on", "no"])("%s: he holds on", (line) => {
    const { w, s } = raked();
    expect(execute(s, line).join(" ")).toBe("Master: Aye aye, sir. We'll hold on, then, and take it.");
    expect(w.officers.inquiry).toBeNull();
  });
  it("said later, long after the no: he turns her then", () => {
    const { w, s } = raked();
    execute(s, "no");
    hanging(w, 5);
    expect(execute(s, "turn away from the fire").join(" ")).toMatch(/^Master: Aye aye, sir: I'll /);
    expect(ours(w).order?.spec).toMatchObject({ kind: "steer", rake: "target" });
  });
  it("with nobody raking us, he says so", () => {
    const w = engaged({ south: 600 });
    closeInquiry(w);
    sail(w, 2);
    expect(execute(createSession(w), "turn away from the fire").join(" ")).toBe("Master: There's nobody raking us just now, sir. Give me a course, and I'll turn her.");
  });
});
