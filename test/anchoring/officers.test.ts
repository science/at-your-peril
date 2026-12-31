/**
 * The officers at anchor (anchoring.md, "The officers' part"; A9a): the master's anchor watch, riding hard and
 * driving, each with his advice; the first lieutenant offering the stream anchor when she is aground; and nothing
 * said of her sail while she lies at anchor.
 */
import { knots } from "../../src/core/units.ts";
import { describe, expect, it } from "vitest";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { heaveTo, letGo, tackleOf, weigh } from "../../src/orders/anchors.ts";
import { anchorsSeen } from "../../src/present/anchors-seen.ts";
import { DRIVING_M, ridingAnswer } from "../../src/orders/anchor-watch.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent, inquiryQuestion } from "../../src/present/text.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { addVessel, type Vessel, type World } from "../../src/orders/world.ts";
import { placeBattery } from "../../src/orders/battery.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { bandX, floorDepth, rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

const ANCHOR_KINDS = new Set(["riding-hard", "anchor-driving", "stream-offered", "cables-unbent", "slip-offered", "spring-offered"]);
const asked = (events: GameEvent[], kind: string) => events.find((e) => e.type === "Inquiry" && e.data?.kind === kind);

/** A French chasse-marée lying at anchor at (x, y), head to the westerly, her colours flying. */
function anchoredFoe(w: World, x: number, y: number): Vessel {
  const foe = addVessel(w, { id: "foe", cls: CHASSE_MAREE, name: "Espérance", preset: "bare poles", heading: 270, speedKn: 0, x, y, weatherliness: F5_WEATHERLINESS });
  foe.nation = "french";
  foe.colours = "french";
  for (const a of tackleOf(foe)) a.bent = true;
  if (!letGo(w, foe, "best-bower", 5 * depthAt(w, foe.ship)).ok) throw new Error("foe not anchored");
  return foe;
}

describe("the officers at anchor (anchoring.md, A9)", () => {
  it("the master says nothing of her sail while she lies at anchor", () => {
    const { w } = riding({ windKn: 12, scope: 5 });
    const events = rideFor(w, 40);
    const said = events.filter((e) => (e.type === "Inquiry" || e.type === "Remark") && !ANCHOR_KINDS.has(String(e.data?.kind)));
    expect(said.map((e) => e.data?.kind)).toEqual([]);
  });

  it("riding hard in a strong breeze at the common scope: he says so, and offers to veer to the long service", () => {
    const { w, a } = riding({ windKn: 25, scope: 5 });
    const events = rideFor(w, 30);
    const q = asked(events, "riding-hard")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "veer", scope: "long" } });
    expect(describeEvent(q, w)).toBe("Master: She's riding hard, sir. Shall I veer to the long service?");
    const s = createSession(w, { autoPause: "off" });
    execute(s, "yes");
    expect(a.work?.kind).toBe("veer");
  });

  it("driving at a short scope: he warns her, and offers the long service", () => {
    const { w } = riding({ windKn: 40, scope: 3, sea: 5 });
    const q = asked(rideFor(w, 30), "anchor-driving")!;
    expect(describeEvent(q, w)).toMatch(/^Master: She's still dragging, sir: the lead shows it\. .*Shall I veer to the long service\?$/);
  });

  it("driving at the long service: he offers to let go the small bower", () => {
    const { w, v } = riding({ windKn: 40, scope: 7, sea: 5 });
    const small = tackleOf(v)[1]!;
    small.bent = true;
    small.where = "cock-billed";
    const q = asked(rideFor(w, 45), "anchor-driving")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "let-go", anchor: "small-bower" } });
    expect(describeEvent(q, w)).toMatch(/Shall I let go the small bower\?$/);
  });

  it("aground, the first lieutenant offers to carry out the stream anchor astern, the way she came on", () => {
    const w = sloopOnTheAnchorage({ heading: 180, speedKn: 0, windKn: 6, windFrom: 0, preset: "bare poles" });
    const v = w.ships[0]!;
    setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
    const z0 = v.cls.hull.draught - 0.1 - floorDepth(v.ship.y - v.cls.hull.lwl / 2);
    w.coast = { ...w.coast!, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0 } };
    for (const a of tackleOf(v)) a.bent = true;
    const q = asked(rideFor(w, 3), "stream-offered")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "kedge", anchor: "stream", astern: true } });
    expect(describeEvent(q, w)).toBe("First lieutenant: She's fast aground, sir. Shall I carry out the stream anchor astern, the way she came on?");
    const s = createSession(w, { autoPause: "off" });
    execute(s, "yes");
    expect(tackleOf(v).find((a) => a.id === "stream")!.where).toBe("laying-out");
  });
});

