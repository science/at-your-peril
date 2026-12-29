/**
 * "Make for the anchorage", said after an order to anchor (found in an agent's play of the landing night, 2026-12-28): the master gave the anchoring up. The two
 * orders have one end, and the second does not undo the first: src/orders/same-berth.ts. Through the parser offline (`execute`) and as the live game reads it (`submit`).
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";

const play = (w: World, scenario: string) => {
  const s = createSession(w, { scenario, seed: 1, autoPause: "off" });
  return { w, v: ours(w), say: (l: string) => execute(s, l).join("\n"), live: async (l: string) => (await submit(s, l)).join("\n") };
};
const atSea = () => play(anchorageLevel(1), "anchorage");
/** At the anchorage, or so far north of it (m), being brought to an anchor by this order. */
const comingTo = (order = "anchor here", north = 0) => {
  const p = atSea(), place = p.w.levelOrders!.places!.find((x) => x.anchor)!;
  p.say("have the cables bent"); p.say("wait 14");
  Object.assign(p.v.ship, { x: place.x, y: place.y + north }); delete p.w.reckoned;
  p.say(order);
  expect(p.v.comingTo).toBeDefined();
  return p;
};
const down = (p: ReturnType<typeof atSea>) => tackleOf(p.v).some((a) => a.where === "down");

describe("sent to the place she is to be anchored at", () => {
  it.each(["execute", "submit"])("coming to short of it, he makes for the anchorage and anchors her there (%s)", async (way) => {
    const p = atSea();
    p.say("have the cables bent"); p.say("wait 1"); p.say("anchor here");
    const said = way === "submit" ? await p.live("make for the anchorage") : p.say("make for the anchorage");
    expect(said).toMatch(/Make for the anchorage, aye aye, sir\. I'll bring her to an anchor when we're there\./);
    expect(p.say("wait 1")).not.toMatch(/not bring her to an anchor/);
    for (let i = 0; i < 12 && !down(p); i++) p.say("wait 10");
    expect(down(p)).toBe(true);
  });

  it("standing on for nine fathoms, with none near, he keeps the depth for the anchorage", () => {
    const p = atSea();
    p.say("have the cables bent"); p.say("wait 1"); p.say("anchor in nine fathoms");
    expect(p.v.comingTo?.phase).toBe("standing-on");
    expect(p.say("make for the anchorage")).toMatch(/I'll bring her to an anchor in nine fathoms when we're there\./);
    expect(p.v.comingTo).toBeUndefined(); expect(p.v.anchorThere).toMatchObject({ depth: 9 * FATHOM });
  });

  it("on his way to nine fathoms at the anchorage, he says so and goes on to his berth", () => {
    const p = comingTo("anchor in nine fathoms", 300);
    expect(p.v.comingTo?.phase).toBe("to-berth");
    expect(p.say("make for the anchorage")).toMatch(/That's where I'm bringing her to an anchor now, sir\./);
    expect(p.v.comingTo).toMatchObject({ phase: "to-berth", depth: 9 * FATHOM });
  });

  it("told it twice, he keeps the anchoring ordered with the first", () => {
    const p = atSea();
    p.say("make for the anchorage and anchor there in nine fathoms"); p.say("wait 1");
    expect(p.say("make for the anchorage")).toMatch(/I'll bring her to an anchor in nine fathoms when we're there/);
    expect(p.v.anchorThere).toMatchObject({ depth: 9 * FATHOM });
    expect(p.v.anchorThere?.order).toBe(p.v.order?.id);
  });

  it("the anchoring for a place that is no anchorage is kept likewise", () => {
    const p = play(landingLevel(2, 29, "flood"), "landing");
    p.say("make for the cove and anchor there"); p.say("wait 1");
    expect(p.say("make for the cove")).toMatch(/I'll bring her to an anchor when we're there/);
  });

  it.each(["execute", "submit"])("coming to at the anchorage, he says so and goes on with it (%s)", async (way) => {
    const p = comingTo(), before = p.v.comingTo;
    const said = way === "submit" ? await p.live("make for the anchorage") : p.say("make for the anchorage");
    expect(said).toMatch(/Master.*: That's where I'm bringing her to an anchor now, sir\./);
    expect(p.v.comingTo).toBe(before);
    p.say("wait 10");
    expect(down(p)).toBe(true);
  });

  it("riding there, he says that she is there, and does not ask to weigh", () => {
    const p = comingTo();
    p.say("wait 25");
    expect(p.v.comingTo).toBeUndefined();
    expect(p.say("make for the anchorage")).toMatch(/We're at the anchorage now, sir, and riding to the best bower\./);
    expect(p.w.officers.inquiry).toBeNull();
    expect(p.v.anchorThere).toBeUndefined();
  });
});

describe("sent anywhere else", () => {
  it("the anchoring is given up, and he says so, as before", () => {
    const p = atSea();
    p.say("have the cables bent"); p.say("wait 14"); p.say("anchor in nine fathoms"); p.say("steer north");
    expect(p.say("wait 1")).toMatch(/We'll not bring her to an anchor, then, sir\./);
    expect(p.v.anchorThere).toBeUndefined();
  });
  it("and another place takes the anchoring ordered for the first", () => {
    const p = play(landingLevel(2, 29, "flood"), "landing");
    p.say("make for the cove and anchor there"); p.say("wait 1");
    const other = p.w.levelOrders!.places!.find((x) => !/cove/.test(x.name));
    if (other) p.say(`make for ${other.name}`); else p.say("make for a mile north of the cove");
    p.say("wait 1");
    expect(p.v.anchorThere).toBeUndefined();
  });
});
