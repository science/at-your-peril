import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { isSet, resolvePreset } from "../../src/ship/ship.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { knots } from "../../src/core/units.ts";
import { belay, endsDefinitely, estimateWeatherliness, issueOrder, issueOrders, objectiveInHand } from "../../src/orders/orders.ts";
import { frigateAtSea, sail } from "./support.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours } from "../../src/orders/world.ts";

const completedOrders = (events: GameEvent[]) => events.filter((e) => e.type === "OrderCompleted");

describe("orders", () => {
  it("steer: comes round to the course and reports when steady on it", () => {
    const w = frigateAtSea({ heading: 90 });
    const order = issueOrder(w, { kind: "steer", heading: 135 });
    const events = sail(w, 600, (t) => t.includes("OrderCompleted"));
    expect(completedOrders(events)).toHaveLength(1);
    expect(order.status).toBe("completed");
    expect(Math.abs(norm180(ours(w).ship.heading - 135))).toBeLessThan(4);
  });

  it("steer for a distance: holds the course until the log shows the distance run, then asks for orders", () => {
    const w = frigateAtSea({ heading: 90 });
    const order = issueOrder(w, { kind: "steer", heading: 112.5, distanceNm: 0.93 });
    sail(w, 120);
    expect(order.status).toBe("active"); // steady on the course long since, but not done
    const events = sail(w, 1800, (t) => t.includes("OrderCompleted"));
    const done = completedOrders(events)[0];
    expect(done?.data).toMatchObject({ kind: "steer", distanceNm: 0.93 });
    expect(done?.significance).toBe(2); // wakes the captain, as beat-to does
    expect(ours(w).run).toBeGreaterThanOrEqual(0.93 * NAUTICAL_MILE);
    expect(ours(w).run).toBeLessThan(0.93 * NAUTICAL_MILE + 10);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 112.5 }); // she holds her course
  });

  it("steer for a distance: counts the distance through the water, by the log", () => {
    const w = frigateAtSea({ heading: 90 });
    w.current = { east: 0, north: knots(2) }; // a tide setting her north
    issueOrder(w, { kind: "steer", heading: 90, distanceNm: 0.5 });
    const x0 = ours(w).ship.x;
    sail(w, 1800, (t) => t.includes("OrderCompleted"));
    expect(Math.abs(ours(w).ship.x - x0 - 0.5 * NAUTICAL_MILE)).toBeLessThan(60); // made good east by the log
  });

  it("a new order starts the log afresh", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 90, distanceNm: 5 });
    sail(w, 300);
    expect(ours(w).run).toBeGreaterThan(500);
    issueOrder(w, { kind: "steer", heading: 90, distanceNm: 5 });
    expect(ours(w).run).toBe(0);
  });

  it("make sail: the crew sets the plan while the ship keeps her course", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 90 });
    issueOrder(w, { kind: "make-sail", preset: "double-reefed topsails" });
    const events = sail(w, 1800, (t) => t.includes("OrderCompleted") && ours(w).sailOrder === null);
    expect(events.some((e) => e.type === "OrderCompleted" && e.data?.kind === "make-sail")).toBe(true);
    const plan = resolvePreset(APOLLO, "double-reefed topsails");
    expect(Object.entries(plan).every(([id, p]) => isSet(ours(w).ship.sails[id]!) === p.set)).toBe(true);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 90 }); // the sail order did not replace the helm order
  });

  it("tack: comes about and reports the order complete", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6 });
    issueOrder(w, { kind: "full-and-by" });
    sail(w, 120);
    issueOrder(w, { kind: "tack" });
    const events = sail(w, 600, (t) => t.includes("OrderCompleted"));
    expect(completedOrders(events)[0]?.data?.kind).toBe("tack");
    expect(norm180(0 - ours(w).ship.heading)).toBeLessThan(0); // wind now on the larboard side
  });

  it("belay: stops a manoeuvre and steadies her on her present heading", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6 });
    issueOrder(w, { kind: "full-and-by" });
    sail(w, 60);
    const tack = issueOrder(w, { kind: "wear" });
    sail(w, 30);
    belay(w);
    expect(tack.status).toBe("belayed");
    expect(ours(w).crew.manoeuvre).toBeNull();
    expect(ours(w).crew.helm.order.kind).toBe("course");
    expect(Object.values(ours(w).ship.trim).every((g) => g.mode === "auto")).toBe(true);
  });

  it("a new helm order after heaving to fills the backed topsail again", () => {
    for (const spec of [{ kind: "steer", heading: 270 }, { kind: "full-and-by" }, { kind: "beat-to", bearing: 0, distanceNm: 3 }] as const) {
      const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6 });
      issueOrder(w, { kind: "heave-to" });
      sail(w, 600, (t) => t.includes("OrderCompleted"));
      expect(ours(w).tel!.sailForces["main-topsail"]!.x).toBeLessThan(0); // the main topsail aback
      issueOrder(w, spec);
      expect(ours(w).crew.manoeuvre).toBeNull();
      expect(Object.values(ours(w).ship.trim).every((g) => g.mode === "auto")).toBe(true);
    }
  });

  describe("hove to", () => {
    // How she lies once hove to: the true wind angle and her speed through the water, sampled
    // every ten seconds for ten minutes after she is round.
    const lie = (w: ReturnType<typeof frigateAtSea>) => {
      issueOrder(w, { kind: "heave-to" });
      sail(w, 900, (t) => t.includes("OrderCompleted"));
      const twa: number[] = [], u: number[] = [];
      for (let i = 0; i < 60; i++) {
        sail(w, 10);
        twa.push(Math.abs(norm180(w.wind.meanDir - ours(w).ship.heading)));
        u.push(ours(w).ship.u);
      }
      return { twa, u };
    };
    // Regression (UAT 2026-12-05): hove to, she paid off until the wind was on her quarter. The
    // fore yards were braced on past shivering until the fore topsail was aback, and that pushed
    // her head off the wind.
    for (const [name, opts] of [
      ["from close-hauled under plain sail, force 4", { heading: 360 - 61.875, speedKn: 6, windKn: 13 }],
      ["from a beam reach under all plain sail, force 4", { heading: 270, speedKn: 7, windKn: 13, preset: "all plain sail" }],
      ["from close-hauled under topsails, force 5", { heading: 360 - 61.875, speedKn: 5, windKn: 19, preset: "topsails" }],
    ] as const) {
      it(`lies five to seven points off the wind and stays there, with hardly any way on: ${name}`, () => {
        const { twa, u } = lie(frigateAtSea(opts));
        const all = twa.map((x) => x.toFixed(0)).join(" ");
        // Never near irons (under 3½ points), never paid off abaft the beam ...
        expect(Math.min(...twa), all).toBeGreaterThan(40);
        expect(Math.max(...twa), all).toBeLessThan(80);
        // ... and in the last five minutes, settled: she swings through no more than a point and a half.
        // (She is hove to sooner since heaving to brakes hard, laying-aback.md L3, so these five minutes begin sooner.)
        const last = twa.slice(30);
        expect(Math.max(...last) - Math.min(...last), all).toBeLessThan(1.5 * 11.25);
        expect(Math.max(...u.slice(30).map(Math.abs)), u.map((x) => x.toFixed(2)).join(" ")).toBeLessThan(0.5);
      });
    }

    it("her fore yards are trimmed between full and shivering, never braced round aback", () => {
      const w = frigateAtSea({ heading: 270, speedKn: 7, windKn: 13, preset: "all plain sail" });
      issueOrder(w, { kind: "heave-to" });
      for (let i = 0; i < 120; i++) {
        sail(w, 10);
        expect(ours(w).tel!.sailForces["fore-topsail"]?.x ?? 0, `t ${w.t}`).toBeGreaterThan(-500);
      }
    });

    it("heave to given again while she is heaving to carries on, not starting over", () => {
      const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6, windKn: 13 });
      issueOrder(w, { kind: "heave-to" });
      sail(w, 30);
      const m = ours(w).crew.manoeuvre!;
      const phaseT = m.phaseT;
      issueOrder(w, { kind: "heave-to" });
      expect(ours(w).crew.manoeuvre).toBe(m);
      expect(ours(w).crew.manoeuvre!.phaseT).toBe(phaseT);
      const events = sail(w, 900, (t) => t.includes("OrderCompleted"));
      expect(events.some((e) => e.type === "OrderCompleted")).toBe(true);
    });

    it("heave to given when she is already hove to is done at once, and she stays as she lies", () => {
      const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6, windKn: 13 });
      issueOrder(w, { kind: "heave-to" });
      sail(w, 900, (t) => t.includes("OrderCompleted"));
      const m = ours(w).crew.manoeuvre!;
      expect(m.done).toBe(true);
      const order = issueOrder(w, { kind: "heave-to" });
      expect(order.status).toBe("completed");
      expect(ours(w).crew.manoeuvre).toBe(m);
    });

    // UAT 2026-12-05: "set all plain sail" when hove to set the courses, but the main topsail
    // stayed aback and the helm a-lee until "full and by". Making sail means getting under way.
    const hoveTo = () => {
      const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6, windKn: 13 }); // wind on her starboard side
      const heaveTo = issueOrder(w, { kind: "heave-to" });
      sail(w, 900, (t) => t.includes("OrderCompleted"));
      expect(ours(w).crew.manoeuvre?.phase).toBe("hove to");
      return { w, heaveTo };
    };

    it("the courses are hauled up into their gear, not furled, while she lies to", () => {
      const { w } = hoveTo();
      for (const id of ["fore-course", "main-course"]) expect(ours(w).ship.sails[id]!.stage).toBe("gear");
    });

    it("heaving to, the courses are spilled in the first 15 s and hauled up by 45 s (working-the-sails.md, R3)", () => {
      const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 5, windKn: 13, preset: "plain sail" });
      issueOrder(w, { kind: "heave-to" });
      const stageAt: Record<number, string> = {};
      for (let t = 0.5; t <= 50; t += 0.5) { sail(w, 0.5); stageAt[t] = ours(w).ship.sails["main-course"]!.stage; }
      expect(stageAt[10]).toBe("set");
      expect(stageAt[20]).toBe("flying");
      expect(stageAt[40]).toBe("flying");
      expect(stageAt[50]).toBe("gear");
    });

    it("making sail that sets the courses fills her, and she stands on full and by on the tack she lay on", () => {
      const { w, heaveTo } = hoveTo();
      issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
      expect(ours(w).crew.manoeuvre).toBeNull();
      expect(heaveTo.status).toBe("completed"); // hove to, the order was done; she lies to on no order
      expect(ours(w).order?.spec).toEqual({ kind: "full-and-by", tack: "starboard" });
      expect(Object.values(ours(w).ship.trim).every((g) => g.mode === "auto")).toBe(true);
      sail(w, 600); // from a standstill, close-hauled in force 4, she gathers way slowly
      expect(ours(w).ship.sails["main-course"]!.stage).toBe("set");
      expect(ours(w).ship.u).toBeGreaterThan(2);
      expect(ours(w).tel!.sailForces["main-topsail"]!.x).toBeGreaterThan(0); // drawing, not aback
    });

    it("making sail that sets any sail she does not carry hove to fills her", () => {
      const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 5, windKn: 13, preset: "topsails" });
      issueOrder(w, { kind: "heave-to" });
      sail(w, 900, (t) => t.includes("OrderCompleted"));
      issueOrder(w, { kind: "make-sail", preset: "plain sail" });
      expect(ours(w).crew.manoeuvre).toBeNull();
    });

    it("the standing order to carry all she will bear fills her", () => {
      const { w } = hoveTo();
      issueOrder(w, { kind: "carry-sail" });
      expect(ours(w).crew.manoeuvre).toBeNull();
      expect(ours(w).order?.spec.kind).toBe("full-and-by");
    });

    it("shortening sail keeps her hove to, as when she heaves to to reef", () => {
      const { w, heaveTo } = hoveTo();
      const m = ours(w).crew.manoeuvre;
      issueOrder(w, { kind: "make-sail", preset: "reefed topsails" });
      expect(ours(w).crew.manoeuvre).toBe(m);
      expect(heaveTo.status).toBe("completed");
      expect(ours(w).order).toBeNull();
      sail(w, 300);
      expect(ours(w).crew.manoeuvre?.phase).toBe("hove to");
      expect(Math.abs(ours(w).ship.u)).toBeLessThan(1);
    });

    it("making sail before the courses are clewed up stops heaving to, and she holds her heading", () => {
      const w = frigateAtSea({ heading: 270, speedKn: 7, windKn: 13 });
      issueOrder(w, { kind: "heave-to" });
      sail(w, 10);
      expect(ours(w).crew.manoeuvre?.phase).toBe("haul up the courses");
      const heading = Math.round(ours(w).ship.heading);
      issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
      expect(ours(w).crew.manoeuvre).toBeNull();
      expect(ours(w).order?.spec).toEqual({ kind: "steer", heading });
    });

    it("making sail and another order when hove to: the sail order fills her and the other is given with it", () => {
      const { w } = hoveTo();
      issueOrders(w, [{ kind: "make-sail", preset: "all plain sail" }, { kind: "steer", heading: 270 }]);
      expect(ours(w).crew.manoeuvre).toBeNull();
      expect(ours(w).order?.spec).toEqual({ kind: "steer", heading: 270 });
      expect(ours(w).queue).toBeNull();
    });
  });

  it("bracing the yards round after heaving to is not reported as being taken aback", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6, windKn: 13 });
    issueOrder(w, { kind: "heave-to" });
    sail(w, 600, (t) => t.includes("OrderCompleted"));
    issueOrder(w, { kind: "steer", heading: 270 });
    const events = sail(w, 300);
    expect(events.filter((e) => e.type === "TakenAback")).toEqual([]);
  });

  it("beat to: works up to windward and reports the mark reached", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6 });
    issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 3 });
    const events = sail(w, 4 * 3600, (t) => t.includes("OrderCompleted"));
    expect(completedOrders(events)[0]?.data?.kind).toBe("beat-to");
    expect(ours(w).ship.y).toBeGreaterThan(3 * NAUTICAL_MILE - 400);
  });

  it("estimates how close she can lie from her polar", () => {
    const w = estimateWeatherliness(APOLLO, "plain sail", 19);
    expect(w.closeHauledTwa).toBeGreaterThanOrEqual(56);
    expect(w.closeHauledTwa).toBeLessThanOrEqual(73);
    expect(w.madeGoodTwa).toBeGreaterThan(w.closeHauledTwa);
  });
});

