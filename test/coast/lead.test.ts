import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, type World } from "../../src/orders/world.ts";
import { armingWords, castLead, FATHOM, feetUnder, keepLead, leadCall, stopLead, underKeelWords, withinAFathom } from "../../src/orders/lead.ts";
import { depthAt, type Coast } from "../../src/coast/coast.ts";
import { letGo, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent } from "../../src/present/text.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { ROCK_CELL, TEST_ORIGIN, testCoast } from "./support.ts";

/** The same coast with the tide standing `h` m above datum everywhere. */
function tideAt(coast: Coast, h: number): Coast {
  return { ...coast, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0: h } };
}

/** The sloop lying at (x, y) in a light air, the tide `h` m above datum; no coast at all with `coast` false. */
function sloopAt(x: number, y: number, h: number, opts: { coast?: boolean; kn?: number; speedKn?: number } = {}): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: 90, speedKn: opts.speedKn ?? 0,
    wind: { from: 0, kn: opts.kn ?? 3 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: TEST_ORIGIN,
    ...(opts.coast === false ? {} : { coast: tideAt(testCoast(), h) }),
  });
  Object.assign(w.ships[0]!.ship, { x, y });
  return w;
}

const said = (w: World, events: ReturnType<typeof sail>, type: string): string[] =>
  events.filter((e) => e.type === type).map((e) => describeEvent(e, w) ?? "");

describe("the leadsman's calls (the-coast.md, section 4; Falconer)", () => {
  it("calls the marks, the dips and the quarters in the period's words", () => {
    expect(leadCall(5)).toBe("By the mark five!");
    expect(leadCall(7)).toBe("By the mark seven!");
    expect(leadCall(17)).toBe("By the mark seventeen!");
    expect(leadCall(4)).toBe("By the dip four!");
    expect(leadCall(9)).toBe("By the dip nine!");
    expect(leadCall(4.25)).toBe("And a quarter four!");
    expect(leadCall(4.5)).toBe("And a half four!");
    expect(leadCall(4.75)).toBe("A quarter less five!");
    expect(leadCall(4.6)).toBe("And a half four!"); // to the nearest quarter
    expect(leadCall(null)).toBe("No bottom with this line!");
  });

  // The user, 2026-12-27: "the draught of the ship is feet but the depth of the water is in fathoms".
  it("tells the water under her keel in feet when there is less than two fathoms of it", () => {
    expect(feetUnder(2.5, 3.3)).toBe(4);
    expect(feetUnder(1.75, 3.3)).toBe(0);
    expect(feetUnder(1, 3.3)).toBe(0); // the cast is out by a little: never less than nothing
    expect(feetUnder(4, 3.3)).toBeNull();
    expect(underKeelWords(4)).toBe("Only four feet of water under the keel, sir.");
    expect(underKeelWords(1)).toBe("Only one foot of water under the keel, sir.");
    expect(underKeelWords(0)).toBe("No water to spare under the keel, sir!");
    const w = sloopAt(0, 200, 0), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    const cast = sail(w, 60).find((e) => e.type === "Sounding")!, ft = feetUnder(cast.data!.fathoms as number, ALBATROSS.hull.draught);
    if (ft === null) expect(describeEvent(cast, w)).not.toMatch(/keel/);
    else expect(describeEvent(cast, w)).toContain(underKeelWords(ft));
  });

  it("names the bottom by the arming, and a clean lead is rock", () => {
    expect(armingWords("sand")).toBe("Sand on the arming, sir.");
    expect(armingWords("shell")).toBe("Sand and shell on the arming, sir.");
    expect(armingWords("rock")).toBe("The lead comes up clean, sir: rock.");
  });
});

