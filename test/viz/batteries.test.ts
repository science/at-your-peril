import { describe, expect, it } from "vitest";
import { arcPoints, batteryText, BATTERY_COLOR, raidText } from "../../tools/viz/src/batteries.ts";
import type { BatteryFrame, RaidFrame } from "../../src/inspect/frame.ts";

const CAPE: BatteryFrame = {
  id: "erquy", name: "the battery on the cape", x: 0, y: 0, facing: 90, arc: 60, reach: 2778, state: "quiet", gunners: 22, down: 0,
  guns: [{ id: "g1", state: "served" }, { id: "g2", state: "served" }],
};
const RAID: RaidFrame = { battery: "erquy", stage: "climbing", place: "the cove under the cape", men: 30, lost: 0, work: "destroy", troops: "quiet" };

describe("the god view's batteries (BA9j)", () => {
  it("colours each state apart", () => {
    const states = Object.keys(BATTERY_COLOR) as BatteryFrame["state"][];
    expect(new Set(states.map((s) => BATTERY_COLOR[s])).size).toBe(states.length);
  });

  it("says a battery in a line: its state, the guns served, men down and the furnace", () => {
    expect(batteryText(CAPE)).toBe("the battery on the cape: quiet · 2 of 2 guns served");
    expect(batteryText({ ...CAPE, state: "slackened", down: 4, furnace: "hot", guns: [{ id: "g1", state: "served" }, { id: "g2", state: "dismounted" }] }))
      .toBe("the battery on the cape: driven from its guns · 1 of 2 guns served (1 dismounted) · 4 of 22 down · furnace hot");
    expect(batteryText({ ...CAPE, state: "silenced", guns: [{ id: "g1", state: "spiked" }, { id: "g2", state: "spiked" }] }))
      .toBe("the battery on the cape: silenced · 0 of 2 guns served (2 spiked)");
  });

  it("draws its arc from its middle out to its reach, from left of its facing to right", () => {
    const pts = arcPoints(CAPE, 2);
    expect(pts).toHaveLength(4);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    // Facing east, sixty degrees either side: 030, 090 and 150.
    expect(pts[1]!.x).toBeCloseTo(2778 * Math.sin(Math.PI / 6), 6);
    expect(pts[1]!.y).toBeCloseTo(2778 * Math.cos(Math.PI / 6), 6);
    expect(pts[2]!.x).toBeCloseTo(2778, 6);
    expect(pts[2]!.y).toBeCloseTo(0, 6);
    expect(pts[3]!.y).toBeCloseTo(-2778 * Math.cos(Math.PI / 6), 6);
  });

  it("says the raid in a line: where the party is, the men left, and the troops' clock", () => {
    expect(raidText(RAID)).toBe("raid to destroy: climbing (the cove under the cape) · 30 of 30 men · troops quiet");
    expect(raidText({ ...RAID, stage: "work", lost: 3, discovered: true, troops: "marching", troopsIn: 610 }))
      .toBe("raid to destroy: at the guns · 27 of 30 men · discovered · troops up in 11 min");
    expect(raidText({ ...RAID, stage: "down", troops: "up" })).toBe("raid to destroy: coming down · 30 of 30 men · troops up");
  });
});