describe("afloat again, with the anchor still out that was to haul her off (2026-12-28)", () => {
  /** She floated of herself on the tide, and nobody spoke of it: her sweeps pulled against it for forty minutes, till the bar shut on her. */
  const afloat = (bower: boolean, hauls = true) => {
    const { w, v, a } = riding({ windKn: 10, scope: 5 }), st = tackleOf(v).find((x) => x.id === "stream")!;
    Object.assign(st, { bent: true, where: "down", lead: "stern", at: { x: v.ship.x, y: v.ship.y - 150 }, out: 180, bitten: true, dragging: false, tension: 0, mean: 0, watch: 0, peak: 0, phase: 0 });
    if (hauls) st.hauls = true;
    if (!bower) { a.where = "stowed"; delete a.at; a.out = 0; }
    return { w, v, st };
  };
  it("riding to a bower, he offers to slip it with a buoy on the end; and it is slipped", () => {
    const { w, st } = afloat(true), q = asked(rideFor(w, 4), "stream-offered")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "slip", anchor: "stream" } });
    expect(describeEvent(q, w)).toMatch(/^First lieutenant: She's afloat, sir, and the stream anchor's still out .* Shall I slip it, with a buoy on the end\?$/);
    const s = createSession(w, { autoPause: "off" }); execute(s, "yes"); execute(s, "wait 2");
    expect(st.where).toBe("slipped");
  });
  it("she floats with the hands at the capstan heaving on it: he offers to weigh it all the same, and yes weighs it", () => {
    const { w, v, st } = afloat(false);
    expect(heaveTo(w, v, "stream", 10).ok).toBe(true);
    expect(asked(rideFor(w, 4), "stream-offered")!.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "weigh", anchor: "stream" } });
    execute(createSession(w, { autoPause: "off" }), "yes");
    expect(st.work).toMatchObject({ kind: "heave", weigh: true });
  });
  it("with nothing else down, he offers to weigh it; and one laid out for some other purpose he leaves alone", () => {
    expect(asked(rideFor(afloat(false).w, 4), "stream-offered")!.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "weigh", anchor: "stream" } });
    expect(asked(rideFor(afloat(true, false).w, 4), "stream-offered")).toBeUndefined();
  });
});

