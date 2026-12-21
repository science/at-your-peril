/**
 * Ticket T38: our signals to a boat of ours away, in the world. She keeps her distance from us by a signal,
 * closes us by one (the recall), and is told what she cannot do. A signal she cannot see is reported unanswered.
 */
import { describe, expect, it } from "vitest";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { officerOf, recallBoat, signalBoat, signalledWords } from "../../src/orders/boat-officer.ts";
import { boatVessel, boatsReport, FIRST_CUTTER, hoistOut } from "../../src/orders/boats.ts";
import { hoistsFlying } from "../../src/orders/signals.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { cutterLyingBy, frigateAtSea, sail } from "./support.ts";

const range = (w: World) => { const b = boatVessel(w)!.ship, me = ours(w).ship; return Math.hypot(b.x - me.x, b.y - me.y); };

describe("a boat's signals in the world (T38)", () => {
  it("signalled to keep half a mile from us, she reads it, answers, stands away to it and lies to again", () => {
    const w = cutterLyingBy(400, 0);
    expect(signalBoat(w, FIRST_CUTTER, [{ kind: "keep-from", vessel: ours(w).id, miles: 0.5 }])).toEqual({ ok: true, hailed: false });
    expect(hoistsFlying(ours(w), w.t + 120).find((h) => h.kind === "prize")?.flags[0]).toBe("cutter-pendant");
    sail(w, 300, (t) => t.includes("BoatAnswersSignal"));
    expect(officerOf(w)?.signalled).toEqual({ kind: "keep-from", vessel: ours(w).id, miles: 0.5 });
    expect(signalledWords(w, officerOf(w)!)).toBe("keeping five cables from us by our signal");
    expect(snapshot(w).ships.find((s) => s.id === FIRST_CUTTER)?.officer?.told).toBe("keeping five cables from us by our signal");
    sail(w, 30 * 60, () => range(w) >= 0.5 * NAUTICAL_MILE);
    expect(range(w)).toBeGreaterThanOrEqual(0.5 * NAUTICAL_MILE);
    sail(w, 10 * 60, () => officerOf(w)?.away === false);
    expect(officerOf(w)?.away).toBe(false);
  });

  it("signalled to close, she obeys it as the recall", () => {
    const w = cutterLyingBy(400, 0);
    signalBoat(w, FIRST_CUTTER, [{ kind: "close" }]);
    sail(w, 300, () => officerOf(w)?.duty === "returning");
    expect(officerOf(w)?.duty).toBe("returning");
    expect(officerOf(w)?.signalled).toBeUndefined();
  });

  it("what a boat cannot do, and a boat that cannot be signalled, are refused", () => {
    const w = cutterLyingBy(400, 0);
    expect(signalBoat(w, FIRST_CUTTER, [{ kind: "tow", vessel: "hoy" }])).toEqual({ ok: false, why: "cannot" });
    expect(signalBoat(w, FIRST_CUTTER, [{ kind: "port" }])).toEqual({ ok: false, why: "cannot" });
    expect(signalBoat(w, "jolly-boat", [{ kind: "heave-to" }])).toEqual({ ok: false, why: "not away" });
    const v = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90, seed: 1 });
    hoistOut(v);
    sail(v, 2400, (t) => t.includes("BoatHoistedOut"));
    expect(signalBoat(v, FIRST_CUTTER, [{ kind: "heave-to" }])).toEqual({ ok: false, why: "on the rope" });
  });

  it("out of sight of our flags she does not answer, and the signal midshipman says so", () => {
    const w = cutterLyingBy(0, 4 * NAUTICAL_MILE);
    w.officers.enabled = true;
    signalBoat(w, FIRST_CUTTER, [{ kind: "heave-to" }]);
    const events = sail(w, 10 * 60, (t) => t.includes("Remark") || t.includes("Inquiry"));
    const q = events.find((e) => (e.type === "Remark" || e.type === "Inquiry") && e.data?.kind === "recall-unanswered");
    expect(q && describeEvent(q, w)).toMatch(/^Signal midshipman: The cutter has not answered our signal, sir: /);
    expect(officerOf(w)?.signalled).toBeUndefined();
    expect(boatsReport(w, (s) => `${s / 60} minutes`)).toMatch(/our signal to her is flying/);
  });
});

describe("a boat on her way back obeys our signals (T45)", () => {
  /** The cutter recalled from two cables ahead and on her way back to us. */
  function returning(): World {
    const w = cutterLyingBy(400, 0);
    recallBoat(w);
    sail(w, 15 * 60, () => officerOf(w)?.duty === "returning");
    if (officerOf(w)?.duty !== "returning") throw new Error("the cutter did not answer the recall");
    sail(w, 60);
    return w;
  }

  it("signalled to heave to, she reads it, answers and lies to, still returning; the annul sends her on to the ship", () => {
    const w = returning();
    expect(officerOf(w)?.duty).toBe("returning");
    expect(signalBoat(w, FIRST_CUTTER, [{ kind: "heave-to" }])).toEqual({ ok: true, hailed: false });
    sail(w, 300, (t) => t.includes("BoatAnswersSignal"));
    expect(officerOf(w)).toMatchObject({ duty: "returning", signalled: { kind: "heave-to" } });
    const at = range(w);
    sail(w, 120);
    expect(Math.abs(boatVessel(w)!.ship.u)).toBeLessThan(0.4);
    expect(Math.abs(range(w) - at)).toBeLessThan(60);
    expect(boatsReport(w, (s) => `${s / 60} minutes`)).toMatch(/The cutter is returning, and lying to by our signal/);
    expect(signalBoat(w, FIRST_CUTTER, [{ kind: "annul" }])).toEqual({ ok: true, hailed: false });
    sail(w, 300, (t) => t.includes("BoatAnswersSignal"));
    expect(officerOf(w)?.signalled).toBeUndefined();
    sail(w, 30 * 60, () => ours(w).boatRope?.vessel === FIRST_CUTTER);
    expect(ours(w).boatRope?.vessel).toBe(FIRST_CUTTER);
  });

  it("signalled a course, she steers it; to keep her distance, she keeps it", () => {
    const w = returning();
    signalBoat(w, FIRST_CUTTER, [{ kind: "course", heading: 0 }]);
    sail(w, 300, (t) => t.includes("BoatAnswersSignal"));
    expect(officerOf(w)?.signalled).toEqual({ kind: "course", heading: 0 });
    const v = returning();
    signalBoat(v, FIRST_CUTTER, [{ kind: "keep-from", vessel: ours(v).id, miles: 0.5 }]);
    sail(v, 300, (t) => t.includes("BoatAnswersSignal"));
    expect(officerOf(v)?.signalled).toMatchObject({ kind: "keep-from" });
    sail(v, 30 * 60, () => range(v) >= 0.5 * NAUTICAL_MILE);
    expect(range(v)).toBeGreaterThanOrEqual(0.5 * NAUTICAL_MILE);
  });
});