describe("events", () => {
  it("reports the wind rising by a Beaufort force", () => {
    const w = frigateAtSea({ windKn: 19 });
    issueOrder(w, { kind: "steer", heading: 90 });
    scheduleWindChange(w.wind, { at: 60, over: 120, toSpeed: knots(26) });
    const events = sail(w, 400);
    const rising = events.find((e) => e.type === "WindRising");
    expect(rising?.significance).toBeGreaterThanOrEqual(2);
  });

  it("reports a shift of wind of a point or more", () => {
    const w = frigateAtSea({ windKn: 19 });
    issueOrder(w, { kind: "steer", heading: 90 });
    scheduleWindChange(w.wind, { at: 60, over: 60, toDir: 20 });
    const events = sail(w, 300);
    const shift = events.find((e) => e.type === "WindShift");
    expect(shift).toBeDefined();
    // Heading east with the wind from the north, a wind from north-north-east has come nearer her bow: it hauls forward.
    expect(shift!.data).toMatchObject({ forward: true });
  });

  it("a sudden shift that heads her when steering a course takes her aback, and is reported at once", () => {
    const w = frigateAtSea({ heading: 360 - 61.875, speedKn: 6, windKn: 13 });
    issueOrder(w, { kind: "steer", heading: 360 - 61.875 });
    sail(w, 300);
    scheduleWindChange(w.wind, { at: w.t, over: 20, toDir: 360 - 75 });
    const events = sail(w, 120);
    const aback = events.find((e) => e.type === "TakenAback");
    expect(aback?.significance).toBe(3);
  });

  it("reports a spar complaining once, not with every gust, and spars that complain together in one report", () => {
    const w = frigateAtSea({ preset: "plain sail", windKn: 24, heading: 61.875, windFrom: 0, seed: 3 });
    issueOrder(w, { kind: "full-and-by" });
    const reports = sail(w, 900).filter((e) => e.type === "Overpressed");
    const times = reports.map((e) => e.t);
    expect(new Set(times).size).toBe(times.length);
    const count: Record<string, number> = {};
    for (const e of reports) for (const id of e.data!.sections as string[]) count[id] = (count[id] ?? 0) + 1;
    expect(Object.keys(count).length).toBeGreaterThan(0);
    expect(Math.max(...Object.values(count))).toBeLessThanOrEqual(2);
  });

  it("does not report the momentary strain of a tack in a fresh breeze as complaining", () => {
    const w = frigateAtSea({ heading: 90, speedKn: 6 });
    issueOrder(w, { kind: "beat-to", bearing: 0, distanceNm: 2 });
    const events = sail(w, 3 * 3600, (t) => t.includes("OrderCompleted"));
    expect(events.some((e) => e.type === "ManoeuvreCompleted")).toBe(true);
    expect(events.filter((e) => e.type === "Overpressed")).toEqual([]);
  });

  it("an overpressed ship carries away a spar, sooner or later, and says so", () => {
    const w = frigateAtSea({ preset: "all plain sail", windKn: 30, heading: 61.875 + 0, windFrom: 0 });
    issueOrder(w, { kind: "full-and-by" });
    const events = sail(w, 1800, (t) => t.includes("SparCarriedAway"));
    expect(events.some((e) => e.type === "Overpressed")).toBe(true);
    const lost = events.find((e) => e.type === "SparCarriedAway");
    expect(lost?.significance).toBe(3);
    expect(Object.values(ours(w).ship.sectionsLost).some(Boolean)).toBe(true);
  });

  it("the same seed gives the same history", () => {
    const run = () => {
      const w = frigateAtSea({ seed: 9 });
      issueOrder(w, { kind: "steer", heading: 120 });
      const events = sail(w, 300);
      return JSON.stringify({ ship: ours(w).ship, events });
    };
    expect(run()).toBe(run());
  });
});

