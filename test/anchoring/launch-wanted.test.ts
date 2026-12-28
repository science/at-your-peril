/**
 * The stream anchor to be carried out, and the launch not free for it (the captain who does as he is told, 2026-12-28): aground with the cutter on the boat rope, the first
 * lieutenant asked every minute to carry it out, and answered each yes with "The launch is away, sir", and she was on the booms.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { aimAbout, ANCHORS } from "../../src/orders/kept.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { aground, setTide } from "./support.ts";

function until(w: World, minutes: number, done: () => boolean): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < minutes * 120 && !done(); i++) out.push(...stepWorld(w));
  return out;
}
/** Hard aground, a boat of hers hoisted out and lying on the boat rope with nothing in hand. */
function ashore(boat: string) {
  const { w, v } = aground(0.4), s = createSession(w, { autoPause: "off" }), stream = tackleOf(v).find((a) => a.id === "stream")!;
  w.officers.enabled = false;
  w.officers.inquiry = null;
  hoistOut(w, boat); until(w, 30, () => v.boatRope?.vessel === boat && !v.boats.work);
  expect(v.boatRope?.vessel).toBe(boat);
  return { w, v, s, stream, say: (l: string) => execute(s, l).join("\n"), offers: () => { Object.assign(w.officers, { enabled: true, memory: {}, inquiry: null }); }, offered: (es: GameEvent[]) => es.filter((e) => e.type === "Inquiry" && e.data?.kind === "stream-offered") };
}
/** The launch gone off a while. */
function launchAway() {
  const p = ashore("launch"), b = boatVessel(p.w, "launch")!;
  p.v.boatRope = null;
  b.officer = { kind: "boat", duty: "lying-to", since: p.w.t, course: [], leg: 0, plan: "bare poles", clear: true, sheer: 0, standingOff: false, runIn: false, say: [] };
  b.ship.x += 300;
  return { ...p, back: () => { p.w.officers.inquiry = null; b.officer = null; p.v.boatRope = { vessel: "launch", x: 0, y: -6 }; } };
}

describe("the stream anchor, and the launch not free to carry it", () => {
  it("the cutter lying on the boat rope is veered astern for her, and the anchor goes out", () => {
    const p = ashore("first-cutter"); p.offers();
    expect(p.offered(until(p.w, 8, () => p.w.officers.inquiry !== null))).toHaveLength(1);
    expect(p.say("yes")).toMatch(/Aye aye, sir: the launch will have the stream anchor laid out a cable's length astern in about/);
    expect(p.stream.where).toBe("laying-out");
    // Not till the launch takes the water: veered at the order, with a party waiting to go in her she was hauled up and veered again (seed 5).
    expect(p.v.boatRope?.vessel).toBe("first-cutter");
    const es = until(p.w, 40, () => p.stream.where === "down");
    expect(p.offered(es)).toHaveLength(0); expect(es.filter((e) => e.type === "BoatVeered")).toHaveLength(1);
    expect(boatOfficerOf(boatVessel(p.w, "first-cutter"))?.duty).toBe("in-tow");
    expect(p.stream.where).toBe("down");
  });

  it("the launch away, he does not offer what cannot be done; he does when she is back", () => {
    const p = launchAway(); p.offers();
    expect(p.offered(until(p.w, 12, () => false))).toHaveLength(0);
    p.back();
    expect(p.offered(until(p.w, 3, () => p.w.officers.inquiry !== null))).toHaveLength(1);
  });

  it("ordered with the launch away, it is kept, and done when she is back, with nothing more asked", () => {
    const p = launchAway(); p.offers();
    expect(p.say("carry out the stream anchor astern")).toMatch(/The launch is away, sir: I'll have the stream anchor carried out as soon as she's back\./);
    expect(aimAbout(p.w, ANCHORS)).toMatchObject({ want: "lay-out", anchor: "stream" });
    expect(p.say("orders")).toMatch(/The stream anchor to be carried out.*the launch is wanted for it/);
    expect(p.offered(until(p.w, 12, () => false))).toHaveLength(0);
    p.back();
    const es = until(p.w, 2, () => p.stream.where === "laying-out");
    expect(es.map((e) => describeEvent(e, p.w)).join("\n")).toMatch(/First lieutenant: The launch is free, sir, and she'll have the stream anchor laid out astern in about/);
    expect(aimAbout(p.w, ANCHORS)).toBeUndefined();
  });

  it("belayed, or she floats first, it is not carried out", () => {
    const p = launchAway(); p.offers(); p.say("carry out the stream anchor astern");
    expect(p.say("belay that")).not.toMatch(/cable will be bent/); expect(aimAbout(p.w, ANCHORS)).toBeUndefined();
    p.say("carry out the stream anchor astern"); expect(aimAbout(p.w, ANCHORS)).toBeDefined();
    setTide(p.w, 6); const es = until(p.w, 10, () => !aimAbout(p.w, ANCHORS));
    expect(aimAbout(p.w, ANCHORS)).toBeUndefined(); expect(es.map((e) => describeEvent(e, p.w)).join("\n")).toMatch(/She's afloat, sir, and I'll not send the stream anchor out\./);
  });
});
