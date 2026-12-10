/**
 * The hoy trial (docs/design/the-hoy.md): the dockyard hoy lies moored to her buoy beyond a start
 * line. Crossing it starts the clock, and she slips her buoy and stands away on a reach at four
 * knots, to be chased, laid aboard and boarded.
 */
import { describe, expect, it } from "vitest";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { CABLE, KNOT } from "../../src/core/units.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { stepWorld, type World, ours } from "../../src/orders/world.ts";
import { capsuleToPolygon } from "../../src/core/shapes.ts";
import { footprintSegment } from "../../src/objects/objects.ts";
import { underWay } from "../../src/objects/motion.ts";
import { hullPolygon } from "../../src/ship/outline.ts";

const hoyOf = (w: World) => w.objects.find((o) => o.kind === "hoy")!;
function sailUntil(w: World, seconds: number, stop: (types: string[]) => boolean = () => false): string[] {
  const seen: string[] = [];
  for (const end = w.t + seconds; w.t < end; ) {
    const types = stepWorld(w).map((e) => e.type);
    seen.push(...types);
    if (stop(types)) break;
  }
  return seen;
}

describe("the hoy trial", () => {
  it("lays out the hoy moored head to wind by her buoy, beyond a start line, with the ship to windward of it", () => {
    const w = createTrial("hoy", 1, { par: false });
    const ex = w.exercise!;
    expect(ex.kind).toBe("board");
    if (ex.kind !== "board") return;
    const hoy = hoyOf(w), buoy = w.objects.find((o) => o.id === ex.boarding.buoy)!;
    expect(hoy.motion).toMatchObject({ state: "moored" });
    expect(Math.hypot(hoy.x - buoy.x, hoy.y - buoy.y)).toBeLessThan(30);
    expect(hoy.heading).toBe(45); // head to the north-east wind
    expect(ex.boarding.speed).toBeCloseTo(4 * KNOT, 6);
    expect(Math.abs(ex.boarding.offWind)).toBeGreaterThanOrEqual(80);
    expect(Math.abs(ex.boarding.offWind)).toBeLessThanOrEqual(150);
    // She starts some cables from the hoy, and is not yet started.
    expect(Math.hypot(ours(w).ship.x - hoy.x, ours(w).ship.y - hoy.y)).toBeGreaterThan(5 * CABLE);
    expect(ex.progress.started).toBe(false);
  });

  it("crossing the start line starts the clock, and the hoy slips her buoy and stands away on her course at four knots", () => {
    const w = createTrial("hoy", 1, { par: false });
    const ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("not a boarding");
    issueOrder(w, { kind: "sail-course" });
    const seen = sailUntil(w, 900, (t) => t.includes("StartCrossed"));
    expect(seen).toContain("StartCrossed");
    expect(seen).toContain("QuarrySlipped");
    expect(ex.progress.started).toBe(true);
    const hoy = hoyOf(w);
    expect(hoy.motion!.state).toBe("under way");
    sailUntil(w, 240);
    expect(norm180(hoy.heading - (45 + ex.boarding.offWind))).toBeCloseTo(0, 0);
    expect(hoy.motion!.speed).toBeCloseTo(4 * KNOT, 3);
  });

  it("under way, she keeps her angle to the wind as it shifts, so the chase can always be won", () => {
    const w = createTrial("hoy", 1, { par: false });
    const ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("not a boarding");
    issueOrder(w, { kind: "sail-course" });
    sailUntil(w, 900, (t) => t.includes("StartCrossed"));
    w.wind.meanDir = norm360(w.wind.meanDir + 40); // a shift of the wind (as the weather's own would move it)
    stepWorld(w);
    expect(norm180(hoyOf(w).motion!.course - (w.wind.meanDir + ex.boarding.offWind))).toBeCloseTo(0, 6);
  });

  it("until then she stays moored, however near the ship comes", () => {
    const w = createTrial("hoy", 1, { par: false });
    sailUntil(w, 120);
    expect(hoyOf(w).motion!.state).toBe("moored");
  });
});

describe("the hoy, as the officers report her", () => {
  it("the officer of the watch reports her slipping her buoy, and which way she bears away", async () => {
    const { describeEvent } = await import("../../src/present/text.ts");
    const w = createTrial("hoy", 1, { par: false });
    issueOrder(w, { kind: "sail-course" });
    let said: string | null = null;
    for (let i = 0; i < 1800 && !said; i++) for (const e of stepWorld(w)) if (e.type === "QuarrySlipped") said = describeEvent(e, w);
    expect(said).toMatch(/^Master: The hoy has slipped her buoy, sir, and is making sail\. She bears away to the [A-Z]+/);
  });
});

