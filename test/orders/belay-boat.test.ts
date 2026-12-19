/**
 * T113 (the user's UAT, 2026-12-19): a boat being hoisted out can be belayed. What becomes of her goes by the stage
 * the hands have reached (crew/boats.ts): in the clearing away she is left cleared away; hooked on or swayed up, back
 * into her chocks, cleared away; swayed out or lowering, swayed in again by the hoist-in's stages from where she is;
 * in the water, the manning stops and the first lieutenant asks whether to hoist her in. A boat waiting her turn is
 * struck off. A boat being cleared away is griped down again.
 */
import { describe, expect, it } from "vitest";
import { belayables, belayThing } from "../../src/orders/belay.ts";
import { boatVessel, clearAway, hoistOut, hoistOutNext } from "../../src/orders/boats.ts";
import { boatWorkInHand } from "../../src/crew/boats.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

const hove = () => frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 });
const sloop = () => createWorld({ cls: ALBATROSS, name: "Albatross", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 0, kn: 8.5 }, seed: 1, weatherliness: F5_WEATHERLINESS });
const stage = (w: World) => boatWorkInHand(ours(w).boats)?.stage ?? null;
const cutter = (w: World, id = "first-cutter") => ours(w).boats.boats[id]!;
/** Step until the boat work in hand is at this stage, some seconds into it. */
function toStage(w: World, name: string, into = 5): void {
  sail(w, 900, () => stage(w) === name);
  expect(stage(w)).toBe(name);
  sail(w, into);
}

describe("a boat being hoisted out is a thing in hand (T113)", () => {
  it("named for her, given when it was ordered", () => {
    const w = hove();
    sail(w, 10);
    expect(hoistOut(w).ok).toBe(true);
    expect(belayables(w)).toEqual([{ key: "boat", label: "hoisting out the cutter", at: 10 }]);
  });

  it("a boat being cleared away is too, and so is one waiting her turn", () => {
    const w = hove();
    clearAway(w);
    expect(belayables(w).map((b) => b.label)).toEqual(["clearing away the cutter"]);
    const v = hove();
    hoistOut(v);
    expect(hoistOutNext(v, "jolly-boat").ok).toBe(true);
    expect(belayables(v).map((b) => b.label)).toEqual(["hoisting out the cutter and the jolly boat"]);
  });

  it("not once she is manned and lying alongside", () => {
    const w = hove();
    hoistOut(w);
    sail(w, 900, () => cutter(w).stage === "afloat");
    expect(belayables(w)).toEqual([]);
  });
});

describe("belaying her, by the stage in hand (T113)", () => {
  it("clearing away, the first stage of hoisting her out: she is left cleared away, ready to hoist out", () => {
    const w = hove();
    hoistOut(w);
    toStage(w, "clear away", 60);
    expect(belayThing(w, "boat").after).toBe("She'll be left cleared away, ready to hoist out.");
    expect(belayables(w)).toEqual([{ key: "boat", label: "clearing away the cutter", at: 0 }]);
    sail(w, 300);
    expect(cutter(w).stage).toBe("cleared away");
    expect(ours(w).boats.work).toBeNull();
  });

  it("hooking on: unhooked, in her chocks, cleared away at once", () => {
    const w = hove();
    hoistOut(w);
    toStage(w, "hook on");
    expect(belayThing(w, "boat").after).toBe("She stays in her chocks, cleared away.");
    expect(cutter(w).stage).toBe("cleared away");
    expect(ours(w).boats.work).toBeNull();
  });

  it("swaying up: lowered back into her chocks, and left cleared away", () => {
    const w = hove();
    hoistOut(w);
    toStage(w, "sway up");
    expect(belayThing(w, "boat").after).toBe("We'll lower her back into her chocks, cleared away.");
    expect(stage(w)).toBe("lower into the chocks");
    sail(w, 300);
    expect(cutter(w).stage).toBe("cleared away");
    expect(boatVessel(w, "first-cutter")).toBeNull();
  });

  it("swaying out: swayed in again from where she is, and stowed", () => {
    const w = hove();
    hoistOut(w);
    toStage(w, "sway out", 20);
    expect(belayThing(w, "boat").after).toBe("We'll sway her in again and stow her.");
    expect(stage(w)).toBe("sway in");
    // Twenty seconds out, twenty seconds back in, then lowered into the chocks.
    expect(boatWorkInHand(ours(w).boats)!.left).toBeLessThan(20 + 90 + 1);
    sail(w, 300);
    expect(cutter(w).stage).toBe("stowed");
  });

  it("lowering: swayed up again before she touches the water, in, and stowed", () => {
    const w = hove();
    hoistOut(w);
    toStage(w, "lower", 10);
    expect(belayThing(w, "boat").after).toBe("We'll sway her in again and stow her.");
    expect(stage(w)).toBe("sway up");
    const events = sail(w, 400).map((e) => e.type);
    expect(events).not.toContain("BoatInWater");
    expect(cutter(w).stage).toBe("stowed");
    expect(boatVessel(w, "first-cutter")).toBeNull();
  });

  it("in the water and being manned: the manning stops, she lies alongside, and he asks whether to hoist her in", () => {
    const w = hove();
    hoistOut(w);
    toStage(w, "man the boat");
    expect(belayThing(w, "boat")).toEqual({ after: "She's in the water, sir: shall I hoist her in?", offerHoistIn: "first-cutter" });
    expect(cutter(w).stage).toBe("afloat");
    expect(ours(w).boats.work).toBeNull();
    expect(boatVessel(w, "first-cutter")).not.toBeNull();
    const events = sail(w, 300).map((e) => e.type);
    expect(events).not.toContain("BoatHoistedOut");
  });

  it("a boat waiting her turn is struck off, with the one in hand", () => {
    const w = hove();
    hoistOut(w);
    hoistOutNext(w, "jolly-boat");
    toStage(w, "hook on");
    belayThing(w, "boat");
    expect(ours(w).boats.next ?? null).toBeNull();
    sail(w, 600);
    expect(cutter(w, "jolly-boat").stage).toBe("stowed");
  });

  it("a boat being cleared away is griped down again", () => {
    const w = hove();
    clearAway(w);
    sail(w, 60);
    expect(belayThing(w, "boat").after).toBe("She'll be griped down again.");
    expect(cutter(w).stage).toBe("stowed");
    expect(ours(w).boats.work).toBeNull();
  });

  it("at the davits (the Albatross): lowering, she is hoisted up to the davits again; still being cleared away, she is left cleared away", () => {
    const w = sloop();
    hoistOut(w);
    toStage(w, "lower", 50);
    expect(belayThing(w, "boat").after).toBe("We'll hoist her up to the davits again.");
    expect(stage(w)).toBe("hoist up");
    sail(w, 300);
    expect(cutter(w).stage).toBe("stowed");
    const v = sloop();
    hoistOut(v);
    toStage(v, "lower", 10);
    expect(belayThing(v, "boat").after).toBe("She'll be left cleared away, ready to hoist out.");
    sail(v, 60);
    expect(cutter(v).stage).toBe("cleared away");
  });
});
