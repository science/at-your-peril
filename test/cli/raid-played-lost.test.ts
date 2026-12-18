/** The raid's losses carried into the week (4b's RaidLoss, T85): raidPlayedOf passes them as RaidPlayed.lost. */
import { describe, expect, it } from "vitest";
import { beginRaid, raidResult } from "../../src/orders/raid-ashore.ts";
import type { RaidPlan } from "../../src/orders/raid.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { raidPlayedOf } from "../../src/cli/saves.ts";
import { offErquyPoint, RAID_COVE } from "../orders/battery-support.ts";

describe("the raid played, for the week", () => {
  it("carries who was lost, as the raid gives it", () => {
    const w = offErquyPoint({ seed: 1 });
    const plan: RaidPlan = { battery: "battery", leader: "first-lieutenant", men: 30, marines: 12, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" };
    beginRaid(w, plan);
    for (let i = 0; i < 4 * 3600 * 2; i++) if (stepWorld(w).some((e) => e.type === "RaidReported" || e.type === "RaidPartyLost")) break;
    expect(raidPlayedOf(w, "back")!.lost).toEqual(raidResult(w)!.lost);
  });
});
