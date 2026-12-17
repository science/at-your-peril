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
import { reaskWait } from "../../src/orders/officers.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { declinedWords, perceive } from "../../src/present/view.ts";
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

describe("11 (b). an offer declined is not made again unless the thing grows worse", () => {
  // The agent's UAT (uat-11, after the retreat): "fish the foremast" asked again ten minutes after it was declined,
  // and the split sails offered again. In action they were said once already (quarters.md); now out of it too.
  it("hands for the work and a spare sail: once, whether in action or not", () => {
    for (const kind of ["hands-wanted", "spare-wanted"] as const) {
      expect(reaskWait({ kind, nature: "harm", raises: 1 }, false), kind).toBe(Infinity);
    }
  });

  it("the boatswain's hands asked again only when three more pieces of rigging are cut", () => {
    const w = createFirstCommand(1), v = ours(w), r = rulingsOf(v);
    w.damage = "real";
    r.real = true;
    beatToQuarters(w);
    const rigging = () => lieutenantChecks(w, []).find((f) => f.kind === "hands-wanted" && f.facts.work === "rigging")!;
    r.cut = [{ group: "fore", done: 0 }, { group: "main", done: 0 }]; // two pieces: asked, level 0
    const first = rigging().level ?? 0;
    r.cut.push({ group: "head", done: 0 }, { group: "stay", done: 0 });
    expect(rigging().level ?? 0).toBe(first);
    r.cut.push({ group: "spanker", done: 0 });
    expect(rigging().level).toBe(first + 1);
  });
});

describe("10. an offer of hands declined, read back as it is", () => {
  // The agent's UAT: declining the boatswain's hands was read back "We'll not repair the damage" while his mates went
  // on knotting. Declined, the work goes on with the men already at it.
  it("the boatswain's hands and the sailmaker's: no more men, and the mates go on", () => {
    expect(declinedWords({ kind: "repair", what: "rigging" })).toBe("The boatswain will have no more hands: his mates go on knotting and splicing as they are.");
    expect(declinedWords({ kind: "repair", what: "sails" })).toBe("The sailmaker will have no more hands: he and his mates go on with the sails as they are.");
    expect(declinedWords({ kind: "repair", what: "leak" })).toBe("We'll not fother the leak.");
  });
});

describe("8. the reason for shortening sail", () => {
  // The agent's UAT: "She'll not bear more with the wind on the quarter" in force 3, when it was the wounded mainmast.
  it("shortened for a wounded mast, he says it is to spare the mast, not that she will not bear more", () => {
    const w = frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 7 });
    issueOrder(w, { kind: "carry-sail" });
    sail(w, 60);
    ours(w).ship.wounded = { "main-lower": 0.4 };
    const shifted = sail(w, 600).filter((e) => e.type === "SailShifted" && e.data!.smaller);
    expect(shifted.length).toBeGreaterThan(0);
    const said = describeEvent(shifted[0]!, w)!;
    expect(said).toMatch(/to spare the wounded mainmast/);
    expect(said).not.toMatch(/not bear more/);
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
