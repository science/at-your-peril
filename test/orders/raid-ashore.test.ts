/**
 * The raid in the world (batteries.md, model 8; BA8): the party landed in the cove behind the point by T77's errand,
 * the beats ashore on game time, read from the world, and the party taken off again.
 */
import { describe, expect, it } from "vitest";
import { batteryOf } from "../../src/orders/battery.ts";
import { partyOf } from "../../src/orders/landing.ts";
import { beginRaid, coversBeach, recallRaid, RAIDERS } from "../../src/orders/raid-ashore.ts";
import type { RaidPlan } from "../../src/orders/raid.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { offErquyPoint, RAID_COVE } from "./battery-support.ts";

const PLAN: RaidPlan = { battery: "battery", leader: "first-lieutenant", men: 30, marines: 0, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" };

function run(w: World, seconds: number, until: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    all.push(...stepWorld(w));
    if (until(all)) break;
  }
  return all;
}
const has = (type: string) => (es: GameEvent[]) => es.some((e) => e.type === type);
const types = (es: GameEvent[]) => es.map((e) => e.type);

describe("the raid in the world (BA8)", () => {
  it("landed in the cove, the party climbs, assaults, and is taken off again; taken, the guns are spiked", () => {
    let carried = 0;
    for (const seed of [1, 2, 3, 4]) {
      const w = offErquyPoint({ seed });
      expect(beginRaid(w, PLAN)).not.toBeNull();
      expect(partyOf(w, RAIDERS)!.where).not.toBe("ashore");
      const events = run(w, 4 * 3600, has("RaidReported"));
      const report = events.find((e) => e.type === "RaidReported")!;
      expect(report).toBeTruthy();
      expect(types(events)).toContain("RaidAssault");
      expect(partyOf(w, RAIDERS)!.where).toBe("ship");
      const b = batteryOf(w, "battery")!;
      if (report.data!.taken) {
        carried++;
        expect(b.guns.every((g) => g.state === "spiked")).toBe(true);
        expect(b.silenced).toBeDefined();
      } else expect(b.guns.some((g) => g.state === "served")).toBe(true);
      expect(w.raid!.beats[0]!.beat).toBe("landed");
      expect(w.raid!.beats.map((x) => x.beat)).toContain("assault");
    }
    expect(carried).toBeGreaterThanOrEqual(2);
  });

  it("discovered on the climb, the battery is alarmed and the troops march", () => {
    const w = offErquyPoint();
    beginRaid(w, PLAN);
    run(w, 3600, () => w.raid!.stage === "climbing");
    w.raid!.discoverAt = w.t + 30;
    const events = run(w, 60);
    expect(types(events)).toContain("RaidDiscovered");
    expect(batteryOf(w, "battery")!.alarm!.why).toBe("party");
    expect(w.raid!.alarmAt).toBeDefined();
  });

  it("the battery's guns heard in the village set the troops marching", () => {
    const w = offErquyPoint();
    beginRaid(w, PLAN);
    batteryOf(w, "battery")!.opened = w.t;
    run(w, 1);
    expect(w.raid!.alarmAt).toBe(batteryOf(w, "battery")!.opened);
  });

  it("by night, unseen on the climb, the village may not hear the assault; then the work is heard halfway, and destroying has the time", () => {
    let unheard = 0, heard = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = offErquyPoint({ seed, night: true });
      beginRaid(w, { ...PLAN, work: "destroy" });
      run(w, 3600, () => w.raid!.stage === "climbing");
      delete w.raid!.discoverAt;
      run(w, 3600, () => w.raid!.stage !== "climbing");
      if (!w.raid!.taken) continue;
      if (w.raid!.alarmAt !== undefined) { heard++; continue; }
      unheard++;
      const events = run(w, 3 * 3600, has("RaidReported"));
      const spiked = w.raid!.beats.find((x) => x.beat === "spiked")!.t;
      expect(w.raid!.alarmAt).toBeCloseTo(spiked + 35 * 60 * 0.5, 0);
      expect(events.find((e) => e.type === "RaidReported")!.data).toMatchObject({ destroyed: true });
      expect(batteryOf(w, "battery")!.guns.every((g) => g.state === "burst")).toBe(true);
    }
    expect(unheard).toBeGreaterThanOrEqual(1);
    expect(heard).toBeGreaterThanOrEqual(1);
  });

  it("recalled on the climb, they go back down without assaulting and are taken off", () => {
    const w = offErquyPoint();
    beginRaid(w, PLAN);
    run(w, 3600, () => w.raid!.stage === "climbing");
    run(w, 120);
    expect(recallRaid(w)).toBe(true);
    const events = run(w, 3 * 3600, has("RaidReported"));
    const report = events.find((e) => e.type === "RaidReported")!;
    expect(report.data).toMatchObject({ taken: false, recalled: true });
    expect(types(events)).not.toContain("RaidAssault");
  });

  it("the ship's grape covers the beach only at quarters, her guns run out on that side, within 600 m", () => {
    const w = offErquyPoint();
    const beach = { x: ours(w).ship.x, y: ours(w).ship.y - 400 };
    expect(coversBeach(w, beach)).toBe(false);
  });
});
