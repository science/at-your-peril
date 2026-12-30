/**
 * "Next" with work in hand that will end, and a night whose work is done (T226; the user's UAT, 2026-12-25): "I'm in the
 * process of weighing anchor, so at minimum I would have thought it would go next to the anchor catted, but it declined
 * entirely, even though the mission should be completed basically?" And a course she cannot lie, given in the middle of a tack.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { ours } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";

function game(autoPause: "normal" | "off" = "normal") {
  const s = createSession(landingLevel(1, 29, "flood"), { scenario: "landing", seed: 1, autoPause });
  return { s, w: s.clock.world, say: (l: string) => execute(s, l).join("\n") };
}
const landed = (p: ReturnType<typeof game>) => { Object.assign(p.w.shoreParties![0]!, { where: "ashore", place: "cove", met: true }); return p.say("wait 1"); };

describe("next, with an end to wait for (T226)", () => {
  it("the anchor being weighed: runs on till she is under way, and asks nothing", () => {
    const p = game(); ours(p.w).ship.y = 2200; p.w.officers.silenced.push("setting-down", "riding-sail");
    p.say("bend the cables"); for (let i = 0; i < 40 && !tackleOf(ours(p.w)).some((a) => a.bent); i++) p.say("wait 1");
    p.say("let go the best bower"); for (let i = 0; i < 12; i++) p.say("wait 1");
    landed(p); expect(p.w.service!.ended).toBe("landed");
    expect(p.say("weigh anchor")).toMatch(/Man the capstan/);
    const work = () => tackleOf(ours(p.w)).some((a) => a.work);
    expect(work()).toBe(true); let said = "";
    for (let i = 0; i < 12 && work(); i++) { const out = p.say(p.w.officers.inquiry ? "no" : "next"); said += out; expect(out).not.toMatch(/There's no end to wait for/); }
    expect(work(), said).toBe(false);
  });

  it("the passengers landed and the boat back: the captain is told the night's work is done, and how to leave it", () => {
    const p = game();
    expect(landed(p)).toMatch(/\(The night's work is done\. Stand out to sea before daylight, or quit now to leave it\.\)/);
    expect(p.say("next")).toMatch(/First lieutenant: The night's work is done, sir, and there's nothing here to wait for\. Shall we stand out to sea\? \(stand out to sea; or quit\)/);
  });

  it("in the career he is offered no \"quit\": the night is over when she stands out to sea", () => {
    const p = game(); landed(p); p.s.inCareer = true; expect(p.say("next")).toMatch(/Shall we stand out to sea\? \(stand out to sea\)/);
  });

  it("a yes to that stands her out to sea: it ran the clock on, and he asked the same again till daylight (a play from the page, 2026-12-28)", () => {
    const p = game(); landed(p); p.say("next"); const t = p.w.t;
    const said = p.say("yes");
    expect(p.w.t).toBe(t); expect(said).toMatch(/stand her out to sea.*The night is over/s);
  });

  it("with an officer's question open and nothing in hand, his question is put again: a yes to him was taken as a yes to running on", () => {
    const p = game(); landed(p); delete (p.w as { service?: unknown }).service;
    p.w.officers.inquiry = { kind: "sweeps-tiring", role: "first-lieutenant", nature: "routine", matter: "x", at: p.w.t, facts: {}, proposal: null } as never;
    expect(p.say("next")).toMatch(/sweeps are tiring/);
    expect(p.say("next")).toMatch(/Run on until something/); // put once: a question that can wait does not hold her
  });
});

describe("a course inside the wind, given in the middle of a tack (T226)", () => {
  it("is questioned as it would be a minute later", () => {
    const p = game("off"); p.say("full and by"); p.say("wait 4"); p.say("tack"); p.say("wait 1");
    expect(ours(p.w).crew.manoeuvre?.done).toBe(false);
    expect(p.say("set a course W by N 5 cables")).toMatch(/Master: She'll not lie W by N, sir: the wind's dead ahead\. Full and by on the \w+ tack, \S+(?: by \S)?, is as near as she'll go\. Shall I keep her so, sir\?/);
    expect(p.w.officers.inquiry?.kind).toBe("cannot-lie");
  });
});

describe("our own boat on the chart and at the masthead (T226)", () => {
  it("what was pencilled of her while she was away is rubbed out when she is hoisted in", () => {
    const p = game("off"); ours(p.w).lights = "darkened"; p.say("hoist out the cutter"); p.say("wait 20");
    const id = "first-cutter"; expect(p.w.ships.some((v) => v.id === id)).toBe(true);
    chartOf(p.w).marks.push({ id: "p99", of: id, name: "the cutter", t: p.w.t, seen: p.w.t, by: "report", kind: "bearing", from: { x: 0, y: 0 }, bearing: 140 } as never);
    p.say("hoist in the cutter"); for (let i = 0; i < 20 && p.w.ships.some((v) => v.id === id); i++) p.say("wait 1"); p.say("wait 5");
    expect(chartOf(p.w).marks.filter((m) => m.of === id)).toEqual([]);
  });

  it("the masthead's report says how long she has been in sight again, not since she was first in the water", () => {
    const p = game("off"); p.say("hoist out the cutter"); p.say("wait 20");
    delete ours(p.w).boatRope; ours(p.w).ship.x -= 400; p.say("wait 1"); // away from the ship, she is in the book
    const k = ours(p.w).known!.list["first-cutter"]!; expect(k).toBeDefined();
    ours(p.w).ship.x -= 9000; // too far for the deck, and the masthead has her
    k.first.t = p.w.t - 6000; k.again = p.w.t - 120; k.deck = false; k.masthead = true;
    expect(captainFrame(p.w).reported.find((r) => r.id === "first-cutter")!.ago).toBeCloseTo(120, 3);
  });
});
