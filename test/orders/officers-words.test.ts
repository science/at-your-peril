/**
 * T81, the officers' words in the fight (the agent's UAT of the first command, 2026-12-16,
 * docs/review/first-command-agent-uat-2026-12-16.md): each item of the ticket as it was found.
 */
import { describe, expect, it } from "vitest";
import { frigateAtSea, sail } from "./support.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { lieutenantChecks } from "../../src/orders/lieutenant.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { perceive } from "../../src/present/view.ts";
import { describeEvent } from "../../src/present/text.ts";

describe("1. the wind reported as the status shows it", () => {
  it("each report names the wind the status shows, and the status's wind changes only with a report", () => {
    const w = frigateAtSea({ windKn: 12, seed: 2 });
    issueOrder(w, { kind: "steer", heading: 90 });
    scheduleWindChange(w.wind, { at: 60, over: 1800, toDir: 40 });
    let shown = perceive(w).wind.dirName;
    const reports: string[] = [];
    for (let i = 0; i < 2400 * 2; i++) {
      const es = stepWorld(w);
      const now = perceive(w).wind.dirName;
      const shift = es.find((e) => e.type === "WindShift");
      if (shift) {
        expect(describeEvent(shift, w)).toContain(`sir: ${now} now.`);
        reports.push(now);
      }
      if (now !== shown) expect(shift, `${w.t}: ${shown} to ${now} unreported`).toBeDefined();
      shown = now;
    }
    expect(reports.length).toBeGreaterThanOrEqual(3);
    expect(reports.length).toBeLessThanOrEqual(6);
  });
});

describe("2. no offer to mend before the harm is reported", () => {
  it("the master does not offer to bend a sail before he has reported it shot away", () => {
    const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 });
    w.damage = "real";
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    w.officers.silenced.push("could-carry-more");
    sail(w, 300);
    outOfAction(ours(w).ship, ["main-topsail"]);
    // His report of it not yet due (held back, as a broadside's reports gather).
    const r = rulingsOf(ours(w));
    r.found = [{ what: "sail", by: "master", after: 0, due: w.t + 240, sail: "main-topsail", away: true }];
    const before = sail(w, 200);
    expect(before.filter((e) => e.type === "Inquiry" && e.data?.kind === "spare-wanted")).toEqual([]);
    const after = sail(w, 300);
    const told = after.findIndex((e) => e.type === "DamageReported"), asked = after.findIndex((e) => e.type === "Inquiry" && e.data?.kind === "spare-wanted");
    expect(told).toBeGreaterThanOrEqual(0);
    expect(asked).toBeGreaterThan(told);
  });

  it("the first lieutenant does not ask hands to fish a mast before the carpenter has reported it wounded", () => {
    const w = createFirstCommand(1), v = ours(w), r = rulingsOf(v);
    w.damage = "real";
    r.real = true;
    beatToQuarters(w);
    v.ship.wounded = { "main-lower": 0.4 };
    r.found = [{ what: "mast", by: "carpenter", after: 0, due: w.t + 120, mast: "main", away: false }];
    const fish = () => lieutenantChecks(w, []).filter((f) => f.kind === "hands-wanted" && f.facts.work === "mast");
    expect(fish()).toEqual([]);
    r.found = [];
    r.told = [{ t: w.t, items: [{ what: "mast", by: "carpenter", after: 0, mast: "main" }] }];
    expect(fish()).toHaveLength(1);
  });
});