describe("which orders have a definite end (what 'next' can wait for)", () => {
  it("manoeuvres, sail plans, distances, marks and routes end at a definite point", () => {
    for (const spec of [
      { kind: "tack" }, { kind: "wear" }, { kind: "heave-to" },
      { kind: "make-sail", preset: "topsails" },
      { kind: "steer", heading: 351, distanceNm: 2 },
      { kind: "beat-to", bearing: 45, distanceNm: 5 },
      { kind: "sail-course" },
      { kind: "round", mark: "b1", name: "No. 1" },
      { kind: "make-for", target: "b1", name: "No. 1" },
      { kind: "bring-to", target: "b1", name: "No. 1" },
    ] as const) expect(endsDefinitely(spec), spec.kind).toBe(true);
  });

  it("a course with no distance, and full and by, hold on until told otherwise", () => {
    expect(endsDefinitely({ kind: "steer", heading: 351 })).toBe(false);
    expect(endsDefinitely({ kind: "full-and-by" })).toBe(false);
    expect(endsDefinitely({ kind: "full-and-by", tack: "starboard" })).toBe(false);
  });

  it("the world has an objective in hand while a definite order, or a sail order, is in force", () => {
    const w = frigateAtSea({ heading: 90 });
    expect(objectiveInHand(w)).toBeNull(); // no orders at all
    issueOrder(w, { kind: "steer", heading: 351 });
    expect(objectiveInHand(w)).toBeNull();
    const sails = issueOrder(w, { kind: "make-sail", preset: "topsails" });
    expect(objectiveInHand(w)).toBe(sails); // the sail plan will be set: something to wait for
    const tack = issueOrder(w, { kind: "tack" });
    expect(objectiveInHand(w)).toBe(tack); // the helm order comes first
  });

  it("a sequence is judged by the step in force: an open course first may never end", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrders(w, [{ kind: "steer", heading: 180 }, { kind: "tack" }]);
    expect(objectiveInHand(w)).toBeNull();
    issueOrders(w, [{ kind: "wear" }, { kind: "steer", heading: 180 }]);
    expect(objectiveInHand(w)?.spec.kind).toBe("wear");
  });
});

