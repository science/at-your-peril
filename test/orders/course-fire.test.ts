/**
 * T125, a course afire (fire.ts; docs/references/fighting-sail.md): the guns' flash and burning wads may set alight a
 * course set in the ship firing, or in a ship within musket shot of her. The sail is lost, and men taken from the sails
 * fight the fire aloft; past them it comes down on deck. And the French haul up their courses for the fight.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { COURSE_FIRE_PER_GUN, coursesNearGuns, courseAfire, FIRE_SPREADING, stepFires } from "../../src/orders/fire.ts";
import { fightingCourses } from "../../src/orders/fighting-sail.ts";
import { partyOf } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { LUGGER } from "../../src/ship/classes/lugger.ts";
import { shamFight } from "./support.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { eventSpeaker } from "../../src/present/speaker.ts";

/** Many guns: the chance near one. */
const BROADSIDES = Math.ceil(Math.log(1e-9) / Math.log(1 - COURSE_FIRE_PER_GUN));
const courses = (v: Vessel) => ["fore-course", "main-course"].map((id) => v.ship.sails[id]!);
function setThem(v: Vessel, stage: "set" | "gear") { for (const s of courses(v)) s.stage = stage; }
function apart(w: World, v: Vessel, m: number) { Object.assign(v.ship, { x: ours(w).ship.x + m, y: ours(w).ship.y }); }

describe("a course afire from the guns (T125)", () => {
  it("her own guns can set her courses alight: the sail lost, a fire aloft, men from the sails", () => {
    const { w, circe } = shamFight();
    apart(w, circe, 20 * CABLE);
    setThem(ours(w), "set");
    beatToQuarters(w);
    const told = coursesNearGuns(w, new Map([[ours(w).id, BROADSIDES]]));
    expect(told.map((e) => e.type)).toEqual(["CourseAfire", "CourseAfire"]);
    expect(courses(ours(w)).every((s) => s.split)).toBe(true);
    expect(ours(w).fires?.map((f) => [f.aloft, f.found])).toEqual([["fore-course", true], ["main-course", true]]);
    expect(partyOf(ours(w), "fire:fore-course")).toBeDefined();
  });

  it("courses hauled up do not catch; nor a ship beyond musket shot of the guns", () => {
    const { w, circe } = shamFight();
    setThem(ours(w), "gear");
    apart(w, circe, 2 * CABLE);
    setThem(circe, "set");
    expect(coursesNearGuns(w, new Map([[ours(w).id, BROADSIDES]])).filter((e) => e.data?.ship === ours(w).id)).toEqual([]);
    expect(coursesNearGuns(w, new Map([[ours(w).id, BROADSIDES]]))).toEqual([]); // the Circe two cables off
    apart(w, circe, 0.5 * CABLE);
    expect(coursesNearGuns(w, new Map([[ours(w).id, BROADSIDES]])).map((e) => e.data?.ship)).toEqual([circe.id, circe.id]);
  });

  it("fought aloft it goes out and the men go back to the sails; past them it comes down on deck", () => {
    const { w } = shamFight();
    beatToQuarters(w);
    courseAfire(w, ours(w), "fore-course", 1);
    let out = false;
    for (let i = 0; i < 1200 && !out; i++) { w.t += 0.5; out = stepFires(w, 0.5).some((e) => e.type === "FireOut"); }
    expect(out).toBe(true);
    expect(partyOf(ours(w), "fire:fore-course")?.from ?? {}).toEqual({});
    const { w: x } = shamFight();
    beatToQuarters(x);
    courseAfire(x, ours(x), "main-course", 3);
    let down: string | undefined;
    for (let i = 0; i < 2400 && !down; i++) { x.t += 0.5; down = stepFires(x, 0.5).find((e) => e.type === "FireSpreading")?.data?.aloft as string | undefined; }
    expect(down).toBe("main-course");
    expect(ours(x).fires?.[0]?.aloft).toBeUndefined();
    expect(ours(x).fires?.[0]?.size).toBeGreaterThanOrEqual(FIRE_SPREADING);
  });
});