describe("the lead kept going (CS6)", () => {
  it("heaves every 45 seconds and reads the depth within half a fathom", () => {
    const w = sloopAt(0, 200, 2), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    const events = sail(w, 300);
    const casts = events.filter((e) => e.type === "Sounding");
    expect(w.ships[0]!.casts!.length).toBeGreaterThanOrEqual(6);
    expect(w.ships[0]!.casts!.length).toBeLessThanOrEqual(7);
    expect(casts.length).toBeGreaterThanOrEqual(3); // the same over again is not called
    for (const c of casts) {
      const truth = depthAt(w, { x: c.data!.x as number, y: c.data!.y as number }, c.t) / FATHOM;
      expect(Math.abs((c.data!.fathoms as number) - truth)).toBeLessThanOrEqual(0.5);
    }
    expect(said(w, events, "Sounding")[0]).toMatch(/^Leadsman: (By the (mark|dip)|And a (quarter|half)|A quarter less) [a-z-]+! Sand on the arming, sir\.$/);
    expect(said(w, events, "Sounding")[1]).toMatch(/^Leadsman: [^.]*!$/); // the arming said again only when the bottom changes
  });

  it("finds no bottom past twenty fathoms", () => {
    const w = sloopAt(0, 200, 40), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    expect(said(w, sail(w, 60), "Sounding")[0]).toBe("Leadsman: No bottom with this line!");
  });

  // The landing at the chart (found in play): with way on her in deep water he sang out every cast, and the officers'
  // words were lost among them. Every five minutes was still a dozen calls in an hour's wait (ce's play, 2026-12-18):
  // no bottom is called once, then again only after bottom has been found and lost, or after half an hour.
  it("calls no bottom once, and again only after half an hour, while each cast is kept", () => {
    const w = sloopAt(0, 200, 40, { speedKn: 4, kn: 8 }), v = w.ships[0]!; // under the lead's six knots: the recalibrated sloop made more in ten (T141)
    keepLead(w, v, { by: "captain" });
    expect(said(w, sail(w, 1700), "Sounding")).toEqual(["Leadsman: No bottom with this line!"]);
    expect(v.casts!.length).toBeGreaterThan(15);
    expect(said(w, sail(w, 200), "Sounding")).toEqual(["Leadsman: No bottom with this line!"]);
  });

  // The raid by night at the chart (2026-12-18): standing in, in seventeen fathoms and steady, "And a quarter
  // seventeen!" five times in four minutes. In deep water under way he calls on a change of a whole fathom or the bottom,
  // or every five minutes; inside ten fathoms, every cast.
  it("under way in more than ten fathoms, calls when the water changes by a fathom, not every cast", () => {
    const tide = 16.5 * FATHOM - 18.33; // sixteen fathoms and a half along the line she sails, y = 900
    const w = sloopAt(-800, 900, tide, { speedKn: 4, kn: 6 }), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    const calls = said(w, sail(w, 280), "Sounding");
    expect(v.casts!.length).toBeGreaterThanOrEqual(5);
    expect(calls.length).toBeLessThanOrEqual(2);
  });

  // In the pilot's channel the same call came three and four times over, forty lines on the way out (the newcomer's play, 2026-12-27).
  it("under way inside ten fathoms, calls every cast that is not the one before it over again, and that one every two minutes", () => {
    const w = sloopAt(-800, 300, 0, { speedKn: 4, kn: 6 }), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    const events = sail(w, 280), called = events.filter((e) => e.type === "Sounding").map((e) => ({ t: e.t, fathoms: e.data!.fathoms }));
    let last: { t: number; fathoms: unknown } | null = null;
    const expected = v.casts!.filter((c) => { const calls = !last || last.fathoms !== c.fathoms || c.t - last.t >= 120; if (calls) last = c; return calls; });
    expect(called.map((c) => Math.floor(c.t))).toEqual(expected.map((c) => Math.floor(c.t))); // told at the end of the step he cast in
    expect(called.length).toBeLessThan(v.casts!.length);
  });

  it("brings up a clean lead over rock", () => {
    const w = sloopAt(ROCK_CELL.x, ROCK_CELL.y, 10), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    expect(said(w, sail(w, 60), "Sounding")[0]).toMatch(/^Leadsman: .*! The lead comes up clean, sir: rock\.$/);
  });

  it("casts twice as often with a man in each chains", () => {
    const w = sloopAt(0, 200, 2), v = w.ships[0]!;
    keepLead(w, v, { by: "captain", chains: 2 });
    sail(w, 300);
    expect(v.casts!.length).toBeGreaterThanOrEqual(12);
  });

  it("cannot get bottom above six knots, and says so once", () => {
    const w = sloopAt(0, 200, 2, { kn: 16, speedKn: 7 }), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    const events = sail(w, 120);
    expect(events.some((e) => e.type === "Sounding")).toBe(false);
    expect(said(w, events, "LeadTooFast")).toEqual(["Leadsman: Can't get bottom at this speed, sir."]);
  });

  it("gets a single cast when asked for one, then stops", () => {
    const w = sloopAt(0, 200, 2, { coast: true }), v = w.ships[0]!;
    stopLead(w, v); // the captain wants none kept going, so the master does not put one there
    castLead(w, v);
    const casts = sail(w, 300).filter((e) => e.type === "Sounding");
    expect(casts).toHaveLength(1);
    expect(casts[0]!.t).toBeLessThan(30);
  });
});

