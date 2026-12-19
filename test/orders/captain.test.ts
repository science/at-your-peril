import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { captainOf, createCaptain, drawChoice, openDecisions, planOptions } from "../../src/orders/captain.ts";
import { createObject } from "../../src/objects/objects.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { closestApproaches, runAhead } from "../../src/orders/reckoning.ts";
import { beatToQuarters, clearingLeft } from "../../src/orders/quarters.ts";
import { trackedVessel } from "../../src/orders/tracked.ts";
import { cloneWorld, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { shamFight } from "./support.ts";

const range = (w: World) => Math.hypot(w.ships[1]!.ship.x - ours(w).ship.x, w.ships[1]!.ship.y - ours(w).ship.y);

/** Step the world `seconds`, the least range seen. */
function run(w: World, seconds: number): number {
  let least = Infinity;
  for (const end = w.t + seconds; w.t < end - 1e-9;) { stepWorld(w); least = Math.min(least, range(w)); }
  return least;
}

/** The shot her guns on a side are to load next, if all agree; else null. */
function nextShot(v: World["ships"][number], side: "starboard" | "larboard"): string | null {
  const shots = new Set(v.cls.armament!.filter((g) => g.side === side).map((g) => v.guns!.state[g.id]!.shot));
  return shots.size === 1 ? [...shots][0]! : null;
}

describe("her choice of shot (raking-fire.md, R5)", () => {
  // The Apollo heads east from the origin; the Circe lies to her north, heading east too, her starboard side toward her.
  it("loads grape inside a cable and a half, and lays it on the deck, whatever his temperament", () => {
    for (const temperament of ["eager", "careful"] as const) {
      const { w, circe } = shamFight({ x: 0, y: 220, heading: 90, speedKn: 6, captain: { temperament } });
      run(w, 8);
      expect(nextShot(circe, "starboard")).toBe("grape");
      expect(circe.guns!.aim).toBe("hull");
    }
  });

  // A careful captain goes by the French manual (T105 item 5, the user's decision 2026-12-18): his broadside laid at
  // her hull and fired as his side rises; chain at her rigging only within two cables (Douglas's 400 m for dismantling
  // shot), every gun of the broadside with the one kind of shot. Before, he laid round and chain at her rigging out to
  // four cables (docs/review/mast-hits-2026-12-18.md).
  it("loads round shot at her hull beyond a cable and a half, eager or careful; a careful captain fires as his side rises", () => {
    for (const temperament of ["eager", "careful"] as const) {
      const { w, circe } = shamFight({ x: 0, y: 600, heading: 90, speedKn: 6, captain: { temperament } });
      run(w, 8);
      expect(nextShot(circe, "starboard"), temperament).toBe("round");
      expect(circe.guns!.aim, temperament).toBe("hull");
      expect(!!circe.guns!.rising, temperament).toBe(temperament === "careful");
    }
  });

  it("a careful captain loads chain at her rigging within two cables, outside the grape's cable and a half", () => {
    const careful = shamFight({ x: 0, y: 340, heading: 90, speedKn: 6, captain: { temperament: "careful" } });
    run(careful.w, 8);
    expect(nextShot(careful.circe, "starboard")).toBe("chain");
    expect(careful.circe.guns!.aim).toBe("rigging");
    const eager = shamFight({ x: 0, y: 340, heading: 90, speedKn: 6, captain: { temperament: "eager" } });
    run(eager.w, 8);
    expect(nextShot(eager.circe, "starboard")).toBe("round");
  });

  it("loads round shot to rake her, at any range (Douglas: single shot and full charges for raking fire)", () => {
    // Across the Apollo's stern, heading north: her starboard broadside bears along the Apollo's length.
    const { w, circe } = shamFight({ x: -240, y: 0, heading: 0, speedKn: 3, captain: { temperament: "eager" } });
    run(w, 4);
    expect(nextShot(circe, "starboard")).toBe("round");
  });
});

describe("the opposing captain by the coded rules (the-opposing-captain.md, P2 and P3)", () => {
  it("settles his strategy first, as doctrine, then his plan; each decision taken at its due time by the rules", () => {
    const { w, captain } = shamFight();
    run(w, 1);
    expect(captain.pending?.about).toBe("strategy");
    expect(captain.pending!.due).toBe(captain.pending!.raised + 30);
    run(w, 45);
    expect(captain.strategy).toBe("close"); // a raw crew under an eager captain, against a ship believed smart
    expect(captain.decided[0]).toMatchObject({ about: "strategy", by: "rules", chosen: "close" });
    expect(captain.decided[1]).toMatchObject({ about: "plan", why: "start", by: "rules" });
    expect(captain.plan?.kind).toBe("close");
  });

  it("closes an Apollo held on her course, holds his range on her beam, fires, and never comes inside half a cable", () => {
    const { w, circe, captain } = shamFight();
    issueOrder(w, { kind: "steer", heading: 90 });
    const least = run(w, 40 * 60);
    expect(least).toBeGreaterThan(0.75 * CABLE);
    expect(captain.fouls).toBe(0);
    expect(range(w)).toBeLessThan(2.5 * CABLE);
    expect(captain.plan?.kind).toBe("engage-abeam");
    expect(Object.values(circe.guns!.state).filter((s) => s.fired).length).toBeGreaterThan(10);
  }, 600_000);

  it("turns when about to be raked: she will cross his stern inside a minute", () => {
    // He heads north; the Apollo comes east, to pass under his stern.
    const { w, captain } = shamFight({ x: 250, y: 150, heading: 0, speedKn: 3 });
    issueOrder(w, { kind: "steer", heading: 90 });
    captain.strategy = "close"; // decided already
    run(w, 30);
    const raked = captain.decided.find((d) => d.why === "raked");
    expect(raked?.chosen).toBe("bring-to-bear");
    expect(raked!.due - raked!.raised).toBe(10);
  });

  it("thinks again at a heavy ruling against him: his wheel shot away, or a share of his men (P11)", () => {
    const { w, circe, captain } = shamFight({ x: 0, y: -600, heading: 0, speedKn: 4 });
    captain.strategy = "close";
    run(w, 30);
    const before = captain.decided.filter((d) => d.why === "ruling").length;
    circe.rulings = { out: {}, dismounted: [], cut: [], leaks: 0, log: [{ t: w.t, men: 0, wheel: true } as never], wheel: { tackles: w.t + 120, repaired: w.t + 600 }, touched: { sails: [], sections: [] } };
    run(w, 30);
    const ruled = captain.decided.filter((d) => d.why === "ruling");
    expect(ruled.length).toBe(before + 1);
    run(w, 60);
    expect(captain.decided.filter((d) => d.why === "ruling").length).toBe(before + 1); // once, not while it lasts
    circe.rulings.out = { marines: Math.ceil(0.1 * circe.cls.complement) };
    run(w, 60);
    expect(captain.decided.filter((d) => d.why === "ruling").length).toBe(before + 2);
  });

  it("weighs the damage ruled: badly hurt, with her hardly touched, he hauls off, eager or careful (captain-by-the-labels.md, rule 5)", async () => {
    const { codedPlan } = await import("../../src/orders/captain-rules.ts");
    const { lookOf } = await import("../../src/orders/captain.ts");
    const hurt = (share: number) => ({ out: { marines: Math.ceil(share * THAMES.complement) }, dismounted: [], cut: [], leaks: 0, log: [], touched: { sails: [], sections: [] } });
    for (const temperament of ["careful", "eager"] as const) {
      const { w, circe, captain } = shamFight({ x: 0, y: -500, heading: 90, speedKn: 4, captain: { temperament } });
      captain.strategy = "close";
      const options = planOptions(lookOf(w, circe, captain)!.f);
      const unhurt = codedPlan(lookOf(w, circe, captain)!, options);
      expect(unhurt, temperament).not.toBe("haul-off");
      circe.rulings = hurt(0.15);
      expect(codedPlan(lookOf(w, circe, captain)!, options), `${temperament}, a few out`).toBe(unhurt);
      circe.rulings = hurt(0.21);
      expect(codedPlan(lookOf(w, circe, captain)!, options), `${temperament}, a great part out`).toBe("haul-off");
      ours(w).rulings = hurt(0.1);
      expect(codedPlan(lookOf(w, circe, captain)!, options), `${temperament}, both hurt`).toBe(unhurt);
    }
  });

  it("hauls off with her on his quarter, his guns still bearing: he does not show her his stern (captain-by-the-labels.md, L5)", async () => {
    const { lookOf, startPlan } = await import("../../src/orders/captain.ts");
    // The Circe two cables to leeward of the Apollo, both standing east; she hauls off, and could run dead before the wind.
    const { w, circe, captain } = shamFight({ x: 0, y: -400, heading: 90, speedKn: 5 });
    captain.strategy = "close";
    run(w, 2);
    startPlan(lookOf(w, circe, captain)!, "haul-off");
    captain.pending = null;
    captain.nextReview = Infinity;
    let most = 0;
    const r0 = range(w);
    for (const end = w.t + 120; w.t < end && captain.plan?.kind === "haul-off";) {
      stepWorld(w);
      most = Math.max(most, Math.abs(lookOf(w, circe, captain)!.f.herBearing));
    }
    expect(most).toBeLessThan(135);
    expect(range(w)).toBeGreaterThan(r0);
  });

  it("engaging abeam, turns his broadside to her when it has not borne for a while: two ships keeping station on each other's beam need not chase stern to stem (L5)", async () => {
    const { lookOf, startPlan } = await import("../../src/orders/captain.ts");
    // Our ship keeps station two cables off her beam while she keeps station on ours (the sham fight demo at seed 4 chased so for fifty minutes).
    const { w, circe, captain } = shamFight({ x: 0, y: -450, heading: 90, speedKn: 5 });
    captain.strategy = "close";
    stepWorld(w);
    startPlan(lookOf(w, circe, captain)!, "engage-abeam");
    captain.pending = null;
    issueOrder(w, { kind: "keep-station", target: "circe", name: "the Circe", mode: "station", at: { bearing: 90, range: 370 } });
    let unborne = 0, longest = 0;
    for (const end = w.t + 1800; w.t < end;) {
      stepWorld(w);
      const f = lookOf(w, circe, captain)!.f;
      unborne = f.mySide ? 0 : unborne + 0.5;
      if (captain.plan?.kind === "engage-abeam") longest = Math.max(longest, unborne);
    }
    expect(longest).toBeLessThan(90);
  });

  it("raking her or bringing his broadside to bear, does not think again because she alters course: each runs to its own end (T57)", async () => {
    const { alarmsOf, lookOf, startPlan } = await import("../../src/orders/captain.ts");
    const { w, circe, captain } = shamFight({ x: 0, y: -600, heading: 0, speedKn: 4 });
    captain.strategy = "close";
    stepWorld(w);
    const altered = (kind: "rake" | "bring-to-bear" | "engage-abeam") => {
      const l = lookOf(w, circe, captain)!;
      startPlan(l, kind).herHeading = l.her.heading + 90; // she has turned ninety degrees since it began
      return !!alarmsOf(l, "going")["she-altered"];
    };
    // She turns from a rake, or from the broadside he is bringing to bear: he follows her round with it.
    expect(altered("rake")).toBe(false);
    expect(altered("bring-to-bear")).toBe(false);
    // Keeping station on her, her new course is cause to think again.
    expect(altered("engage-abeam")).toBe(true);
  });

  it("passing her on a counter-course within reach, keeps his broadside on her as she passes, not turning away at once for his station (T57)", async () => {
    const { lookOf, startPlan } = await import("../../src/orders/captain.ts");
    // She steers west two cables to windward of our track, the Apollo east: they pass broadside to broadside. Keeping
    // station on her beam he would turn round for her course in mid-pass, the helm hard over and his stern to her.
    const { w, circe, captain } = shamFight({ x: 150, y: 450, heading: 270, speedKn: 5 });
    issueOrder(w, { kind: "steer", heading: 90 });
    captain.strategy = "close";
    stepWorld(w);
    startPlan(lookOf(w, circe, captain)!, "engage-abeam");
    captain.pending = null;
    captain.nextReview = Infinity;
    let bore = 0, looks = 0, hard = 0, slowest = Infinity;
    for (const end = w.t + 120; w.t < end && captain.plan?.kind === "engage-abeam";) {
      stepWorld(w);
      looks++;
      if (lookOf(w, circe, captain)!.f.mySide) bore++;
      if (Math.abs(circe.ship.rudder) > 20) hard++;
      slowest = Math.min(slowest, circe.ship.u);
    }
    expect(looks).toBeGreaterThan(120); // a minute's pass at least
    // Her broadside bears all the pass, and she bears away with the Apollo on the helm, keeping her way.
    expect(bore / looks).toBeGreaterThan(0.95);
    expect(hard / looks).toBeLessThan(0.2);
    expect(slowest / 0.5144).toBeGreaterThan(5);
  });

  it("keeps his ship clear of a buoy on his track, as a master would (par's fight passed the mark boat at thirty metres; L5)", async () => {
    const { lookOf, startPlan } = await import("../../src/orders/captain.ts");
    const { w, circe, captain } = shamFight();
    captain.strategy = "close";
    stepWorld(w);
    startPlan(lookOf(w, circe, captain)!, "close");
    captain.pending = null;
    captain.nextReview = Infinity;
    run(w, 60);
    // A buoy where she will be in three minutes, as a copy of the world sailed ahead finds her.
    const ahead = cloneWorld(w);
    for (const end = ahead.t + 180; ahead.t < end;) stepWorld(ahead);
    const there = ahead.ships.find((v) => v.id === "circe")!.ship;
    w.objects.push(createObject("can", { id: "b", name: "the buoy", x: there.x, y: there.y }));
    const b = w.objects.at(-1)!;
    let least = Infinity;
    for (const end = w.t + 300; w.t < end;) {
      stepWorld(w);
      least = Math.min(least, Math.hypot(b.x - circe.ship.x, b.y - circe.ship.y));
    }
    expect(least).toBeGreaterThan(40);
  });

  it("rakes when offered: her stern will lie under his broadside", () => {
    const { w, captain } = shamFight({ x: -250, y: -300, heading: 0, speedKn: 5 });
    issueOrder(w, { kind: "steer", heading: 90 });
    captain.strategy = "close";
    run(w, 30);
    expect(captain.decided.some((d) => d.chosen === "rake")).toBe(true);
  });

  it("offers only the plans that make sense: no rake without a raking chance, no weather gauge when he holds it", () => {
    const { w, captain } = shamFight();
    run(w, 1);
    const options = planOptions(captain.pending!.facts);
    expect(options).not.toContain("rake");
    expect(options).not.toContain("weather-gauge"); // he lies two miles to windward
    expect(options).toContain("haul-off");
    expect(options).toContain("engage-abeam");
  });

  it("is not himself in our master's forecast: in the copy sailed ahead he decides nothing and gives no orders", () => {
    const { w, captain } = shamFight();
    run(w, 1);
    const before = JSON.stringify(captain);
    const f = runAhead(w, 120, { stream: "own" });
    expect(f.track.length).toBeGreaterThan(0);
    expect(JSON.stringify(captain)).toBe(before); // the real one untouched
    const copyCaptainAhead = captain.pending?.due ?? 0;
    expect(copyCaptainAhead).toBeGreaterThan(w.t); // still pending in the real world
  });

  it("draws his choice from the answer's weights with his own dice: our ship goes on exactly the same whatever he decides", () => {
    const a = shamFight(), b = shamFight();
    for (const s of [a, b]) issueOrder(s.w, { kind: "steer", heading: 90 });
    run(a.w, 1); run(b.w, 1);
    // The same strategy question answered two ways.
    a.captain.pending!.answer = { probs: { "weather-gauge": 1, leeward: 0, close: 0 }, by: "jev" };
    b.captain.pending!.answer = { probs: { "weather-gauge": 0, leeward: 1, close: 0 }, by: "jev" };
    for (let i = 0; i < 600; i++) {
      stepWorld(a.w); stepWorld(b.w);
      expect(ours(a.w).ship).toEqual(ours(b.w).ship);
    }
    expect(a.captain.strategy).toBe("weather-gauge");
    expect(b.captain.strategy).toBe("leeward");
    expect(a.captain.decided[0]!.by).toBe("jev");
  });

  it("counts an answer's weights as a draw, not the top answer: over many draws the weights show", () => {
    const { w, circe, captain } = shamFight();
    run(w, 1);
    const d = captain.pending!;
    const counts: Record<string, number> = {};
    for (let i = 0; i < 400; i++) {
      const c = drawChoice(w, circe, d, { probs: { "weather-gauge": 0.25, leeward: 0.25, close: 0.5 }, by: "jev" });
      counts[c] = (counts[c] ?? 0) + 1;
    }
    expect(counts.close!).toBeGreaterThan(150);
    expect(counts.leeward!).toBeGreaterThan(60);
  });

  it("lists the decisions waiting for an answer, for a provider", () => {
    const { w, circe } = shamFight();
    run(w, 1);
    const open = openDecisions(w);
    expect(open).toHaveLength(1);
    expect(open[0]!.vessel).toBe(circe);
    expect(captainOf(circe)).toBe(open[0]!.captain);
  });

  it("commanding the Apollo by the same rules, with a smart crew and 18-pounders, chooses to stand off to leeward", () => {
    const { w } = shamFight();
    const me = ours(w);
    me.officer = createCaptain("circe", { believes: "raw" });
    run(w, 60);
    expect(captainOf(me)!.strategy).toBe("leeward");
  });

  it("reckons from his own ship: our frigate is a vessel he can keep station on, and closing him by dead reckoning", () => {
    const { w, circe } = shamFight({ x: 0, y: 1500, heading: 180, speedKn: 6 });
    expect(trackedVessel(w, "apollo", circe)?.name).toBe("Apollo");
    expect(trackedVessel(w, "apollo")).toBeNull(); // ours, seen from ours
    const cpa = closestApproaches(w, 600, circe);
    expect(cpa.map((a) => a.object)).toContain("apollo");
  });

  it("fights under less canvas when his heel holds his guns from her: shot over at close range (P9 matches, seed 4)", async () => {
    const { fightingSail } = await import("../../src/orders/routines.ts");
    const { lookOf, startPlan } = await import("../../src/orders/captain.ts");
    const { w, circe, captain } = shamFight();
    const l = lookOf(w, circe, captain)!;
    startPlan(l, "engage-abeam");
    const upright = fightingSail({ ...l, f: { ...l.f, band: "close", myHeel: "ok" } });
    expect(fightingSail({ ...l, f: { ...l.f, band: "beyond", myHeel: "short" } })).toBe(upright); // out of reach the heel matters not
    const heeled = fightingSail({ ...l, f: { ...l.f, band: "close", myHeel: "over" } });
    const ladder = circe.cls.sailLadder;
    expect(ladder.indexOf(heeled)).toBeGreaterThan(ladder.indexOf(upright));
    expect(fightingSail({ ...l, f: { ...l.f, band: "close", myHeel: "ok" } })).toBe(heeled); // once shortened for it, for the rest of the plan
  });

  it("clears for action as his company is drilled: a raw one in twelve minutes, ours in six", () => {
    const { w, circe } = shamFight();
    circe.quarters = null; ours(w).quarters = null;
    beatToQuarters(w, circe); beatToQuarters(w);
    expect(clearingLeft(w, circe)).toBe(720);
    expect(clearingLeft(w)).toBe(360);
  });
});
