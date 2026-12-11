/**
 * Grapnels, boarders and casting off (docs/design/the-hoy.md, model 3). Lying alongside the hoy,
 * the grapnels are thrown by hand; when two hold, one forward and one aft, she is hauled in and
 * lashed alongside. Boarders away, and she is taken. Throws draw from a stream of their own.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { underWay } from "../../src/objects/motion.ts";
import { alongsideOf, boardersAway, castOff, grapple } from "../../src/orders/grapnels.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { stepWorld, type GameEvent, type World, ours } from "../../src/orders/world.ts";
import { worldToBody } from "../../src/ship/outline.ts";

const hoyOf = (w: World) => w.objects.find((o) => o.kind === "hoy")!;

/**
 * The trial begun, the hoy under way on the ship's heading on her lee side, `gap` m rail to rail,
 * at `kn` (default: the ship's own speed). Her leeway sets the frigate down onto the hoy.
 */
function lyingAlongside(opts: { gap?: number; kn?: number; ahead?: number } = {}) {
  const w = createTrial("hoy", 1, { par: false });
  const ex = w.exercise!;
  if (ex.kind !== "board") throw new Error("not a boarding");
  ex.progress.started = true;
  ex.progress.startT = 0;
  const h = ours(w).ship.heading, r = (h * Math.PI) / 180;
  // Her lee side, from the wind: the side away from where it comes.
  const windFrom = w.wind.meanDir;
  const lee = Math.sin(((windFrom - h) * Math.PI) / 180) > 0 ? -1 : 1; // -1: lee to larboard
  const abeam = lee * (ours(w).cls.hull.beam / 2 + 3 + (opts.gap ?? 1));
  const hoy = hoyOf(w);
  hoy.x = ours(w).ship.x + (opts.ahead ?? 0) * Math.sin(r) + abeam * Math.cos(r);
  hoy.y = ours(w).ship.y + (opts.ahead ?? 0) * Math.cos(r) - abeam * Math.sin(r);
  underWay(hoy, h, (opts.kn ?? ours(w).ship.u / KNOT) * KNOT);
  issueOrder(w, { kind: "steer", heading: h });
  return { w, ex, hoy };
}
function run(w: World, seconds: number, until?: (e: GameEvent) => boolean): GameEvent[] {
  const seen: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end; ) {
    const es = stepWorld(w);
    seen.push(...es);
    if (until && es.some(until)) break;
  }
  return seen;
}

describe("lying alongside", () => {
  it("measures the gap rail to rail, the speed relative to her, and how far their heads lie apart", () => {
    const { w, hoy } = lyingAlongside({ gap: 2, kn: 4 });
    const a = alongsideOf(w, hoy);
    expect(a.gap).toBeCloseTo(2, 0);
    expect(a.angle).toBeLessThan(2);
    expect(a.relKn).toBeCloseTo(Math.abs(ours(w).ship.u / KNOT - 4), 0);
  });
});

