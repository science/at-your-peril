/**
 * Bow and stern chasers: shifted, bearing ahead or astern, laid on the pitch (docs/design/chasers.md).
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { chasersFor, pitchRaised, shiftChasers, SHIFT_S_PER_CWT } from "../../src/orders/chasers.ts";
import { bears, fireAsTheyBear, setGunTarget, type Shot } from "../../src/orders/firing.ts";
import { gunPace, gunsOf, runOut } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { addVessel, envOf, ours, type World } from "../../src/orders/world.ts";
import { pitchAt } from "../../src/sailing/pitch.ts";
import { describeEvent } from "../../src/present/text.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { engaged, F5_WEATHERLINESS, frigateAtSea, hold, sail } from "./support.ts";

/** Our frigate lying heading east, at quarters and cleared, a target `ahead` m right ahead (east) of her. */
function chaseAhead(ahead = 900, seed = 1): World {
  const w = engaged({ south: 0, east: ahead, seed });
  return w;
}

/** Shift the bow chasers and wait until they are run out at their port. */
function shiftBow(w: World): void {
  const r = shiftChasers(w, "bow");
  expect(r).toMatchObject({ ok: true, port: "bow", guns: 2 });
  sail(w, (r as { seconds: number }).seconds + 120);
}

describe("shifting the chase guns", () => {
  it("the bow chasers are hauled to the bow ports in their time, then loaded and run out there, and the first lieutenant says so", () => {
    const w = chaseAhead();
    const v = ours(w), st = gunsOf(v);
    const guns = chasersFor(v, "bow");
    const r = shiftChasers(w, "bow");
    const want = GUN_KINDS["long-9"]!.weightCwt * SHIFT_S_PER_CWT * gunPace(v, st, guns[0]!)!;
    expect(r).toEqual({ ok: true, port: "bow", guns: 2, seconds: want });
    sail(w, want - 5);
    expect(guns.every((g) => st.state[g.id]!.chase === undefined && st.state[g.id]!.shifting)).toBe(true);
    const events = sail(w, 120);
    expect(guns.every((g) => st.state[g.id]!.chase === "bow" && st.state[g.id]!.stage === "run-out" && st.state[g.id]!.loaded)).toBe(true);
    const told = events.filter((e) => e.type === "ChasersRunOut");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toMatch(/bow chasers are run out/i);
  });
  it("shifted back, they stand at their broadside ports again", () => {
    const w = chaseAhead();
    shiftBow(w);
    const r = shiftChasers(w, null);
    expect(r).toMatchObject({ ok: true, port: null, guns: 2 });
    sail(w, (r as { seconds: number }).seconds + 5);
    const st = gunsOf(ours(w));
    expect(chasersFor(ours(w), "bow").every((g) => !st.state[g.id]!.chase && !st.state[g.id]!.shifting)).toBe(true);
  });
  it("is refused in an exercise, not at quarters, by a ship with none for that port, and when they are there already", () => {
    expect(shiftChasers(createTrial("sham-fight", 1, { par: false }), "bow")).toEqual({ ok: false, why: "forbidden" });
    expect(shiftChasers(frigateAtSea(), "bow")).toEqual({ ok: false, why: "not at quarters" });
    const w = chaseAhead();
    const brig = addVessel(w, { id: "brig", cls: { ...APOLLO, id: "no-stern", chasers: APOLLO.chasers!.filter((c) => c.port === "bow") }, name: "Brig", preset: "bare poles", heading: 0, speedKn: 0, x: 0, y: 5000, weatherliness: F5_WEATHERLINESS });
    expect(shiftChasers(w, "stern", brig)).toEqual({ ok: false, why: "none" });
    shiftBow(w);
    expect(shiftChasers(w, "bow")).toEqual({ ok: false, why: "already" });
  });
});