describe("striking the hoy", () => {
  /** The trial begun, the hoy under way on the ship's heading, `ahead` m ahead of her and `abeam` m to starboard, converging by `toward` degrees. */
  function alongside(opts: { ahead: number; abeam: number; toward: number; hoyKn: number }) {
    const w = createTrial("hoy", 1, { par: false });
    const ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("not a boarding");
    ex.progress.started = true;
    ex.progress.startT = 0;
    const h = ours(w).ship.heading, r = (h * Math.PI) / 180;
    const hoy = hoyOf(w);
    hoy.x = ours(w).ship.x + opts.ahead * Math.sin(r) + opts.abeam * Math.cos(r);
    hoy.y = ours(w).ship.y + opts.ahead * Math.cos(r) - opts.abeam * Math.sin(r);
    underWay(hoy, h - opts.toward, opts.hoyKn * KNOT);
    issueOrder(w, { kind: "steer", heading: h });
    return { w, ex, hoy };
  }
  const struck = (w: World, seconds: number) => {
    const out: { how: string; speedKn: number }[] = [];
    for (const end = w.t + seconds; w.t < end && !out.length; ) for (const e of stepWorld(w)) if (e.type === "Struck") out.push(e.data as { how: string; speedKn: number });
    return out;
  };

  it("run into from astern at four knots more than she makes: a hard blow, and 15 minutes added as for a buoy", () => {
    const { w, ex } = alongside({ ahead: 40, abeam: 0, toward: 0, hoyKn: 0.1 });
    const s = struck(w, 60);
    expect(s[0]?.how).toBe("hard");
    expect(ex.progress.penalties).toBe(15 * 60);
  });

  it("she sheers in alongside at the same speed: a gentle touch, which costs nothing", () => {
    const { w, ex } = alongside({ ahead: 0, abeam: 11.68 / 2 + 3 + 1.5, toward: 4, hoyKn: toKnotsOf(w0()) });
    const s = struck(w, 90);
    expect(s[0]?.how).toBe("gentle");
    expect(s[0]!.speedKn).toBeLessThan(0.5);
    expect(ex.progress.penalties).toBe(0);
  });

  it("pressed alongside, she is pushed clear and never overlaps the hull", () => {
    const { w, hoy } = alongside({ ahead: 0, abeam: 11.68 / 2 + 3 + 1.5, toward: 4, hoyKn: toKnotsOf(w0()) });
    for (let i = 0; i < 240; i++) {
      stepWorld(w);
      const [a, b] = footprintSegment(hoy);
      expect(capsuleToPolygon(a, b, hullPolygon(ours(w).cls.hull.lwl, ours(w).cls.hull.beam, ours(w).ship))).toBeGreaterThan(hoy.footprint.radius - 0.05);
    }
  });
});

/** The trial's ship speed at the start (knots), for a hoy that keeps pace with her. */
function w0() { return createTrial("hoy", 1, { par: false }); }
function toKnotsOf(w: World) { return ours(w).ship.u / KNOT; }

describe("the blows, as the officers report them", () => {
  it("a hard blow, and the time it costs; a firm knock; a gentle touch", async () => {
    const { describeEvent } = await import("../../src/present/text.ts");
    const w = createTrial("hoy", 1, { par: false });
    const ev = (type: string, data: Record<string, unknown>) => describeEvent({ t: 0, type, significance: 2, data }, w);
    expect(ev("Struck", { object: "hoy", how: "hard", speedKn: 3 })).toBe("Officer of the watch: We've struck the hoy hard, sir!");
    expect(ev("PenaltyTaken", { object: "hoy", seconds: 900 })).toBe("Master: Fifteen minutes added for striking the hoy, sir.");
    expect(ev("PenaltyTaken", { object: "buoy", seconds: 900 })).toBe("Master: Fifteen minutes added for touching the hoy's buoy, sir.");
    expect(ev("Struck", { object: "hoy", how: "firm", speedKn: 1 })).toMatch(/^Officer of the watch: We've come against the hoy, sir/);
    expect(ev("Struck", { object: "hoy", how: "gentle", speedKn: 0.3 })).toBe("Officer of the watch: We're touching the hoy, sir: gently.");
  });
});
