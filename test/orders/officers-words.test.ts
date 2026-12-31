/**
 * T81, the officers' words in the fight (the agent's UAT of the first command, 2026-12-16,
 * docs/review/first-command-agent-uat-2026-12-16.md): each item of the ticket as it was found.
 */
import { describe, expect, it } from "vitest";
import { frigateAtSea, sail } from "./support.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { showColours } from "../../src/orders/colours.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { lieutenantChecks } from "../../src/orders/lieutenant.ts";
import { reaskWait } from "../../src/orders/officers.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { declinedWords, perceive } from "../../src/present/view.ts";
import { describeEvent, inquiryWords } from "../../src/present/text.ts";

describe("1. the wind reported as the status shows it", () => {
  it("each report names the wind the status shows, and the status's wind changes only with a report", () => {
    const w = frigateAtSea({ windKn: 12, seed: 2 });
    issueOrder(w, { kind: "steer", heading: 90 });
    scheduleWindChange(w.wind, { at: 60, over: 1800, toDir: 70 }); // six points: a shift that stands (T89)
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

describe("T89. the wind told only when a shift stands (the landing's UAT: W and W by N all evening)", () => {
  /** A frigate with the wind's own wandering stilled, so the test moves it by hand (deg from). */
  function stilled() {
    const w = frigateAtSea({ windKn: 12, seed: 2 });
    issueOrder(w, { kind: "steer", heading: 90 });
    w.wind.params = { ...w.wind.params, veerSd: 0 };
    return w;
  }
  const shifts = (w: World, seconds: number) => {
    const out: { t: number; to: number }[] = [];
    for (const end = w.t + seconds; w.t < end - 1e-9;) for (const e of stepWorld(w)) if (e.type === "WindShift") out.push({ t: e.t, to: Number(e.data!.to) });
    return out;
  };

  it("a wind a point off for a few minutes and back is not told, and the status keeps the point told", () => {
    const w = stilled();
    shifts(w, 60);
    w.wind.meanDir = 12; // past N by E, a point and a little from the north told
    expect(shifts(w, 240)).toEqual([]);
    expect(perceive(w).wind.dirName).toBe("N");
    w.wind.meanDir = 0;
    expect(shifts(w, 600)).toEqual([]);
  });

  it("a point off and held five minutes, it is told, by the point it stands nearest", () => {
    const w = stilled();
    shifts(w, 60);
    w.wind.meanDir = 12;
    const from = w.t;
    const told = shifts(w, 600);
    expect(told).toHaveLength(1);
    expect(told[0]!.to).toBeCloseTo(11.25, 5);
    expect(told[0]!.t - from).toBeGreaterThanOrEqual(300);
    expect(told[0]!.t - from).toBeLessThan(310);
    expect(perceive(w).wind.dirName).toBe("N by E");
  });

  it("two points off, it is told at once", () => {
    const w = stilled();
    shifts(w, 60);
    w.wind.meanDir = 24;
    const told = shifts(w, 10);
    expect(told).toHaveLength(1);
    expect(told[0]!.to).toBeCloseTo(22.5, 5);
  });
});

describe("T83 (d). the first lieutenant reminds the captain of the day's object", () => {
  /** The first command under our colours, the Marie-Jeanne struck `ago` seconds since, a cable on our beam. */
  function struck(ago: number) {
    const w = createFirstCommand(1), us = ours(w), mj = w.ships.find((v) => v.id === "marie-jeanne")!;
    showColours(us, "own");
    Object.assign(mj.ship, { x: us.ship.x + CABLE, y: us.ship.y });
    keepKnown(w, us);
    const cv = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
    w.t += ago;
    Object.assign(cv, { state: "struck", struckAt: w.t - ago, byUsSince: null });
    return { w, cv };
  }
  const waiting = (w: World) => lieutenantChecks(w, []).filter((f) => f.kind === "prize-waiting");

  // career-parson-1: a struck merchant unboarded a cable off for five hours.
  it("a struck vessel left ten minutes with no boat sent: he offers to send the cutter", () => {
    expect(waiting(struck(300).w)).toEqual([]);
    const { w } = struck(700), [f] = waiting(w);
    expect(f).toBeDefined();
    expect(inquiryWords({ kind: "prize-waiting", facts: f!.facts, proposal: f!.proposal ?? null }, w)).toMatch(/^The [\w-]+ has struck, sir, and lies a cable off: shall I send the cutter\?$/);
    expect(f!.proposal).toMatchObject({ kind: "colours", show: "own", then: { how: "possess", target: "marie-jeanne" } });
  });

  it("not while a boat is on its way to her, or her own boat hailed across", () => {
    const { w, cv } = struck(700);
    cv.herBoat = { stage: "hailed" } as never;
    expect(waiting(w)).toEqual([]);
  });

  it("asked again each hour she lies there", () => {
    expect(waiting(struck(700).w)[0]!.level).toBe(1);
    expect(waiting(struck(3700).w)[0]!.level).toBe(2);
  });

  // career-parson-1: six hours sailing away from the convoy.
  it("the convoy out of sight an hour: he says so, and where the last of it was seen", () => {
    const w = createFirstCommand(1), us = ours(w);
    keepKnown(w, us); // sighted at the start
    for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
    w.t += 3700;
    keepKnown(w, us);
    const [f] = lieutenantChecks(w, []).filter((x) => x.kind === "convoy-lost");
    expect(f).toBeDefined();
    expect(f!.level).toBe(1);
    expect(f!.proposal).toMatchObject({ kind: "steer" });
    expect(inquiryWords({ kind: "convoy-lost", facts: f!.facts, proposal: f!.proposal ?? null }, w)).toMatch(/^Nothing has been seen of the convoy this hour, sir: they were last seen [a-z ]+ of us\. Shall we steer [NESW by]+, sir\?$/);
    expect(us).toBeDefined();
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
    expect(declinedWords({ kind: "morning-tide" })).not.toMatch(/^We'll not make her ready/);
    expect(declinedWords({ kind: "repair", what: "sails" })).toBe("The sailmaker will have no more hands: he and his mates go on with the sails as they are.");
    expect(declinedWords({ kind: "repair", what: "leak" })).toBe("We'll not fother the leak.");
  });
  it("a staysail or jib hauled down is said to be hauled down, furled or clewed up (T86)", () => {
    // UAT 14, 09:27: the master asked to haul down the flying jib, and declining it was read back "We'll not furl the
    // flying jib". A headsail is hauled down, whether to its gear or stowed.
    expect(declinedWords({ kind: "handle-sail", work: "furl", sails: ["flying-jib"], name: "the flying jib" })).toBe("We'll not haul down the flying jib.");
    expect(declinedWords({ kind: "handle-sail", work: "furl", sails: ["main-topmast-staysail"], name: "the main topmast staysail" })).toBe("We'll not haul down the main topmast staysail.");
    expect(declinedWords({ kind: "handle-sail", work: "furl", sails: ["fore-topsail"], name: "the fore topsail" })).toBe("We'll not furl the fore topsail.");
  });
});

describe("8. the reason for shortening sail", () => {
  // The agent's UAT: "She'll not bear more with the wind on the quarter" in force 3, when it was the wounded mainmast.
  // In force 5: since T97 a wounded mast is spared by its load, and in force 3 and 4 all sail strains it little.
  it("shortened for a wounded mast, he says it is to spare the mast, not that she will not bear more", () => {
    const w = frigateAtSea({ preset: "all sail", heading: 180, windKn: 19, speedKn: 9 });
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
  // With the sails the captain's he offers to bend it; with a plan named they are his (T160), and he has it bent of
  // himself: either only once he has said it is shot away.
  it.each([["the captain's", "Inquiry"], ["the master's", "SailShifting"]] as const)("the master does not offer to bend a sail, or bend it, before he has reported it shot away (the sails %s)", (whose, type) => {
    const w = frigateAtSea({ preset: "plain sail", heading: 120, windKn: 13, speedKn: 7 });
    w.damage = "real";
    if (whose === "the master's") issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    w.officers.silenced.push("could-carry-more");
    sail(w, 300);
    outOfAction(ours(w).ship, ["main-topsail"]);
    // His report of it not yet due (held back, as a broadside's reports gather).
    const r = rulingsOf(ours(w));
    r.found = [{ what: "sail", by: "master", after: 0, due: w.t + 240, sail: "main-topsail", away: true }];
    const bending = (e: { type: string; data?: Record<string, unknown> }) => e.type === type && (type === "SailShifting" || e.data?.kind === "spare-wanted");
    const before = sail(w, 200);
    expect(before.filter(bending)).toEqual([]);
    expect(ours(w).crew.bending?.jobs ?? []).toEqual([]);
    const after = sail(w, 300);
    const told = after.findIndex((e) => e.type === "DamageReported"), asked = after.findIndex(bending);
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