describe("where a chase gun stands and what it bears on", () => {
  it("a bow chaser bears on a ship right ahead and not on the beam; a broadside gun the reverse", () => {
    const w = chaseAhead();
    const v = ours(w);
    const fellow = v.cls.armament!.find((g) => g.id === "upper-starboard-5")!;
    const chaser = chasersFor(v, "bow").find((g) => g.side === "starboard")!;
    const ahead = { x: v.ship.x + 900, y: v.ship.y }, beam = { x: v.ship.x, y: v.ship.y - 900 };
    shiftBow(w);
    expect(bears(v, chaser, ahead)).toBe(true);
    expect(bears(v, chaser, beam)).toBe(false);
    expect(bears(v, fellow, ahead)).toBe(false);
    expect(bears(v, fellow, beam)).toBe(true);
  });
});

describe("laid on the pitch and fired", () => {
  it("firing as they bear at a ship right ahead, only the bow chasers fire, and their shot flies ahead from the bow", () => {
    const w = chaseAhead();
    runOut(w, "starboard");
    shiftBow(w);
    expect(fireAsTheyBear(w).ok).toBe(true);
    const events = sail(w, 60);
    const shots = events.filter((e) => e.type === "ShotsFired").flatMap((e) => (e.data as { shots: Shot[] }).shots);
    expect(shots.length).toBeGreaterThan(0);
    const bow = new Set(chasersFor(ours(w), "bow").map((g) => g.id));
    expect(shots.every((s) => bow.has(s.gun))).toBe(true);
    for (const s of shots) {
      expect(Math.abs(norm180(s.azimuth - 90))).toBeLessThan(5);
      expect(s.x - ours(w).ship.x).toBeGreaterThan(15);
    }
  });
  it("in a seaway they fire as the bow passes level", () => {
    const w = chaseAhead(900, 3);
    hold(w, 10, { sea: 3 });
    const v = ours(w);
    expect(pitchAt(w.t, v.cls, v.ship, envOf(w), v.id).amplitude).toBeGreaterThan(0.5);
    shiftChasers(w, "bow");
    hold(w, 400, { sea: 3 });
    setGunTarget(w, "target");
    expect(fireAsTheyBear(w).ok).toBe(true);
    const events = hold(w, 120, { sea: 3 });
    const shots = events.filter((e) => e.type === "ShotsFired").flatMap((e) => (e.data as { shots: Shot[] }).shots);
    expect(shots.length).toBeGreaterThan(0);
    for (const s of shots) expect(Math.abs(pitchRaised("bow", pitchAt(s.window, v.cls, v.ship, envOf(w), v.id).angle))).toBeLessThan(0.3);
  });
});

describe("the god view", () => {
  it("shows each chase gun at its port, and shifting while it is hauled there", () => {
    const w = chaseAhead();
    shiftChasers(w, "bow");
    sail(w, 1);
    const moving = snapshot(w).ships[0]!.guns!.filter((g) => g.shifting);
    expect(moving.map((g) => g.id).sort()).toEqual(["forecastle-larboard-1", "forecastle-starboard-1"]);
    sail(w, 400);
    const at = snapshot(w).ships[0]!.guns!.filter((g) => g.chase === "bow");
    expect(at).toHaveLength(2);
    expect(at.every((g) => g.stage === "run-out" && !g.shifting)).toBe(true);
  });
});

describe("the other ship's quarter bill is untouched", () => {
  it("beating to quarters in a ship with no chasers listed shifts nothing", () => {
    const w = frigateAtSea();
    beatToQuarters(w);
    expect(Object.values(gunsOf(ours(w)).state).some((s) => s.chase || s.shifting)).toBe(false);
  });
});

describe("the order on deck", () => {
  it("the first lieutenant answers it: shifting, how long, and the refusals", () => {
    const w = chaseAhead();
    expect(carryOutDeck(w, { kind: "chasers", port: "bow" }).join(" ")).toMatch(/First lieutenant: Shift the bow chasers, aye aye, sir: the long 9-pounders to the bow ports, about (three|four) minutes/);
    expect(carryOutDeck(w, { kind: "chasers", port: "bow" }).join(" ")).toMatch(/there already/);
    expect(carryOutDeck(createTrial("sham-fight", 1, { par: false }), { kind: "chasers", port: "stern" }).join(" ")).toMatch(/fight with our broadsides/);
    expect(carryOutDeck(frigateAtSea(), { kind: "chasers", port: "back" }).join(" ")).toMatch(/No guns are shifted/);
  });
});
