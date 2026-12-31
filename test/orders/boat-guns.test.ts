/**
 * The boats' guns (docs/design/boat-guns.md, T292; the research, docs/references/boat-guns.md): the launch's 12-pounder carronade, shipped at the captain's
 * word for the room of eight men, and two swivels each in the launch and the cutter; what they do for a party coming off a beach, and what they do not.
 */
import { describe, expect, it } from "vitest";
import { boatHolds } from "../../src/ship/boat-holds.ts";
import { CARRONADE, fireLeft, GUN_SEATS, SWIVEL } from "../../src/ship/boat-guns.ts";
import { boatsFire, carronadeIn, gunsAtBeach, shipCarronade } from "../../src/orders/boat-guns.ts";
import { beginRaid, boatCarries, tripCarries } from "../../src/orders/raid-ashore.ts";
import { carryOn, councilItems, councilOptions, councilPick, openCouncil } from "../../src/orders/raid-council.ts";
import { edgeAt } from "../../src/orders/landing.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import type { RaidPlan } from "../../src/orders/raid.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { offErquyPoint, RAID_COVE } from "./battery-support.ts";
import { councilAnswer } from "../../src/cli/raid-deck.ts";
import { boatGunAnswer } from "../../src/cli/boat-gun-deck.ts";
import { carriesOff } from "../../src/orders/ferry.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { councilLines } from "../../src/present/raid-words.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";

const PLAN: RaidPlan = { battery: "battery", leader: "first-lieutenant", men: 30, marines: 0, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" };
const stove = (w: World, id: string) => { ours(w).boats.boats[id] = { stage: "stove" } as never; };
function run(w: World, hours: number, until: () => boolean): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < hours * 7200 && !until(); i++) all.push(...stepWorld(w));
  return all;
}

describe("the figures", () => {
  it("the carronade takes the room of eight men, and the swivels of nobody", () => {
    expect(GUN_SEATS).toBe(8);
    const w = offErquyPoint(), launch = ours(w).cls.boats!.find((b) => b.id === "launch")!;
    expect(boatHolds(launch)).toBe(30);
    expect(tripCarries(w)).toBe(57);
    shipCarronade(w, true);
    expect(tripCarries(w)).toBe(49);
    expect(boatCarries(w, "first-cutter")).toBe(37);
  });
  it("they keep down less of the soldiers' fire by night than by day, the carronade more than the swivels, and never all of it", () => {
    const left = (carronade: boolean, swivels: number, day: number) => fireLeft({ carronade, swivels }, day);
    for (const day of [0, 1]) {
      expect(left(false, 0, day)).toBe(1);
      expect(left(false, 2, day)).toBeLessThan(1);
      expect(left(true, 1, day)).toBeLessThan(left(false, 2, day));
      expect(left(true, 2, day)).toBeGreaterThan(0.25); // what the ship's own broadside of grape leaves
    }
    expect(left(true, 1, 0)).toBeGreaterThan(left(true, 1, 1));
    expect(left(false, 2, 0)).toBeGreaterThan(left(false, 2, 1));
  });
  it("the swivels reach half as far", () => expect(SWIVEL.reach).toBeLessThan(CARRONADE.reach * 0.6));
});

describe("the carronade put in the launch, and taken out", () => {
  it("is a quarter of an hour's work at the most; not twice, nor in a stove launch, nor in a ship that has none", () => {
    const w = offErquyPoint();
    expect(carronadeIn(w)).toBe(false);
    expect(shipCarronade(w, true)).toMatchObject({ ok: true });
    expect(CARRONADE.rigS).toBeLessThanOrEqual(15 * 60);
    expect(shipCarronade(w, true)).toEqual({ ok: false, why: "already" });
    expect(shipCarronade(w, false)).toMatchObject({ ok: true });
    expect(carronadeIn(w)).toBe(false);
    expect(shipCarronade(w, false)).toEqual({ ok: false, why: "already" });
    stove(w, "launch");
    expect(shipCarronade(w, true)).toEqual({ ok: false, why: "stove" });
    expect(APOLLO.boats!.some((b) => b.carronade)).toBe(false);
  });
  it("cannot be touched while she is away with the party", () => {
    const w = offErquyPoint();
    beginRaid(w, PLAN);
    expect(shipCarronade(w, true)).toEqual({ ok: false, why: "away" });
  });
  it("ordered as the party goes, they wait for it; ordered before, they do not", () => {
    const leaves = (before: boolean) => {
      const w = offErquyPoint();
      if (before) { const from = w.t; shipCarronade(w, true); run(w, 1, () => w.t >= from + CARRONADE.rigS + 60); }
      const t = w.t;
      openCouncil(w, { battery: "battery" });
      w.council!.plan.carronade = true;
      carryOn(w);
      run(w, 1, () => w.shoreParties![0]!.where === "boat");
      return w.t - t;
    };
    expect(leaves(false)).toBeGreaterThanOrEqual(CARRONADE.rigS);
    expect(leaves(true)).toBeLessThan(CARRONADE.rigS);
  });
});