describe("grapple her", () => {
  it("is refused when she is not alongside, or there is too much way between them, and says why", () => {
    expect(grapple(lyingAlongside({ gap: 30 }).w)).toEqual({ ok: false, why: "not alongside" });
    expect(grapple(lyingAlongside({ gap: 1, kn: 0.5 }).w)).toEqual({ ok: false, why: "too much way" });
    expect(grapple(createTrial("windward-leeward", 1, { par: false }))).toEqual({ ok: false, why: "nothing to grapple" });
  });

  it("alongside at her speed, grapnels hold fore and aft, she is hauled in and lashed: fast", () => {
    const { w, ex, hoy } = lyingAlongside();
    expect(grapple(w)).toEqual({ ok: true });
    const seen = run(w, 240, (e) => e.type === "Fast");
    expect(seen.filter((e) => e.type === "GrapnelThrown").length).toBeGreaterThanOrEqual(2);
    expect(seen.some((e) => e.type === "Fast")).toBe(true);
    expect(ex.progress.fast).toBe(true);
    expect(hoy.motion!.state).toBe("lashed");
    // Lashed, she keeps her place alongside as the frigate sails on.
    const at = worldToBody(ours(w).ship, hoy);
    run(w, 60);
    const later = worldToBody(ours(w).ship, hoy);
    expect(Math.hypot(later.x - at.x, later.y - at.y)).toBeLessThan(0.5);
  });

  it("lying steady alongside, the forecastle and the quarterdeck throw together, and an end that holds throws no more (the user, 2026-12-11)", () => {
    const { w } = lyingAlongside({ gap: 1 });
    grapple(w);
    const thrown = run(w, 240, (e) => e.type === "Fast").filter((e) => e.type === "GrapnelThrown");
    expect(thrown.filter((e) => e.t === thrown[0]!.t).map((e) => e.data!.forward)).toEqual([true, false]);
    for (const end of [true, false]) {
      const i = thrown.findIndex((e) => e.data!.forward === end && e.data!.held === true);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(thrown.slice(i + 1).some((e) => e.data!.forward === end)).toBe(false);
    }
  });

  it("not steady (the gap more than half the reach), one grapnel at a time, forecastle and quarterdeck in turn", () => {
    const { w } = lyingAlongside({ gap: 6 });
    grapple(w);
    const thrown = run(w, 60).filter((e) => e.type === "GrapnelThrown");
    expect(new Set(thrown.map((e) => e.t)).size).toBe(thrown.length);
    expect(thrown.slice(0, 2).map((e) => e.data!.forward)).toEqual([true, false]);
  });

  it("the throws are the same every time, and draw nothing from the world's own stream", () => {
    const a = lyingAlongside(), b = lyingAlongside(), c = lyingAlongside();
    grapple(a.w);
    grapple(b.w);
    const ta = run(a.w, 240).filter((e) => e.type === "GrapnelThrown").map((e) => [e.t, e.data!.held]);
    const tb = run(b.w, 240).filter((e) => e.type === "GrapnelThrown").map((e) => [e.t, e.data!.held]);
    expect(ta).toEqual(tb);
    run(c.w, 240); // the same four minutes without grappling
    expect(a.w.rng.getState()).toEqual(c.w.rng.getState());
  });

  it("if the gap opens before she is fast, the lines part", () => {
    const { w, hoy } = lyingAlongside();
    grapple(w);
    run(w, 240, (e) => e.type === "GrapnelThrown" && e.data!.held === true);
    hoy.motion!.course = hoy.heading + 40; // she sheers off
    hoy.heading += 40;
    const seen = run(w, 60, (e) => e.type === "GrapnelsParted");
    expect(seen.some((e) => e.type === "GrapnelsParted")).toBe(true);
    expect(w.grapple).toBeNull();
  });
});

