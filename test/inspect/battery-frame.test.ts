/**
 * The batteries and the raid in the god view's frame (batteries.md, model 11; BA9j): each battery's place, its arc
 * and reach, its state, its guns and its furnace; the raid's stage, the party's strength and losses, and the troops'
 * clock. A level with no battery carries none of it, so its frames are as they were.
 */
import { describe, expect, it } from "vitest";
import { snapshot } from "../../src/inspect/frame.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { batteryOf } from "../../src/orders/battery.ts";
import { raiseAlarm, REACH } from "../../src/orders/battery-commander.ts";
import { beginRaid } from "../../src/orders/raid-ashore.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { offErquyPoint, RAID_COVE } from "../orders/battery-support.ts";

const run = (w: World, seconds: number, until: () => boolean = () => false) => {
  for (let i = 0; i < seconds * 2 && !until(); i++) stepWorld(w);
};

describe("the batteries in the god view's frame (BA9j)", () => {
  it("carries nothing new in a level with no battery", () => {
    const f = snapshot(demo(1));
    expect(f).not.toHaveProperty("batteries");
    expect(f).not.toHaveProperty("raid");
  });

  it("gives each battery's place, arc, reach, guns and state: quiet, then alarmed", () => {
    const w = offErquyPoint();
    const f = snapshot(w).batteries!;
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ id: "battery", name: "the battery on the point", facing: 0, arc: 60, reach: REACH, state: "quiet", gunners: 22, down: 0 });
    expect(f[0]!.guns).toEqual([{ id: "g1", state: "served" }, { id: "g2", state: "served" }]);
    expect(f[0]).not.toHaveProperty("furnace");
    raiseAlarm(w, batteryOf(w, "battery")!, "ship");
    expect(snapshot(w).batteries![0]!.state).toBe("alarmed");
  });

  it("says a battery driven from its guns is slackened, one with none to serve silenced, and a furnace's heat", () => {
    const w = offErquyPoint();
    const b = batteryOf(w, "battery")!;
    b.furnace = {};
    expect(snapshot(w).batteries![0]!.furnace).toBe("cold");
    b.furnace = { litAt: w.t, readyAt: w.t + 600 };
    expect(snapshot(w).batteries![0]!.furnace).toBe("heating");
    b.furnace.readyAt = w.t;
    expect(snapshot(w).batteries![0]!.furnace).toBe("hot");
    b.slackUntil = w.t + 60;
    expect(snapshot(w).batteries![0]!.state).toBe("slackened");
    for (const g of b.guns) g.state = "spiked";
    b.silenced = w.t;
    const s = snapshot(w).batteries![0]!;
    expect(s.state).toBe("silenced");
    expect(s.guns.map((g) => g.state)).toEqual(["spiked", "spiked"]);
  });

  it("counts every boatload of a party with royalists in it", () => {
    const w = offErquyPoint();
    w.raidGround!.royalists = 50;
    ours(w).boats.boats["second-cutter"] = { stage: "stove" } as never; // two trips of the boats
    beginRaid(w, { battery: "battery", leader: "first-lieutenant", men: 20, marines: 0, royalists: 50, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" });
    expect(snapshot(w).raid!.men).toBe(70);
  });

  it("gives the raid: its battery, stage, the party's men and losses, and the troops' clock", () => {
    const w = offErquyPoint();
    beginRaid(w, { battery: "battery", leader: "first-lieutenant", men: 30, marines: 0, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" });
    const boats = snapshot(w).raid!;
    expect(boats).toMatchObject({ battery: "battery", stage: "boats", place: "the cove", men: 30, lost: 0, work: "spike", troops: "quiet" });
    run(w, 3600, () => w.raid!.stage === "climbing");
    w.raid!.alarmAt = w.t;
    const marching = snapshot(w).raid!;
    expect(marching.stage).toBe("climbing");
    expect(marching.troops).toBe("marching");
    expect(marching.troopsIn).toBeCloseTo(20 * 60, 0);
    w.raid!.alarmAt = w.t - 21 * 60;
    expect(snapshot(w).raid!.troops).toBe("up");
    expect(snapshot(w).raid!).not.toHaveProperty("troopsIn");
  });
});