describe("the order on deck", () => {
  it("says how long it will be and what it costs, and that no other boat would carry it", () => {
    const w = offErquyPoint();
    expect(boatGunAnswer(w, { boat: "first-cutter" })).toMatch(/cutter would never carry it/);
    expect(boatGunAnswer(w, { boat: "launch" })).toMatch(/about ten minutes.*eight men fewer/);
    expect(boatGunAnswer(w, { boat: "launch" })).toMatch(/in her bow now/);
    expect(boatGunAnswer(w, { boat: "launch", out: true })).toMatch(/out of the launch/);
  });
  it("costs the launch the same room when she brings men off", () => {
    const w = offErquyPoint(), before = carriesOff(w, "launch");
    shipCarronade(w, true);
    expect(carriesOff(w, "launch")).toBe(before - GUN_SEATS);
  });
});

describe("at the council", () => {
  const open = (royalists = 60) => { const w = raidLevel(1); Object.assign(w.raidGround!, { marines: 12, ...(royalists ? { royalists } : {}) }); openCouncil(w); return w; };
  const pick = (w: World, on: boolean) => { councilPick(w, councilItems(w).indexOf("carronade") + 1); councilPick(w, on ? 2 : 1); };

  it("is the last thing to be settled, and stays in the ship unless he says otherwise", () => {
    const w = open();
    expect(councilItems(w).at(-1)).toBe("carronade");
    expect(councilOptions(w, "carronade")).toEqual(["aboard", "shipped"]);
    expect(w.council!.plan.carronade).toBeUndefined();
    stove(w, "launch");
    expect(councilItems(w)).not.toContain("carronade");
  });
  it("shipped, thirty-nine royalists go with the ten and not forty-seven; and without it again, forty-seven", () => {
    const w = open();
    pick(w, true);
    expect(w.council!.plan).toMatchObject({ men: 10, royalists: 39, carronade: true });
    pick(w, false);
    expect(w.council!.plan).toMatchObject({ men: 10, royalists: 47 });
    expect(carronadeIn(w)).toBe(false);
  });
  it("shipped, with no royalists, eight fewer of ours have room", () => {
    const w = open(0);
    pick(w, true);
    expect(w.council!.plan).toMatchObject({ men: 25, marines: 12 });
    pick(w, false);
    expect(w.council!.plan).toMatchObject({ men: 30, marines: 12 });
  });
  it("is settled in plain words too", () => {
    const w = open();
    councilAnswer(w, "ship the carronade");
    expect(w.council!.plan).toMatchObject({ royalists: 39, carronade: true });
    councilAnswer(w, "leave the carronade aboard");
    expect(w.council!.plan.carronade).toBeUndefined();
    councilAnswer(w, "put the twelve-pounder carronade in the launch");
    expect(w.council!.plan.carronade).toBe(true);
    councilAnswer(w, "we'll go without the carronade");
    expect(w.council!.plan).toMatchObject({ men: 10, royalists: 47 });
  });
  it("the party sent, she has it in her bow; the raid given up, she has not", () => {
    const w = open();
    pick(w, true);
    carryOn(w);
    expect(carronadeIn(w)).toBe(true);
    const x = open();
    pick(x, true);
    delete x.council;
    expect(carronadeIn(x)).toBe(false);
  });
  it("the first lieutenant says once what it is and what it costs, and does not say which he would do", () => {
    const w = open(), said = () => councilLines(w).filter((l) => /carronade/.test(l) && !/^ *First lieutenant: To take/.test(l));
    expect(said()).toHaveLength(1);
    expect(said()[0]).toMatch(/eight men/);
    expect(said()[0]).toMatch(/forty-nine/);
    expect(said()[0]).not.toMatch(/\bI'd\b|should|better/);
    councilPick(w, 1); councilPick(w, 1);
    expect(said()).toHaveLength(0);
    delete w.council;
    openCouncil(w);
    expect(said()).toHaveLength(0);
  });
});

describe("the boats fire on the soldiers at the beach", () => {
  /** The party down at the cove with the soldiers up, and the boats lying off it. */
  function atBeach(carronade: boolean, seed = 1): World {
    const w = offErquyPoint({ seed });
    if (carronade) shipCarronade(w, true);
    beginRaid(w, PLAN);
    run(w, 3, () => w.raid!.stage === "climbing");
    const up = w.t;
    run(w, 1, () => w.t >= up + 15 * 60); // the boat lies off by then
    w.raid!.alarmAt = -1e6;
    w.raid!.taken = true; w.raid!.done = true;
    w.raid!.stage = "down"; w.raid!.until = w.t;
    return w;
  }
  it("not while the party is up at the battery or on its way down, but when it is on the beach", () => {
    const w = atBeach(true);
    expect(gunsAtBeach(w)).toBeNull();
    const events = run(w, 1, () => w.raid!.stage === "over");
    const opened = events.filter((e) => e.type === "BoatGunsOpened");
    expect(opened).toHaveLength(1);
    expect(opened[0]!.data).toMatchObject({ carronade: true });
    expect(events.findIndex((e) => e.type === "RaidAtBeach")).toBeLessThanOrEqual(events.findIndex((e) => e.type === "BoatGunsOpened"));
    expect(events.find((e) => e.type === "RaidReported")!.data).toMatchObject({ boatGuns: "carronade" });
  });
  it("the swivels alone without it", () => {
    const w = atBeach(false), opened = run(w, 1, () => w.raid!.stage === "over").find((e) => e.type === "BoatGunsOpened");
    if (opened) expect(opened.data).not.toHaveProperty("carronade");
    expect(w.raid!.boatGuns?.carronade).toBeFalsy();
  });
  it("then every battery on the coast has the alarm", () => {
    const w = atBeach(true);
    for (const b of w.batteries!) delete b.alarm;
    run(w, 1, () => !!w.raid!.boatGuns);
    expect(w.batteries!.every((b) => b.alarm)).toBe(true);
  });
  it("only as far as they reach: with the boats off at the ship they do nothing", () => {
    const w = atBeach(true);
    run(w, 1, () => w.raid!.stage === "beach");
    const boat = boatVessel(w, "first-cutter")!;
    // The tide has left a breadth of sand, and the soldiers are down on it, a musket shot behind the party at the water's edge.
    const edge = edgeAt(w, RAID_COVE, 0), lies = (m: number) => Object.assign(boat.ship, { x: RAID_COVE.x, y: RAID_COVE.y + edge + m });
    expect(edge).toBeGreaterThan(CARRONADE.reach);
    lies(5);
    expect(gunsAtBeach(w)).toMatchObject({ carronade: true, swivels: 1 });
    lies(60);
    expect(gunsAtBeach(w)).toMatchObject({ carronade: true, swivels: 0 });
    lies(200);
    expect(gunsAtBeach(w)).toBeNull();
  });
  it("the page is told of each round as it is fired, that it may be seen and heard", () => {
    const w = atBeach(true);
    run(w, 1, () => !!w.raid!.boatGuns);
    const [shot] = captainFrame(w).boatGuns!;
    expect(shot).toMatchObject({ gun: "carronade", t: w.t });
    run(w, 0.1, () => w.t > shot!.t + 10);
    expect(captainFrame(w).boatGuns ?? []).not.toContainEqual(expect.objectContaining({ t: shot!.t }));
  });
  it("the soldiers' fire is less by what the boats keep down of it, and as it was when they are out of reach", () => {
    const w = atBeach(true);
    run(w, 1, () => !!w.raid!.boatGuns);
    const f = gunsAtBeach(w)!;
    expect(boatsFire(w, w.raid!, [])).toBe(fireLeft(f, 1));
    Object.assign(boatVessel(w, "first-cutter")!.ship, { x: RAID_COVE.x + 900 });
    expect(boatsFire(w, w.raid!, [])).toBe(1);
  });
});

describe("the guns in the boats, for the page", () => {
  const boatOf = (w: World, id: string) => captainFrame(w).things.find((t) => t.id === id)?.boat;
  it("shows the carronade in the launch from the time that it is shipped, and not before", () => {
    const w = offErquyPoint();
    ours(w).boatRope = null; // the cutter is out of the launch's way
    expect(hoistOut(w, "launch")).toMatchObject({ ok: true });
    run(w, 1, () => ours(w).boats.boats.launch?.stage === "afloat");
    expect(boatOf(w, "launch")).toBeDefined();
    expect(boatOf(w, "launch")).not.toHaveProperty("carronade");
    expect(shipCarronade(w, true).ok).toBe(true);
    expect(boatOf(w, "launch")).toMatchObject({ carronade: true });
  });
  it("shows the swivels in the boats that are on a raid, and in no others", () => {
    const w = offErquyPoint();
    expect(boatOf(w, "first-cutter")).toBeDefined();
    expect(boatOf(w, "first-cutter")).not.toHaveProperty("swivels");
    beginRaid(w, PLAN);
    expect(boatOf(w, "first-cutter")).toMatchObject({ swivels: 2 });
  });
});