describe("the grapnels, when it cannot be done (alongside-by-hand.md, A6)", () => {
  it("are refused until she is abreast: her middle between the forecastle and the quarterdeck", () => {
    expect(grapple(lyingAlongside({ ahead: -30 }).w)).toEqual({ ok: false, why: "not abreast" });
    expect(grapple(lyingAlongside({ ahead: 30 }).w)).toEqual({ ok: false, why: "not abreast" });
    expect(grapple(lyingAlongside({ ahead: 10 }).w)).toEqual({ ok: true });
  });

  it("a miss is thrown again without a word, and stops nothing; a grapnel that holds is a routine report", async () => {
    const { describeEvent } = await import("../../src/present/text.ts");
    const { isRoutine } = await import("../../src/orders/world.ts");
    const { interrupts } = await import("../../src/time/controller.ts");
    // Seven and a half metres off, a throw rarely holds.
    const { w } = lyingAlongside({ gap: 7.5 });
    grapple(w);
    const throws = run(w, 45).filter((e) => e.type === "GrapnelThrown");
    const missed = throws.filter((e) => !e.data!.held);
    expect(throws).toHaveLength(3);
    expect(missed.length).toBeGreaterThanOrEqual(2);
    for (const e of missed) {
      expect(describeEvent(e, w)).toBeNull();
      expect(interrupts(e, 1, "aggressive")).toBe(false);
    }
    const held = { t: 0, type: "GrapnelThrown", significance: 1 as const, data: { object: "hoy", held: true, forward: true, thrown: 1 } };
    expect(describeEvent(held, w)).toBe("First lieutenant: A grapnel holds forward, sir.");
    expect(isRoutine(held)).toBe(true);
    expect(interrupts(held, 1, "normal")).toBe(false);
  });

  it("the men leave off when she is out of reach for two throws running, and say why", async () => {
    const { describeEvent } = await import("../../src/present/text.ts");
    const { interrupts } = await import("../../src/time/controller.ts");
    const { w, hoy } = lyingAlongside({ gap: 6 });
    grapple(w);
    // Before the first throw she is twenty metres further off, on the same course at the same speed.
    const h = (ours(w).ship.heading * Math.PI) / 180, side = Math.sign(worldToBody(ours(w).ship, hoy).y) || 1;
    hoy.x += side * 20 * Math.cos(h);
    hoy.y -= side * 20 * Math.sin(h);
    const seen = run(w, 120, (e) => e.type === "GrapnelsGivenUp");
    const gave = seen.find((e) => e.type === "GrapnelsGivenUp")!;
    expect(gave.t).toBe(20); // the throws at 5 s and 20 s could not be made
    expect(gave.data).toEqual({ object: "hoy", why: "too far" });
    expect(describeEvent(gave, w)).toBe("First lieutenant: We've left off heaving the grapnels, sir: she's too far off.");
    expect(interrupts(gave, 1, "normal")).toBe(true);
    expect(w.grapple).toBeNull();
    expect(seen.some((e) => e.type === "GrapnelThrown" || e.type === "GrapnelsParted")).toBe(false);
    // The order can be given again when she is back alongside.
    expect(grapple(w)).toEqual({ ok: false, why: "not alongside" });
  });

  it("one throw out of reach is not enough: they throw again when she is back", () => {
    const { w, hoy } = lyingAlongside({ gap: 6 });
    grapple(w);
    const h = (ours(w).ship.heading * Math.PI) / 180, side = Math.sign(worldToBody(ours(w).ship, hoy).y) || 1;
    const shift = (m: number) => { hoy.x += side * m * Math.cos(h); hoy.y -= side * m * Math.sin(h); };
    shift(20);
    run(w, 10); // the throw at 5 s cannot be made
    shift(-20);
    const seen = run(w, 30);
    expect(seen.some((e) => e.type === "GrapnelsGivenUp")).toBe(false);
    expect(seen.filter((e) => e.type === "GrapnelThrown").length).toBeGreaterThanOrEqual(1);
  });

  it("the reason: too much way between them, drawn ahead, dropped astern, or too far off", async () => {
    const { outOfReach } = await import("../../src/orders/grapnels.ts");
    const { describeEvent } = await import("../../src/present/text.ts");
    const w = createTrial("hoy", 1, { par: false });
    const says = (why: string | null) => (why ? describeEvent({ t: 0, type: "GrapnelsGivenUp", significance: 2, data: { object: "hoy", why } }, w) : null);
    const lying = { gap: 2, relKn: 0.3, along: 0, abreast: true };
    expect(outOfReach(lying)).toBeNull();
    expect(says(outOfReach({ ...lying, relKn: 1.2 }))).toBe("First lieutenant: We've left off heaving the grapnels, sir: there's too much way between us.");
    expect(says(outOfReach({ ...lying, along: 20, abreast: false }))).toBe("First lieutenant: We've left off heaving the grapnels, sir: she's drawn ahead of us.");
    expect(says(outOfReach({ ...lying, along: -20, abreast: false }))).toBe("First lieutenant: We've left off heaving the grapnels, sir: she's dropped astern.");
    expect(says(outOfReach({ ...lying, gap: 13 }))).toBe("First lieutenant: We've left off heaving the grapnels, sir: she's too far off.");
    // Between the grapnels' reach and where lines part, they go on throwing: she may yet come in.
    expect(outOfReach({ ...lying, gap: 10 })).toBeNull();
  });

  it("with a line holding, her going out of reach tears it away: the lines part", () => {
    const { w, hoy } = lyingAlongside();
    grapple(w);
    run(w, 240, (e) => e.type === "GrapnelThrown" && e.data!.held === true);
    // She drops astern at half a knot, close alongside still.
    underWay(hoy, hoy.heading, ours(w).ship.u - 0.5 * KNOT);
    const seen = run(w, 240, (e) => e.type === "GrapnelsParted" || e.type === "Fast" || e.type === "GrapnelsGivenUp");
    expect(seen.some((e) => e.type === "GrapnelsGivenUp")).toBe(false);
  });
});