describe("the officers' warnings and offers (anchoring.md, A9b)", () => {
  it("in soundings with the cables not bent, the master asks to bend them; told no, he does not ask again", () => {
    const w = sloopOnTheAnchorage({ heading: 0, speedKn: 3, windKn: 10, windFrom: 270 });
    const q = asked(rideFor(w, 5), "cables-unbent")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "bend" } });
    expect(describeEvent(q, w)).toBe("Master: We're in soundings, sir, and the cables are not bent. Shall I have them bent?");
    const s = createSession(w, { autoPause: "off" });
    // The short form, read by itself a quarter of an hour later, says what is to be bent (a newcomer's play, 2026-12-30).
    expect(inquiryQuestion(w.officers.inquiry!, w)).toBe("Shall I have the cables bent?");
    execute(s, "no");
    expect(asked(rideFor(w, 30), "cables-unbent")).toBeUndefined();
  });

  it("answered yes, the cables are bent", () => {
    const w = sloopOnTheAnchorage({ heading: 0, speedKn: 3, windKn: 10, windFrom: 270 });
    expect(asked(rideFor(w, 5), "cables-unbent")).toBeDefined();
    const s = createSession(w, { autoPause: "off" });
    execute(s, "yes");
    expect(tackleOf(w.ships[0]!).some((a) => a.work?.kind === "bend")).toBe(true);
  });

  it("told to let go on rock, the master warns that she will hold poorly", () => {
    const w = sloopOnTheAnchorage({ x: bandX("rock"), heading: 270, speedKn: 0, windKn: 10, windFrom: 270, preset: "bare poles" });
    for (const a of tackleOf(w.ships[0]!)) { a.bent = true; a.where = "cock-billed"; }
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "let go the anchor").join("\n")).toMatch(/The bottom's rock here, sir: she'll hold poorly, and it will chafe the cable\./);
    const sand = sloopOnTheAnchorage({ heading: 270, speedKn: 0, windKn: 10, windFrom: 270, preset: "bare poles" });
    for (const a of tackleOf(sand.ships[0]!)) { a.bent = true; a.where = "cock-billed"; }
    expect(execute(createSession(sand, { autoPause: "off" }), "let go the anchor").join("\n")).not.toMatch(/rock/);
  });

  it("at anchor with an enemy in sight, the first lieutenant offers to slip", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 10);
    const foe = addVessel(w, { id: "foe", cls: ALBATROSS, name: "Furet", preset: "topsails", heading: 0, speedKn: 0, x: v.ship.x - 1500, y: v.ship.y, weatherliness: F5_WEATHERLINESS });
    foe.nation = "french";
    foe.colours = "french";
    const q = asked(rideFor(w, 15), "slip-offered")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "slip", anchor: "best-bower" } });
    expect(describeEvent(q, w)).toBe("First lieutenant: An enemy's in sight, sir, and we're riding at anchor. Shall I slip the cable and buoy it?");
  });

  it.each([[270, false], [90, true]])("the land to the east of her, in force 6 from %i he offers it: %s", (from, offered) => {
    const { w, v } = riding({ windKn: 12, scope: 8 });
    rideFor(w, 10);
    const foe = addVessel(w, { id: "foe", cls: ALBATROSS, name: "Furet", preset: "topsails", heading: 0, speedKn: 0, x: v.ship.x - 1500, y: v.ship.y, weatherliness: F5_WEATHERLINESS });
    foe.nation = foe.colours = "french";
    const c = w.coast!;
    c.depth.forEach((_, i) => { if (i % c.cols >= c.cols - 6) c.depth[i] = -50; });
    Object.assign(w.wind, { meanSpeed: knots(25), meanDir: from });
    expect(!!asked(rideFor(w, 15), "slip-offered")).toBe(offered);
  });

  it("at anchor with a battery bearing on her, the first lieutenant offers a spring", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    placeBattery(w, { id: "battery", name: "the battery on the point", x: v.ship.x, y: v.ship.y + 1500, platform: 20, facing: 180, arc: 60, works: "earthwork", guns: [{ id: "g1", kind: "french-long-24", along: 0 }], gunners: 11 });
    const q = asked(rideFor(w, 15), "spring-offered")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "spring", how: "rig" } });
    expect(describeEvent(q, w)).toBe("First lieutenant: The battery on the point bears on us, sir. Shall I put a spring on the cable?");
  });

  it("at anchor with an enemy at anchor within gun-shot and no broadside bearing, the first lieutenant offers a spring (Decided here 21)", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 10);
    // On her bow, as she rides head to the westerly: no gun of hers bears. She is going nowhere, and he does not ask to slip for her.
    const foe = anchoredFoe(w, v.ship.x - 450, v.ship.y + 350), es = rideFor(w, 20);
    expect(asked(es, "slip-offered")).toBeUndefined();
    const q = asked(es, "spring-offered")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "spring", how: "rig" } });
    // Riding to the westerly as we do, she shows us her stern at about three cables, so her name may be read (T156).
    expect(describeEvent(q, w)).toMatch(/^First lieutenant: (?:The chasse-marée|Espérance) lies at anchor within gun-shot, sir, and our broadside won't bear on her\. Shall I put a spring on the cable\?$/);
    expect(foe.crew.moored).toBe(true);
  });

  it("an enemy at anchor on her beam, where the broadside bears already, wants no spring", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 10);
    anchoredFoe(w, v.ship.x, v.ship.y + 550);
    const es = rideFor(w, 25);
    expect(asked(es, "slip-offered")).toBeUndefined();
    expect(asked(es, "spring-offered")).toBeUndefined();
  });
});

describe("the master at anchor, on the helm (anchoring.md, A12)", () => {
  it("riding, he does not report sternway as she surges back on her cable", () => {
    const { w } = riding({ windKn: 25, scope: 5 });
    expect(rideFor(w, 40).filter((e) => e.type === "HelmAmidships")).toEqual([]);
  });
});

