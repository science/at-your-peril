/**
 * Who was lost in the raid (J6, the agent's UAT of mission 2, finding 3: "a party lost ashore changes nothing"), in
 * the shape agreed with the week's session (ce): the officers by role and name, with their fate; the marines and the
 * seamen killed, wounded and taken. Each man who falls is drawn as he falls, the leader, a marine or a seaman, by
 * share of those still standing, from the raid's own dice; the totals (killed, wounded, missing) are as before.
 */
import { describe, expect, it } from "vitest";
import { beginRaid, raidResult, type RaidLoss } from "../../src/orders/raid-ashore.ts";
import type { RaidPlan } from "../../src/orders/raid.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { stepWorld, type World } from "../../src/orders/world.ts";
import { offErquyPoint, RAID_COVE } from "./battery-support.ts";

const PLAN: RaidPlan = { battery: "battery", leader: "first-lieutenant", men: 30, marines: 12, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" };

function played(seed: number, plan: RaidPlan = PLAN): World {
  const w = offErquyPoint({ seed });
  beginRaid(w, plan);
  for (let i = 0; i < 4 * 3600 * 2; i++) {
    const es: GameEvent[] = stepWorld(w);
    if (es.some((e) => e.type === "RaidReported" || e.type === "RaidPartyLost")) break;
  }
  return w;
}
const sum = (l: RaidLoss, fate: "killed" | "wounded" | "taken") => l.marines[fate] + l.seamen[fate] + l.officers.filter((o) => o.fate === fate).length;

describe("who was lost in the raid (J6, finding 3)", () => {
  it("names each man's fate by kind, adding up to the raid's own totals, the same each time it is read", () => {
    let fell = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = played(seed), r = raidResult(w)!;
      expect(sum(r.lost, "killed"), `seed ${seed}`).toBe(r.killed);
      expect(sum(r.lost, "wounded"), `seed ${seed}`).toBe(r.wounded);
      expect(sum(r.lost, "taken"), `seed ${seed}`).toBe(r.missing);
      expect(r.lost.marines.killed + r.lost.marines.wounded + r.lost.marines.taken).toBeLessThanOrEqual(PLAN.marines);
      expect(raidResult(w)!.lost).toEqual(r.lost);
      for (const o of r.lost.officers) expect(o.role).toBe("first-lieutenant");
      fell += r.killed + r.wounded;
    }
    expect(fell).toBeGreaterThan(0);
  });

  it("a party lost whole takes its leader with it: killed, or a prisoner", () => {
    const w = played(1), r = w.raid!;
    r.stage = "over";
    r.lostAll = true;
    r.lostAt = "beach";
    const res = raidResult(w)!;
    expect(res.lost.officers).toHaveLength(1);
    expect(["killed", "taken"]).toContain(res.lost.officers[0]!.fate);
    expect(res.lost.officers[0]!.fate === "killed" ? 1 : 0).toBeLessThanOrEqual(res.killed);
    expect(sum(res.lost, "taken")).toBe(res.missing);
  });

  it("names the officer from the level's people, where it has them", () => {
    const w = offErquyPoint({ seed: 1 });
    w.people = [{ role: "first-lieutenant", name: "Mr Robert Ashby", short: "Mr Ashby" }];
    beginRaid(w, PLAN);
    const r = w.raid!;
    r.stage = "over";
    r.lostAll = true;
    r.lostAt = "battery";
    expect(raidResult(w)!.lost.officers[0]).toMatchObject({ role: "first-lieutenant", name: "Mr Robert Ashby" });
  });

  it("led by the sergeant, he is the marines' and no lieutenant is ashore", () => {
    const w = played(2, { ...PLAN, leader: "sergeant" }), r = w.raid!;
    r.stage = "over";
    r.lostAll = true;
    r.lostAt = "beach";
    const res = raidResult(w)!;
    expect(res.lost.officers.map((o) => o.role)).toEqual(["sergeant"]);
  });
});