describe("boarders away, and cast off", () => {
  function fast() {
    const g = lyingAlongside();
    beatToQuarters(g.w);
    ours(g.w).quarters!.readyAt = g.w.t; // cleared for action: the boarders are mustered
    grapple(g.w);
    run(g.w, 300, (e) => e.type === "Fast");
    return g;
  }

  it("boarders only go when she is fast", () => {
    expect(boardersAway(lyingAlongside().w)).toEqual({ ok: false, why: "not fast" });
  });

  it("the boarders take her, and the exercise is finished, timed from the start", () => {
    const { w, ex } = fast();
    expect(boardersAway(w)).toEqual({ ok: true });
    const seen = run(w, 120, (e) => e.type === "Finished");
    expect(seen.map((e) => e.type)).toContain("Boarded");
    expect(ex.progress.taken).toBe(true);
    expect(ex.progress.finished).toBe(true);
    expect(ex.result?.accomplished).toBe(true);
  });

  it("cast off is refused with the boarders still across; after, she is let go and lies to", () => {
    const { w, hoy } = fast();
    boardersAway(w);
    run(w, 10);
    expect(castOff(w)).toEqual({ ok: false, why: "boarders across" });
    run(w, 120, (e) => e.type === "Finished");
    expect(castOff(w)).toEqual({ ok: true });
    expect(hoy.motion!.state).toBe("lying to");
    expect(w.grapple).toBeNull();
    const x = hoy.x;
    run(w, 60);
    expect(hoy.x).toBe(x);
  });
});

describe("the grapnels and boarders, as the officers report them", () => {
  it("a grapnel holding or missing, fast, the lines parted, and the boarders' report", async () => {
    const { describeEvent } = await import("../../src/present/text.ts");
    const w = createTrial("hoy", 1, { par: false });
    const ev = (type: string, data: Record<string, unknown>) => describeEvent({ t: 0, type, significance: 2, data }, w);
    expect(ev("GrapnelThrown", { object: "hoy", held: true, forward: true })).toBe("First lieutenant: A grapnel holds forward, sir.");
    expect(ev("GrapnelThrown", { object: "hoy", held: true, forward: false })).toBe("First lieutenant: A grapnel holds aft, sir.");
    expect(ev("GrapnelThrown", { object: "hoy", held: false, forward: true })).toBeNull(); // thrown again without a word
    expect(ev("Fast", { object: "hoy" })).toBe("First lieutenant: Fast, sir, fore and aft. She's lashed alongside.");
    expect(ev("GrapnelsParted", { object: "hoy", held: 1 })).toBe("First lieutenant: The grapnel line has parted, sir! She's away from us.");
    expect(ev("GrapnelsParted", { object: "hoy", held: 2 })).toBe("First lieutenant: The grapnel lines have parted, sir! She's away from us.");
    expect(ev("Boarded", { object: "hoy", name: "the hoy" })).toBe("First lieutenant: Boarders aboard her, sir. The hoy is ours.");
  });
});