describe("the courses each class hauls up (T125)", () => {
  it("a ship her two, a brig her fore course, a lugger none", () => {
    expect(fightingCourses(APOLLO)).toEqual(["fore-course", "main-course"]);
    expect(fightingCourses(ALBATROSS)).toEqual(["fore-course"]);
    expect(fightingCourses(GUN_BRIG)).toEqual(["fore-course"]);
    expect(fightingCourses(LUGGER)).toEqual([]);
  });
});

describe("the French haul up their courses for the fight (T125)", () => {
  it("within a mile, above light airs; not beyond it, nor crowding sail", async () => {
    const { sailOrders } = await import("../../src/orders/routines.ts");
    const { lookOf } = await import("../../src/orders/captain.ts");
    const { w, circe, captain } = shamFight();
    const l = lookOf(w, circe, captain)!;
    const close = { ...l, f: { ...l.f, range: 5 * CABLE, wind: { ...l.f.wind, kn: 12 } } };
    expect(sailOrders(close, null, "plain sail")).toEqual([{ kind: "make-sail", preset: "plain sail" }, { kind: "handle-sail", work: "clew-up", sails: ["fore-course", "main-course"], name: "the courses" }]);
    expect(sailOrders({ ...close, f: { ...close.f, range: 12 * CABLE } }, null, "plain sail")).toEqual([{ kind: "make-sail", preset: "plain sail" }]);
    expect(sailOrders({ ...close, f: { ...close.f, wind: { ...close.f.wind, kn: 2 } } }, null, "plain sail")).toEqual([{ kind: "make-sail", preset: "plain sail" }]);
    expect(sailOrders(close, null, "plain sail", true)).toEqual([{ kind: "make-sail", preset: "plain sail" }]);
    const plan = { sail: undefined } as { sail?: string };
    expect(sailOrders(close, plan as never, "plain sail")).toHaveLength(2);
    expect(sailOrders(close, plan as never, "plain sail")).toEqual([]); // once for the plan
  });
});

describe("her course afire, as our people see it (T125, Q7)", () => {
  const herFire = (w: World, steps: number) => { const out = []; for (let i = 0; i < steps; i++) out.push(...stepWorld(w).filter((e) => e.type === "HerFire")); return out; };

  it("the officer of the watch tells it once, by her name and the sail; then its going out", () => {
    const { w, circe } = shamFight();
    apart(w, circe, 3 * CABLE);
    courseAfire(w, circe, "fore-course", 1);
    const told = herFire(w, 1200);
    expect(told.map((e) => e.data?.how)).toEqual(["afire", "out"]);
    expect(describeEvent(told[0]!, w)).toBe("Officer of the watch: The Circe's fore course is afire, sir!");
    expect(eventSpeaker(told[0]!, w)).toBe("officer-of-the-watch");
    expect(describeEvent(told[1]!, w)).toBe("Officer of the watch: The fire in the Circe's fore course is out, sir.");
  });

  it("come down on her deck, said so", () => {
    const { w, circe } = shamFight();
    apart(w, circe, 3 * CABLE);
    courseAfire(w, circe, "main-course", 3);
    const told = herFire(w, 2400);
    expect(told.map((e) => e.data?.how).slice(0, 2)).toEqual(["afire", "deck"]);
    expect(describeEvent(told[1]!, w)).toBe("Officer of the watch: The fire in the Circe's main course has come down on her deck, sir.");
  });

  it("not told while our people cannot make out her sails; told when they can, if it still burns", () => {
    const { w, circe } = shamFight();
    apart(w, circe, 60 * CABLE);
    courseAfire(w, circe, "fore-course", 3);
    expect(herFire(w, 20)).toEqual([]);
    apart(w, circe, 3 * CABLE);
    expect(herFire(w, 20).map((e) => e.data?.how)).toEqual(["afire"]);
  });
});
