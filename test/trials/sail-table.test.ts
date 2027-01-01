import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { BEAUFORT } from "../../src/weather/beaufort.ts";
import { besideCells, calmPlan, classFingerprint, measurePlan, quickPlan, tabledLadder, tabledPlan, trialFor, wantsLadder, LIGHT_SECONDS, TABLE_TWAS, TRIAL_SECONDS } from "../../src/trials/sail-table.ts";
import { SAIL_TABLES } from "../../src/trials/sail-tables/index.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { TRIM_GROUPS, type ShipClass } from "../../src/ship/types.ts";
import { norm180, POINT } from "../../src/core/angles.ts";
import { Rng } from "../../src/core/rng.ts";
import { knots } from "../../src/core/units.ts";
import { createHelm, setHelmOrder, steer } from "../../src/crew/helmsman.ts";
import { stepShip } from "../../src/sailing/step.ts";
import { createShip } from "../../src/ship/ship.ts";
import { probableWaveHeight } from "../../src/weather/beaufort.ts";
import { decodeLadder, encodeLadder, measureLadder, MOST_HELM, STEP_MIN_KN } from "../../src/trials/spill.ts";

// If these fail after a change to the ship class or the sailing model: npx tsx src/trials/sail-table.ts
describe("the master's sail table", () => {
  const table = SAIL_TABLES[APOLLO.id]!;

  it("is current for the Apollo class as she is now", () => {
    expect(table).toBeDefined();
    expect(table.fingerprint).toBe(classFingerprint(APOLLO));
    expect(table.presets).toEqual(Object.keys(APOLLO.presets));
  });

  // A few cells across the table, compared with live trials: a change to the sailing model shows here.
  const samples: [string, number, number][] = [
    ["all sail", 4, 180],
    ["all plain sail", 5, 90],
    ["reefed topsails", 7, 61.875],
    ["courses and close-reefed topsails", 9, 135],
    // Light airs (T136, part 1): settled by two hours from half a knot, not five minutes from six.
    ["topsails", 1, 90],
    ["all sail", 1, 50.625],
    ["bare poles", 1, 90],
    ["all plain sail", 2, 61.875],
  ];
  for (const [preset, force, twa] of samples) {
    it(`agrees with a live trial: ${preset}, force ${force}, ${twa}° off the wind`, () => {
      const [speed, stress] = tabledPlan(APOLLO, preset, force, twa)!;
      const [liveSpeed, liveStress] = measurePlan(APOLLO, preset, twa, BEAUFORT[force]!.maxKn);
      // A table's light airs are made by the quick trial (`quickPlan`, T173 part 3; every table since ENGINE_VERSION 2),
      // which agrees with the two-hour trial within a tenth of a knot (bare poles in force 1 with the wind abeam:
      // 0.045 kn by two hours, 0.037 by the quick trial, 0.007 by eight hours). From force 3 the two are one trial.
      const [quickSpeed, quickStress] = quickPlan(APOLLO, preset, twa, BEAUFORT[force]!.maxKn);
      expect(Math.abs(speed - quickSpeed)).toBeLessThan(0.005);
      expect(Math.abs(stress - quickStress)).toBeLessThan(0.005);
      expect(Math.abs(stress - liveStress)).toBeLessThan(0.01);
      expect(Math.abs(speed - liveSpeed)).toBeLessThan(0.1);
    });
  }

  // The game sailed these itself, twelve plans of two hours for every half point her head swung, and stood still while it did.
  it("holds every plan in a flat calm, for every class on every point of sail (npx tsx src/trials/sail-table.ts --calm)", () => {
    for (const cls of SHIP_CLASSES) for (const twa of TABLE_TWAS) for (const preset of Object.keys(cls.presets)) {
      expect(calmPlan(cls, preset, twa), `${cls.name}, ${preset}, ${twa}°`).toHaveLength(2);
    }
    expect(calmPlan({ ...APOLLO, presets: { ...APOLLO.presets, "new plan": [] } }, "all sail", 180)).toBeNull();
  });

  it("in a flat calm it is the trial's own answer, to the last figure, so the master judges as he did", () => {
    for (const [cls, preset, twa] of [[ALBATROSS, "topsails", 67.5], [ALBATROSS, "all sail", 180], [CUTTER, "both lugs", 90], [APOLLO, "bare poles", 135]] as const) {
      expect(calmPlan(cls, preset, twa), `${cls.name}, ${preset}`).toEqual(measurePlan(cls, preset, twa, BEAUFORT[0]!.maxKn));
    }
  });

  it("measures light airs by a long trial from little way, as a ship slows so slowly there (T136, part 1)", () => {
    expect(trialFor(BEAUFORT[1]!.maxKn)).toEqual({ seconds: LIGHT_SECONDS, initialKn: 0.5 });
    expect(trialFor(BEAUFORT[2]!.maxKn)).toEqual({ seconds: LIGHT_SECONDS, initialKn: 0.5 });
    expect(trialFor(BEAUFORT[3]!.maxKn)).toEqual({ seconds: TRIAL_SECONDS });
    expect(LIGHT_SECONDS).toBe(7200);
    // Force 1 on the beam: an hour or more at about a knot and a half under topsails, not the 2.7 kn of five minutes.
    expect(tabledPlan(APOLLO, "topsails", 1, 90)![0]).toBeLessThan(1.6);
  });

  it("is not made stale by the sail ladder, which plays no part in her sailing", () => {
    expect(classFingerprint({ ...APOLLO, sailLadder: ["bare poles"] })).toBe(classFingerprint(APOLLO));
  });

  it("is not made stale by the boats she carries, which play no part in her sailing", () => {
    expect(classFingerprint({ ...APOLLO, boats: [] })).toBe(classFingerprint(APOLLO));
    const { boats: _, ...without } = APOLLO;
    expect(classFingerprint(without)).toBe(classFingerprint(APOLLO));
  });

  it("is not made stale by her guns, which play no part in her sailing (gunnery.md, D2)", () => {
    expect(classFingerprint({ ...APOLLO, armament: [] })).toBe(classFingerprint(APOLLO));
    const { armament: _, ...without } = APOLLO;
    expect(classFingerprint(without)).toBe(classFingerprint(APOLLO));
  });

  it("is not made stale by her sweeps, which work only in a calm and are no part of her sailing (sweeps.md)", () => {
    const { sweeps: _, ...without } = ALBATROSS;
    expect(classFingerprint(without)).toBe(classFingerprint(ALBATROSS));
  });

  it("is ignored for a class that has changed since it was made", () => {
    const changed = { ...APOLLO, presets: { ...APOLLO.presets, "new plan": [] } };
    expect(tabledPlan(changed, "all sail", 4, 180)).toBeNull();
  });
});

