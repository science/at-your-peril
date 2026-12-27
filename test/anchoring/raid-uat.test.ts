/**
 * The anchorage and raid levels' agent UAT, the faults for anchoring (docs/review/raid-anchorage-agent-uat-2026-12-17.md;
 * tickets.md T90): a kedge ordered out with its hawser not bent, the anchor watch's words aground, the status at
 * anchor, the slip offered before the stranger is made out, a spring by boat in a gale, weighing with two down, the
 * god view's frame.
 */
import { describe, expect, it } from "vitest";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { heaveTo, layOut, letGo, tackleOf } from "../../src/orders/anchors.ts";
import { describeEvent, progressReport, statusLine } from "../../src/present/text.ts";
import { perceive } from "../../src/present/view.ts";
import type { World } from "../../src/orders/world.ts";
import { addVessel } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { floorDepth, rideFor, riding, sloopOnTheAnchorage } from "./support.ts";

/** The sloop aground by the head on the test anchorage's sand, heading south, her forefoot lacking `lack` m; nothing bent. */
function aground(lack = 0.1): World {
  const w = sloopOnTheAnchorage({ heading: 180, speedKn: 0, windKn: 6, windFrom: 0, preset: "bare poles" });
  const v = w.ships[0]!;
  setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
  const z0 = v.cls.hull.draught - lack - floorDepth(v.ship.y - v.cls.hull.lwl / 2);
  w.coast = { ...w.coast!, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0 } };
  rideFor(w, 1);
  if (!v.ship.aground) throw new Error("not aground");
  return w;
}