describe("her weatherliness is remembered for the class it was measured for", () => {
  it("a class altered under the same name is measured for itself", () => {
    const hers = estimateWeatherliness(APOLLO, "plain sail", 19);
    // Her yards stopped two points further from the centreline: she cannot lie so close.
    const blunt = { ...APOLLO, rig: { ...APOLLO.rig, squareLimit: APOLLO.rig.squareLimit + 22.5 } };
    expect(estimateWeatherliness(blunt, "plain sail", 19).madeGoodTwa).toBeGreaterThan(hers.madeGoodTwa + 2);
    expect(estimateWeatherliness(APOLLO, "plain sail", 19)).toBe(hers);
  });
});

describe("how close she lies, whatever was asked before", () => {
  /** Kept by the knot and measured at the wind's exact strength, the figure hung on which game the process had played first: pilots-demo lay at 73 degrees in one suite and 67.5 in the next (2026-12-28). */
  it("the same wind to the knot gives the same figure in either order, and one ship's is not another's to alter", () => {
    const winds = [5, 6, 7, 8, 9, 10, 11, 12, 14, 16].flatMap((kn) => [kn - 0.45, kn, kn + 0.45]);
    const all = (ks: number[]) => { const cls = { ...ALBATROSS }; return new Map(ks.map((k) => [k, estimateWeatherliness(cls, "plain sail", k)])); };
    const up = all(winds), down = all([...winds].reverse());
    for (const k of winds) expect(down.get(k), `${k}`).toEqual(up.get(k));
    expect(Object.isFrozen(up.get(9)) || estimateWeatherliness(ALBATROSS, "plain sail", 9) !== estimateWeatherliness(ALBATROSS, "plain sail", 9)).toBe(true);
  });
});