// Every class that sails has her tables before she is put into service (docs/design/the-con.md, K2; the user, 2026-12-07).
// If these fail for a new class, or after a change to a class or the sailing model: npx tsx src/trials/sail-table.ts
describe("every class has her tables before she is put into service", () => {
  it("the list of classes holds every class that sails: the two frigates, the cutter, the brig-sloop, the lugger, the chasse-marée, the gun-brig and the French brig-corvette", () => {
    expect(SHIP_CLASSES.map((c) => c.id)).toEqual([APOLLO.id, CUTTER.id, "thames", "albatross", "lugger", "chasse-maree", "gun-brig", "brig-corvette"]);
  });

  for (const cls of SHIP_CLASSES) {
    it(`${cls.name}: a current table of plans, with a ladder of spilled sails for every plan she can carry, in every force, on every point of sail`, () => {
      const t = SAIL_TABLES[cls.id]!;
      expect(t, "npx tsx src/trials/sail-table.ts").toBeDefined();
      expect(t.fingerprint).toBe(classFingerprint(cls));
      expect(t.presets).toEqual(Object.keys(cls.presets));
      expect(t.forces).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      expect(t.twas.length).toBe(25);
      let ladders = 0, moderate = 0, agree = 0;
      t.forces.forEach((force, f) => t.twas.forEach((twa, a) => t.presets.forEach((preset, p) => {
        const where = `${preset}, force ${force}, ${twa}°`;
        const text = t.ladders[f]?.[a]?.[p];
        if (!wantsLadder(cls, preset, t.cells[f]![a]![p]![1])) return expect(text, where).toBe("");
        ladders++;
        const ladder = decodeLadder(text!);
        // Every sail drawing first.
        expect(ladder.length, where).toBeGreaterThan(0);
        expect(ladder[0]!.trim, where).toEqual({});
        // Making way, except at the table's closest point, 45 degrees off the wind: closer than a square-rigger lies, the
        // trial steering her there may pinch her into irons, the rudder's drag taking off what way she has
        // (rudder-and-pitch.md; the Albatross under plain sail in force 5).
        // Nor closer than her class is sailed full and by: the master reads no cell there (`estimateWeatherliness`), and a
        // brig under close-reefed topsails, balanced by her balance-reefed boom mainsail, comes up into the wind (T136).
        if (twa > t.twas[0]! && twa >= (cls.fullAndBy ?? 0)) expect(ladder[0]!.speedKn, where).toBeGreaterThan(0);
        // In moderate winds, off the wind enough to sail, it is the speed the table of plans gives. (The one trial pins
        // her head for five minutes from six knots, the other steers her until she has settled: in light airs the
        // table of plans reads high, and the ladder's figure is the one the master goes by, orders/judgement.ts.)
        if (force >= 4 && force <= 6 && twa >= 67.5) {
          moderate++;
          if (Math.abs(ladder[0]!.speedKn - t.cells[f]![a]![p]![0]) < 0.5) agree++;
        }
        // Then slower by steps, with never more than ten degrees of helm carried and never under a knot.
        for (let i = 1; i < ladder.length; i++) {
          expect(ladder[i]!.speedKn, where).toBeLessThanOrEqual(ladder[i - 1]!.speedKn - STEP_MIN_KN + 0.006);
          expect(Math.abs(ladder[i]!.helm), where).toBeLessThanOrEqual(MOST_HELM);
          expect(ladder[i]!.speedKn, where).toBeGreaterThanOrEqual(1);
        }
      })));
      expect(ladders).toBeGreaterThan(100);
      expect(agree / moderate).toBeGreaterThan(0.9);
    });
  }

  // A few ladders compared with live trials, step for step: a change to the sailing model or the helmsman shows here.
  const ladderSamples: [ShipClass, string, number, number][] = [
    [APOLLO, "close-reefed topsails", 8, 135],
    [APOLLO, "topsails", 4, 123.75],
    [CUTTER, "both lugs", 4, 90],
    [CUTTER, "reefed lugs", 5, 135],
  ];
  for (const [cls, preset, force, twa] of ladderSamples) {
    it(`a ladder agrees with live trials: ${cls.name}, ${preset}, force ${force}, ${twa}° off the wind`, () => {
      const tabled = tabledLadder(cls, preset, force, twa)!;
      expect(tabled).not.toBeNull();
      const full = tabledPlan(cls, preset, force, twa)![0];
      const t = SAIL_TABLES[cls.id]!, f = t.forces.indexOf(force), a = t.twas.indexOf(twa), p = t.presets.indexOf(preset);
      expect(encodeLadder(tabled)).toBe(encodeLadder(measureLadder(cls, preset, BEAUFORT[force]!.maxKn, { twa, fullKn: full }, besideCells(cls, t, f, a, p))));
    });
  }

  // What the ladders are for: on every step she still answers her helm (the-con.md, K2). In the user's hoy session of
  // 2026-12-07 the master's fixed ladder left her carrying thirty degrees of helm, and she would not turn. Half a point
  // is as far as a ladder is asked to serve: for a larger alteration the master reads the ladder of the new course.
  for (const [preset, force, twa] of [["topsails", 4, 123.75], ["plain sail", 4, 90], ["topsails", 4, 67.5]] as const) {
    it(`on every step of a ladder she alters course half a point either way inside two minutes: the frigate, ${preset}, force ${force}, ${twa}° off the wind`, () => {
      const ladder = tabledLadder(APOLLO, preset, force, twa)!;
      expect(ladder.length).toBeGreaterThan(2); // close-hauled there is little she can spill and still be steered: three steps
      const windKn = BEAUFORT[force]!.maxKn;
      const env = { wind: { dir: twa, speed: knots(windKn) }, waveHeight: probableWaveHeight(windKn), current: { east: 0, north: 0 } };
      for (const step of ladder) for (const turn of [-POINT / 2, POINT / 2]) {
        const ship = createShip(APOLLO, { name: "trial", preset, heading: 0, speed: knots(step.speedKn) });
        for (const g of TRIM_GROUPS) ship.trim[g].mode = step.trim[g] ?? "auto";
        const helm = createHelm({ kind: "course", heading: 0 }), rng = new Rng(1);
        /** Sail on, and give her mean heading off `course` over the time (deg). */
        const sail = (seconds: number, course = 0) => {
          let sum = 0;
          for (let t = 0; t < seconds; t += 0.5) { steer(helm, ship, env, 0.5, rng); stepShip(ship, APOLLO, env, 0.5, rng); sum += norm180(ship.heading - course); }
          return sum / (seconds / 0.5);
        };
        sail(120);
        setHelmOrder(helm, { kind: "course", heading: turn });
        sail(90);
        // On the new course, to within the degree or two the helmsman wanders in this sea.
        expect(Math.abs(sail(30, turn)), `${JSON.stringify(step.trim)}, ${turn}°`).toBeLessThan(2.5);
      }
    });
  }

  it("a ladder is not read for a class that has changed since her table was made, nor for a plan she cannot carry there", () => {
    const changed = { ...APOLLO, presets: { ...APOLLO.presets, "new plan": [] } };
    expect(tabledLadder(changed, "topsails", 4, 123.75)).toBeNull();
    expect(tabledLadder(APOLLO, "all sail", 9, 90)).toBeNull();
    expect(tabledLadder(APOLLO, "bare poles", 4, 90)).toBeNull();
  });
});