describe("the anchoring faults from the raid and anchorage UAT (T90)", () => {
  it("1: 'carry out the kedge astern' with its hawser not bent has it bent, then carried out", () => {
    const w = aground();
    const v = w.ships[0]!;
    const s = createSession(w, { autoPause: "off" });
    const said = execute(s, "carry out the kedge astern").join("\n");
    expect(said).toMatch(/hawser bent first/);
    expect(said).toMatch(/the launch will carry/); // every anchor by the launch (anchoring.md, Decided here 24)
    const kedge = tackleOf(v).find((a) => a.id === "kedge")!;
    expect(kedge.work?.kind).toBe("bend");
    const bent = rideFor(w, 40).find((e) => e.type === "CableBent")!;
    expect(describeEvent(bent, w)).toMatch(/^First lieutenant: The kedge's hawser is bent, sir, and the launch is carrying it out astern: about [a-z -]+ minutes\.$/);
    expect(kedge.where).toBe("down");
    expect(kedge.lead).toBe("stern");
  });

  it("2: an anchor laid out aground is spoken of as one to heave on, not one she rides to", () => {
    const w = sloopOnTheAnchorage();
    const say = (type: string, data: Record<string, unknown>) => describeEvent({ t: 0, type, significance: 2, data }, w);
    expect(say("AnchorBitten", { anchor: "stream", laid: true })).toBe("Master: The stream anchor has bitten, sir: ready to heave.");
    expect(say("AnchorHolding", { anchor: "kedge", laid: true })).toBe("Master: The kedge has bitten again, sir.");
    expect(say("AnchorDragging", { anchor: "stream", laid: true })).toBe("Master: The stream anchor has come home, sir: it's dragging toward us along the bottom, and will not hold her.");
  });

  it("2: hove in on the stream in sand, it comes home, and the master says so as an anchor laid out", () => {
    const w = aground();
    const v = w.ships[0]!;
    for (const a of tackleOf(v)) a.bent = true;
    const r = layOut(w, v, "stream", { bearing: 0, distance: 150 });
    if (!r.ok) throw new Error(r.why);
    rideFor(w, r.seconds! / 60 + 0.5);
    heaveTo(w, v, "stream", 40);
    const home = rideFor(w, 60).find((e) => e.type === "AnchorDragging")!;
    expect(describeEvent(home, w)).toMatch(/has come home, sir: it's dragging toward us/);
  });

  it("2: hove taut on a bower with her hard and fast, the first lieutenant says she won't come", () => {
    const w = aground(0.6);
    const v = w.ships[0]!;
    for (const a of tackleOf(v)) a.bent = true;
    const r = layOut(w, v, "best-bower", { bearing: 0, distance: 150 });
    if (!r.ok) throw new Error(r.why);
    rideFor(w, r.seconds! / 60 + 0.5);
    heaveTo(w, v, "best-bower", 40);
    const events = rideFor(w, 30);
    expect(v.ship.aground).toBeDefined();
    const stand = events.filter((e) => e.type === "CapstanStand");
    expect(stand).toHaveLength(1);
    expect(describeEvent(stand[0]!, w)).toMatch(/^First lieutenant: She won't come, sir: /);
  });

  it("4: at anchor the status line and the routine report say so, not her point of sail", () => {
    const w = sloopOnTheAnchorage({ heading: 270, speedKn: 1, windKn: 8, windFrom: 270, preset: "bare poles" });
    for (const a of tackleOf(w.ships[0]!)) if (a.id.endsWith("bower")) { a.bent = true; a.where = "cock-billed"; }
    const s = createSession(w, { autoPause: "off" });
    execute(s, "come to an anchor");
    rideFor(w, 20);
    const view = perceive(w);
    expect(statusLine(view)).toMatch(/\| at anchor \|/);
    expect(statusLine(view)).not.toMatch(/wind's eye/);
    expect(progressReport(view, view)).toMatch(/^\d\d:\d\d: at anchor\.$/);
  });

  it("6: a strange sail not yet made out an enemy is no cause to slip; her colours read French, it is", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 10);
    const foe = addVessel(w, { id: "foe", cls: ALBATROSS, name: "Furet", preset: "topsails", heading: 0, speedKn: 0, x: v.ship.x - 1500, y: v.ship.y, weatherliness: F5_WEATHERLINESS });
    foe.nation = "french";
    const offered = (events: ReturnType<typeof rideFor>) => events.some((e) => e.type === "Inquiry" && e.data?.kind === "slip-offered");
    expect(offered(rideFor(w, 15))).toBe(false);
    foe.colours = "french";
    expect(offered(rideFor(w, 15))).toBe(true);
  });

  it("6b: in a gale he does not offer to slip for an enemy (the anchorage's orders: not to put to sea while it blows)", () => {
    // Force 7 on mud at nine times the depth: she holds, so nothing else is asked first.
    const { w, v } = riding({ windKn: 30, scope: 9, bottom: "mud" });
    rideFor(w, 10);
    const foe = addVessel(w, { id: "foe", cls: ALBATROSS, name: "Furet", preset: "topsails", heading: 0, speedKn: 0, x: v.ship.x - 1500, y: v.ship.y, weatherliness: F5_WEATHERLINESS });
    foe.nation = "french";
    foe.colours = "french";
    expect(rideFor(w, 15).some((e) => e.type === "Inquiry" && e.data?.kind === "slip-offered")).toBe(false);
  });

  it("6c: declined, he does not offer again for the same enemy when the anchor that would be slipped changes", () => {
    const { w, v } = riding({ windKn: 12, scope: 5 });
    rideFor(w, 10);
    const foe = addVessel(w, { id: "foe", cls: ALBATROSS, name: "Furet", preset: "topsails", heading: 0, speedKn: 0, x: v.ship.x - 1500, y: v.ship.y, weatherliness: F5_WEATHERLINESS });
    foe.nation = "french";
    foe.colours = "french";
    const s = createSession(w, { autoPause: "off" });
    const offered = (events: ReturnType<typeof rideFor>) => events.some((e) => e.type === "Inquiry" && e.data?.kind === "slip-offered");
    expect(offered(rideFor(w, 5))).toBe(true);
    execute(s, "no");
    const small = tackleOf(v).find((a) => a.id === "small-bower")!;
    small.bent = true;
    small.where = "cock-billed";
    letGo(w, v, "small-bower", 40);
    tackleOf(v).find((a) => a.id === "best-bower")!.work = { kind: "veer", to: 80 };
    expect(offered(rideFor(w, 60))).toBe(false);
  });

  it("7: a spring on the cable wants a boat: in a strong breeze or more he will not send one", () => {
    const { w, v } = riding({ windKn: 26, scope: 5 });
    rideFor(w, 5);
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "put a spring on the cable").join("\n")).toMatch(/^First lieutenant: Not in this sea, sir: /);
    expect(tackleOf(v).some((a) => a.spring)).toBe(false);
  });

  it("8: 'weigh anchor' with both bowers down weighs both, and says the spring is cast off", () => {
    const { w, v } = riding({ windKn: 8, scope: 3, spring: 1 });
    const small = tackleOf(v).find((a) => a.id === "small-bower")!;
    small.bent = true;
    small.where = "cock-billed";
    letGo(w, v, "small-bower", 40);
    rideFor(w, 10);
    expect(tackleOf(v).filter((a) => a.where === "down")).toHaveLength(2);
    const s = createSession(w, { autoPause: "off" });
    const said = execute(s, "weigh anchor").join("\n");
    expect(said).toMatch(/the spring cast off/);
    expect(said).toMatch(/the best bower and the small bower will be a-weigh/);
    rideFor(w, 90);
    expect(tackleOf(v).filter((a) => a.id.endsWith("bower")).map((a) => a.where)).toEqual(["stowed", "stowed"]);
  });

  it("9: 'what water have we?' at anchor is answered from the lead at the hawse, at once", () => {
    const { w } = riding({ windKn: 8, scope: 3 });
    rideFor(w, 30);
    const s = createSession(w, { autoPause: "off" });
    expect(execute(s, "what water have we?").join("\n")).toMatch(/^Master: [A-Z][a-z -]+ where she lies, sir, sand\./);
  });
});