describe("the anchor watch in a rising gale (anchoring.md, A12)", () => {
  it("a short slip and bite is not told: driving is told once it has slid ten metres, and brought up again only then", () => {
    const { w, a } = riding({ windKn: 34, scope: 5, sea: 4.8 });
    const events = rideFor(w, 60);
    const told = events.filter((e) => e.type === "AnchorDragging" || e.type === "AnchorHolding").map((e) => e.type);
    expect(told.length).toBeLessThanOrEqual(4);
    expect(told[0]).toBe("AnchorDragging");
    for (let i = 1; i < told.length; i++) expect(told[i]).not.toBe(told[i - 1]);
    expect(a.slid === undefined || a.slid >= 0).toBe(true);
  });

  it("asked while she slides, he says that she is dragging, from the time he has reported it (the user's game, 2026-12-27: \"She holds, sir\", eleven seconds after)", () => {
    const { w, v, a } = riding({ windKn: 34, scope: 5, sea: 4.8 });
    let asked = false;
    for (let i = 0; i < 7200 && !asked; i++) if (stepWorld(w).some((e) => e.type === "AnchorDragging")) asked = true;
    expect(asked).toBe(true);
    expect(a.slid!).toBeLessThan(DRIVING_M);
    expect(ridingAnswer(w, v)).toMatch(/She's dragging, sir: the best bower isn't holding/);
    expect(ridingAnswer(w, v)).not.toMatch(/She holds/);
  });

  it("asked while the anchor comes up, he says how far on the work is, till it is catted and fished; and the slate shows it (the user's game, 2026-12-27: \"We're not at anchor, sir\")", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 }); rideFor(w, 5);
    expect(weigh(w, v, "best-bower").ok).toBe(true);
    const seen: string[] = [];
    for (let i = 0; i < 3600 && tackleOf(v)[0]!.where !== "stowed"; i++) {
      stepWorld(w);
      if (tackleOf(v)[0]!.where === "stowed") break;
      const said = ridingAnswer(w, v), slate = anchorsSeen(w, v)!.slate.join();
      const stage = /being hove in/.test(said) ? "hove in" : /off the bottom/.test(said) ? "off the bottom" : /at the bow/.test(said) ? "at the bow" : said;
      expect(slate, stage).toMatch(/weighing/);
      if (seen.at(-1) !== stage) seen.push(stage);
    }
    expect(seen).toEqual(["hove in", "off the bottom", "at the bow"]);
    expect(ridingAnswer(w, v)).toBe("We're not at anchor, sir.");
    expect(anchorsSeen(w, v)).toBeUndefined();
  });

  it("with the small bower let go to help her, he does not at once say she is riding hard at the long service", () => {
    const { w, v } = riding({ windKn: 30, scope: 7, sea: 3 });
    const small = tackleOf(v)[1]!;
    small.bent = true;
    small.where = "cock-billed";
    const q = asked(rideFor(w, 60), "riding-hard")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "let-go", anchor: "small-bower" } });
    const s = createSession(w, { autoPause: "off" });
    execute(s, "yes");
    const after = rideFor(w, 10).filter((e) => (e.type === "Inquiry" || e.type === "Remark") && e.data?.kind === "riding-hard");
    expect(after).toEqual([]);
  });
});

describe("a second anchor let go (anchoring.md, A12)", () => {
  it("is not told as driving while its cable is veered", () => {
    const { w, v } = riding({ windKn: 30, scope: 7, sea: 3 });
    const small = tackleOf(v)[1]!;
    small.bent = true;
    small.where = "cock-billed";
    rideFor(w, 30);
    execute(createSession(w, { autoPause: "off" }), "let go the small bower");
    expect(rideFor(w, 10).filter((e) => e.type === "AnchorDragging")).toEqual([]);
  });
});

describe("the wind's shifts at anchor (anchoring.md, A12)", () => {
  it("are said as veering or backing, not as coming aft or hauling forward: she swings with them", () => {
    const { w } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 10);
    scheduleWindChange(w.wind, { at: w.t + 60, over: 600, toDir: 300 });
    const shifts = rideFor(w, 30).filter((e) => e.type === "WindShift").map((e) => describeEvent(e, w));
    expect(shifts.length).toBeGreaterThan(0);
    for (const s of shifts) expect(s).toMatch(/^Master: The wind's (veered|backed), sir: .* now\.$/);
  });
});
