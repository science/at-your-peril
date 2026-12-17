/**
 * The landing level's agent UAT, the faults for anchoring (docs/review/landing-agent-uat-2026-12-17.md, faults 17, 23
 * and 24; tickets.md T89): aground with no stream anchor bent, a question left standing by "come to an anchor", the
 * fifty-six minutes to bring up on rock, and the fathoms in figures.
 */
import { describe, expect, it } from "vitest";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { knots } from "../../src/core/units.ts";
import { bandX, floorDepth, rideFor, sloopOnTheAnchorage } from "./support.ts";

const asked = (events: GameEvent[], kind: string) => events.find((e) => e.type === "Inquiry" && e.data?.kind === kind);

describe("the anchoring faults from the landing's UAT (T89)", () => {
  it("24: the master's anchoring reports say fathoms in words", () => {
    const w = sloopOnTheAnchorage();
    const say = (type: string, data: Record<string, unknown>) => describeEvent({ t: 0, type, significance: 2, data }, w);
    expect(say("BroughtUp", { anchor: "best-bower", fathoms: 3, bottom: "rock", veered: 19 })).toBe("Master: Brought up in three fathoms, sir, rock, with nineteen fathoms veered.");
    expect(say("CableVeered", { anchor: "best-bower", fathoms: 37 })).toBe("Master: Veered to thirty-seven fathoms, sir.");
    expect(say("CableHoveIn", { anchor: "best-bower", fathoms: 1 })).toBe("First lieutenant: Hove in to one fathom, sir.");
  });

  it("23: 'come to an anchor' answers a question the master has standing", () => {
    const w = sloopOnTheAnchorage({ heading: 270, speedKn: 2, windKn: 8, windFrom: 270 });
    for (const a of tackleOf(w.ships[0]!)) if (a.id.endsWith("bower")) { a.bent = true; a.where = "cock-billed"; }
    w.officers.inquiry = { kind: "standing-into-danger", role: "master", nature: "danger", facts: {}, proposal: { kind: "heave-to" }, at: w.t, matter: "x" };
    const s = createSession(w, { autoPause: "off" });
    execute(s, "come to an anchor");
    expect(w.officers.inquiry).toBeNull();
  });

  it("the 56 minutes: in a light air on rock she is reported brought up within a quarter of an hour", () => {
    const w = sloopOnTheAnchorage({ x: bandX("rock"), heading: 270, speedKn: 1, windKn: 4, windFrom: 270, preset: "bare poles" });
    for (const a of tackleOf(w.ships[0]!)) if (a.id.endsWith("bower")) { a.bent = true; a.where = "cock-billed"; }
    const s = createSession(w, { autoPause: "off" });
    execute(s, "come to an anchor");
    const up = rideFor(w, 15).find((e) => e.type === "BroughtUp");
    expect(up).toBeDefined();
  });

  it("the 56 minutes: on rock in a fresh breeze, where it will not hold, he says so within a quarter of an hour", () => {
    const w = sloopOnTheAnchorage({ x: bandX("rock"), heading: 270, speedKn: 1, windKn: 22, windFrom: 270, preset: "bare poles" });
    for (const a of tackleOf(w.ships[0]!)) if (a.id.endsWith("bower")) { a.bent = true; a.where = "cock-billed"; }
    const s = createSession(w, { autoPause: "off" });
    execute(s, "come to an anchor");
    const told = rideFor(w, 15).find((e) => e.type === "BroughtUp" || e.type === "AnchorDragging");
    expect(told).toBeDefined();
  });

  it("17: aground with no stream anchor bent, the first lieutenant offers to bend it; once bent, to carry it out", () => {
    const w = sloopOnTheAnchorage({ heading: 180, speedKn: 0, windKn: 6, windFrom: 0, preset: "bare poles" });
    const v = w.ships[0]!;
    setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
    const z0 = v.cls.hull.draught - 0.1 - floorDepth(v.ship.y - v.cls.hull.lwl / 2);
    w.coast = { ...w.coast!, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0 } };
    const q = asked(rideFor(w, 3), "stream-offered")!;
    expect(q.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "bend", anchor: "stream" } });
    expect(describeEvent(q, w)).toBe("First lieutenant: She's fast aground, sir, and the stream anchor not bent. Shall I have its cable bent, to carry it out?");
    execute(createSession(w, { autoPause: "off" }), "yes");
    const next = asked(rideFor(w, 30), "stream-offered")!;
    expect(next.data!.proposal).toEqual({ kind: "anchor", deck: { kind: "anchor", what: "kedge", anchor: "stream", astern: true } });
  });
});

describe("brought up before the anchor bit (T89)", () => {
  it("the anchor's first bite afterward is not reported as a second 'brought up'", () => {
    const w = sloopOnTheAnchorage({ heading: 270, speedKn: 1, windKn: 4, windFrom: 270, preset: "bare poles" });
    for (const a of tackleOf(w.ships[0]!)) if (a.id.endsWith("bower")) { a.bent = true; a.where = "cock-billed"; }
    execute(createSession(w, { autoPause: "off" }), "come to an anchor");
    // Brought up in the light air; then a breeze puts a strain on the cable, and it bites.
    scheduleWindChange(w.wind, { at: w.t + 20 * 60, over: 600, toSpeed: knots(18) });
    const said = rideFor(w, 90).filter((e) => e.type === "BroughtUp" || e.type === "AnchorBitten").map((e) => e.type);
    expect(said).toEqual(["BroughtUp"]);
  });
});

describe("asked how she rides, brought up before the anchor bit (T89)", () => {
  it("the master says she lies quiet to it, not that it has not bitten", () => {
    const w = sloopOnTheAnchorage({ heading: 270, speedKn: 1, windKn: 4, windFrom: 270, preset: "bare poles" });
    for (const a of tackleOf(w.ships[0]!)) if (a.id.endsWith("bower")) { a.bent = true; a.where = "cock-billed"; }
    const s = createSession(w, { autoPause: "off" });
    execute(s, "come to an anchor");
    const events = rideFor(w, 15);
    expect(events.some((e) => e.type === "BroughtUp")).toBe(true);
    const a = tackleOf(w.ships[0]!).find((x) => x.where === "down")!;
    if (!a.bitten) expect(execute(s, "how is she riding?").join("\n")).toMatch(/She lies quiet to it, sir: there's no strain on the cable\./);
  });
});
