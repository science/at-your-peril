/**
 * Studying a ship through the glass (src/orders/study.ts; the-captains-view.md, "Studying a ship through the
 * glass"; the user's UAT of the first command, 2026-12-17).
 */
import { describe, expect, it } from "vitest";
import { keepStudy, studyHer, STUDY_KEPT_S, sailWords } from "../../src/orders/study.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { angleDiff } from "../../src/core/angles.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { applyPreset } from "../../src/ship/ship.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { groundVelocity } from "../../src/sailing/apparent.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { frigateAtSea, sail } from "./support.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { createSession, execute } from "../../src/cli/session.ts";

/** Our frigate and a brig `miles` to the south of her, steering west at 5 knots under plain sail, known from the start. */
function withBrig(miles: number, seed = 1): World {
  const w = frigateAtSea({ seed });
  const me = ours(w).ship;
  addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: 270, speedKn: 5, x: me.x, y: me.y - miles * NAUTICAL_MILE, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
  for (const v of w.ships) delete v.known;
  sail(w, 30);
  return w;
}

const her = (w: World) => w.ships.find((v) => v.id === "brig")!;

describe("the study of a sail made out (T147, 13)", () => {
  /** A stranger brig whose ports were counted at a mile and a half, now two and a half miles off. */
  function counted(): World {
    const w = frigateAtSea({ seed: 1 });
    w.visibility = { clear: 20 * NAUTICAL_MILE };
    const me = ours(w).ship;
    addVessel(w, { id: "brig", cls: ALBATROSS, name: "Vigilante", preset: "plain sail", heading: 270, speedKn: 0, x: me.x, y: me.y - 40 * NAUTICAL_MILE, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    for (const v of w.ships) delete v.known;
    sail(w, 30);
    her(w).ship.y = ours(w).ship.y - 1.5 * NAUTICAL_MILE;
    sail(w, 400);
    expect(ours(w).known!.list["brig"]!.made?.force).toBeDefined();
    her(w).ship.y = ours(w).ship.y - 2.5 * NAUTICAL_MILE;
    return w;
  }

  it("says what was made out of her though her sails are too far to read", () => {
    const out = execute(createSession(counted()), "study the brig-sloop").join("\n");
    expect(out).toMatch(/^Through the glass, the brig-sloop: .*; a brig-sloop of 18 guns, by her ports counted; too far to make out her sails\.$/);
  });

  it("finds her by her rig once she is named by her kind, and by 'her' with one vessel in sight", () => {
    const s = createSession(counted());
    expect(execute(s, "study the brig").join("\n")).toMatch(/^Through the glass, the brig-sloop:/);
    expect(execute(s, "study her").join("\n")).toMatch(/^Through the glass, the brig-sloop:/);
  });
});

describe("what the captain makes of a strange sail through the glass (T133)", () => {
  it("adds his own supposition of her character, until her ports are counted; nothing of one known by name", () => {
    const w = withBrig(3);
    w.visibility = { clear: 20 * NAUTICAL_MILE };
    expect(studyHer(w, "brig").ok && (studyHer(w, "brig") as { study: { looks?: string } }).study.looks).toBeUndefined();
    const k = ours(w).known!.list.brig!;
    delete k.studied;
    k.named = false;
    k.made = { rig: w.t };
    her(w).ship.heading = 0; // end-on: her ports cannot be counted
    const r = studyHer(w, "brig");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.study.looks).toMatch(/^(a man-of-war, an? [\w-]+|a merchant brig), by her look/);
    // Within four miles, where she was built.
    expect(r.study.looks).toMatch(/(French|English)-built$/);
    expect(captainFrame(w).things.find((t) => t.id === "brig")!.study!.looks).toBe(r.study.looks);
  });
});

describe("studying a ship through the glass", () => {
  it("makes out her course and speed near the truth, and her sails by the plan's name", () => {
    const w = withBrig(1);
    const r = studyHer(w, "brig", { steady: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const g = groundVelocity(her(w).ship, streamAt(w, her(w).ship)), truth = { course: (Math.atan2(g.east, g.north) * 180) / Math.PI, kn: toKnots(Math.hypot(g.east, g.north)) };
    expect(Math.abs(angleDiff(r.study.course, truth.course))).toBeLessThan(10);
    expect(Math.abs(r.study.speedKn - truth.kn)).toBeLessThan(1.25);
    expect(r.study.sails).toBe("plain sail");
    expect(ours(w).known!.list.brig!.studied).toBe(r.study);
  });

  it("errs more the further off she is, and more with the glass unsteadied", () => {
    const spread = (miles: number, steady: boolean) => {
      let sum = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const w = withBrig(miles, seed), r = studyHer(w, "brig", { steady });
        if (!r.ok) throw new Error(r.why);
        sum += Math.abs(angleDiff(r.study.course, 270));
      }
      return sum / 12;
    };
    const near = spread(0.5, true), far = spread(2.5, true), loose = spread(0.5, false);
    expect(far).toBeGreaterThan(near * 2);
    expect(loose).toBeGreaterThan(near);
  });

  it("does not name her sails beyond two miles", () => {
    const r = studyHer(withBrig(3), "brig");
    expect(r.ok && r.study.sails).toBe(null);
  });

  it("draws from the world's dice only when a study is made, and once", () => {
    const a = withBrig(1), b = withBrig(1);
    studyHer(a, "brig");
    const state = a.rng.getState();
    studyHer(a, "brig", { harm: true });
    expect(a.rng.getState()).toEqual(state);
    expect(b.rng.getState()).not.toEqual(state);
  });

  it("cannot be made from below, or of a vessel not known", () => {
    const w = withBrig(1);
    expect(studyHer(w, "nobody")).toEqual({ ok: false, why: "unknown" });
    goTo(w, "below");
    sail(w, 30);
    expect(studyHer(w, "brig")).toEqual({ ok: false, why: "below" });
  });

  it("held longer, says there is no harm to be seen on a ship not in action", () => {
    const w = withBrig(1);
    const r = studyHer(w, "brig", { harm: true });
    expect(r.ok && r.study.harm).toBe(null);
  });

  it("held longer on a ship hard hit, tells her sails shot away and her masts gone", () => {
    const w = withBrig(1), b = her(w);
    b.ship.sails["main-topsail"]!.lost = true;
    rulingsOf(b).log.push({ t: w.t, by: "apollo", kind: "mast", away: true, mast: "fore", men: 0 } as never);
    const r = studyHer(w, "brig", { harm: true });
    expect(r.ok && r.study.harm).toMatchObject({ away: ["main-topsail"], masts: ["fore"] });
  });

  it("is dropped when she alters course by more than a point, or after ten minutes of game time", () => {
    const w = withBrig(1);
    studyHer(w, "brig");
    const k = ours(w).known!.list.brig!;
    her(w).ship.heading = 270 + 8;
    keepStudy(w, her(w), k);
    expect(k.studied).toBeDefined();
    her(w).ship.heading = 270 + 15;
    keepStudy(w, her(w), k);
    expect(k.studied).toBeUndefined();
    her(w).ship.heading = 270;
    studyHer(w, "brig");
    w.t += STUDY_KEPT_S + 1;
    keepStudy(w, her(w), k);
    expect(k.studied).toBeUndefined();
  });

  it("is dropped when she sets or takes in sail, and by the book as the world steps", () => {
    const w = withBrig(1);
    studyHer(w, "brig");
    applyPreset(her(w).ship, her(w).cls, "topsails");
    expect(sailWords(her(w))).toBe("topsails");
    sail(w, 5);
    expect(ours(w).known!.list.brig!.studied).toBeUndefined();
  });

  it("says why it dropped one: keepStudy gives the reason, and the book raises StudyDropped with it (T126)", async () => {
    const { stepWorld } = await import("../../src/orders/world.ts");
    const w = withBrig(1);
    studyHer(w, "brig");
    const k = ours(w).known!.list.brig!;
    her(w).ship.heading = 270 + 15;
    expect(keepStudy(w, her(w), k)).toBe("heading");
    expect(keepStudy(w, her(w), k)).toBeNull();
    her(w).ship.heading = 270;
    studyHer(w, "brig");
    applyPreset(her(w).ship, her(w).cls, "topsails");
    const events = [];
    for (let i = 0; i < 20; i++) events.push(...stepWorld(w));
    const dropped = events.filter((e) => e.type === "StudyDropped");
    expect(dropped).toHaveLength(1);
    expect(dropped[0]!.data).toMatchObject({ vessel: "brig", why: "sails" });
    expect(dropped[0]!.significance).toBe(0);
  });
});

describe("the study in the captain's frame and as a game control", () => {
  it("puts it on her in the frame: course to the point, speed to the half knot, sails, then her harm", () => {
    const w = withBrig(1);
    expect(captainFrame(w).things.find((t) => t.id === "brig")!.study).toBeUndefined();
    studyHer(w, "brig", { steady: true });
    const s = captainFrame(w).things.find((t) => t.id === "brig")!.study!;
    expect((s.course / 11.25) % 1).toBeCloseTo(0, 6);
    expect((s.speedKn * 2) % 1).toBe(0);
    expect(s.sails).toBe("plain sail");
    expect(s).not.toHaveProperty("harm");
    studyHer(w, "brig", { harm: true });
    expect(captainFrame(w).things.find((t) => t.id === "brig")!.study!.harm).toBe("no harm to be seen");
  });

  it("is the typed control study <id> [harm] [steady], kept in the command log, and answered in words", () => {
    const s = createSession(withBrig(1));
    const out = execute(s, "study brig steady").join("\n");
    expect(out).toMatch(/^Through the glass, the Vigilante: steering [NESWby ]+, [\d½]+ knots?; plain sail\.$/);
    expect(s.history.map((h) => h.line)).toEqual(["study brig steady"]);
    expect(execute(s, "study brig harm").join("\n")).toMatch(/no harm to be seen/);
    expect(execute(s, "study nobody")[0]).toMatch(/No vessel/);
    // As the captain would type it: her name as the ship knows it, with "the".
    expect(execute(s, "study the Vigilante harm").join("\n")).toMatch(/^Through the glass, the Vigilante: .*no harm to be seen\.$/);
  });
});