describe("the master and the lead (the-coast.md, Decided here; question 7)", () => {
  it("puts a man in the chains of himself in pilot water, and says so", () => {
    const w = sloopAt(0, 200, 2);
    const events = sail(w, 60);
    expect(said(w, events, "LeadGoing")).toEqual(["Master: I've a man in the chains, sir."]);
    expect(events.some((e) => e.type === "Sounding")).toBe(true);
  });

  it("does not on open water, where there is no coast", () => {
    const w = sloopAt(0, 200, 2, { coast: false });
    const events = sail(w, 120);
    expect(events.some((e) => e.type === "LeadGoing" || e.type === "Sounding")).toBe(false);
  });

  it("does not put him back after the captain has had the lead stopped", () => {
    const w = sloopAt(0, 200, 2), v = w.ships[0]!;
    sail(w, 60);
    stopLead(w, v);
    const events = sail(w, 300);
    expect(events.some((e) => e.type === "LeadGoing" || e.type === "Sounding")).toBe(false);
  });

  it("takes his man out of the chains once she rides to an anchor, and puts him back when she is under way (T75)", () => {
    const w = sloopAt(0, 200, 2), v = w.ships[0]!;
    sail(w, 60);
    tackleOf(v)[0]!.bent = true;
    expect(letGo(w, v, "best-bower", 7 * depthAt(w, v.ship)).ok).toBe(true);
    const riding = sail(w, 600);
    expect(v.crew.moored).toBe(true);
    expect(riding.some((e) => e.type === "Sounding" || e.type === "LeadGoing")).toBe(false);
    expect(v.lead).toBeUndefined();
    tackleOf(v)[0]!.where = "stowed";
    expect(said(w, sail(w, 60), "LeadGoing")).toEqual(["Master: I've a man in the chains, sir."]);
  });

  it("leaves the captain's own leadsman calling at anchor, until the captain stops him", () => {
    const w = sloopAt(0, 200, 2), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    tackleOf(v)[0]!.bent = true;
    expect(letGo(w, v, "best-bower", 7 * depthAt(w, v.ship)).ok).toBe(true);
    sail(w, 300);
    // He casts on, every 45 seconds; with no way on her he calls only when the water changes (T91).
    expect(v.lead?.on).toBe(true);
    expect(v.casts!.filter((c) => c.t > 0).length).toBeGreaterThan(3);
  });
  // The raid by night at the chart (2026-12-18): hove to in eight fathoms, "By the dip eight!" and "A quarter less
  // eight!" called by turns every minute or two, each crossing of the whole fathom counted a change.
  it("counts a change only a whole fathom from the depth last called, not a new whole number", () => {
    expect(withinAFathom(8, 7.75)).toBe(true);
    expect(withinAFathom(7.75, 8)).toBe(true);
    expect(withinAFathom(8, 7.25)).toBe(true);
    expect(withinAFathom(8, 7)).toBe(false);
    expect(withinAFathom(null, null)).toBe(true);
    expect(withinAFathom(null, 19)).toBe(false);
  });

  it("with no way on her, calls only when the water changes by a mark or a deep, or every five minutes, and keeps every cast (T91, fault 21)", () => {
    // Riding to her anchor in steady water, the captain's own leadsman in the chains.
    const w = sloopAt(0, 200, 2), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    tackleOf(v)[0]!.bent = true;
    expect(letGo(w, v, "best-bower", 7 * depthAt(w, v.ship)).ok).toBe(true);
    const events = sail(w, 600);
    const calls = events.filter((e) => e.type === "Sounding");
    expect(calls.length).toBeGreaterThanOrEqual(2); // the first, and one at five minutes
    expect(calls.length).toBeLessThanOrEqual(4);
    expect(v.casts!.filter((c) => c.t > 0).length).toBeGreaterThanOrEqual(12); // every cast kept for the master
  });

  it("riding to her anchor with the captain's leadsman calling, the master offers to take him out of the chains; yes does (the agent's UAT, 2026-12-19)", () => {
    // Under "keep the lead going" the leadsman called every five minutes at anchor for hours (the landing, the raid, the
    // pickup) until the captain belayed it. The captain's own man stays till stopped, so the master asks.
    const w = sloopAt(0, 200, 2), v = w.ships[0]!;
    const s = createSession(w, { autoPause: "off" });
    keepLead(w, v, { by: "captain" });
    tackleOf(v)[0]!.bent = true;
    expect(letGo(w, v, "best-bower", 7 * depthAt(w, v.ship)).ok).toBe(true);
    // The sail she was let go under comes first, for she sheers about with it (T273); the leadsman can wait, and is asked after when that is answered.
    expect(said(w, sail(w, 120), "Inquiry")).toEqual(["Master: She has sail on her yet, sir, and will sheer about her anchor with it. Shall we take in all sail, sir?"]);
    execute(s, "no"); // kept on her, to bed the anchor in this light air
    const asked = said(w, sail(w, 900), "Inquiry");
    expect(asked).toEqual([expect.stringMatching(/^Master: She's brought up, sir, and the leadsman's still in the chains\. Shall I take him out\? The anchor watch will feel for her dragging\.$/)]);
    expect(execute(s, "yes").join(" ")).toContain("the leadsman out of the chains");
    expect(v.lead?.on).toBe(false);
    // Asked once: no more of it while she rides there.
    keepLead(w, v, { by: "captain" });
    expect(said(w, sail(w, 1800), "Inquiry")).toEqual([]);
  });
});
