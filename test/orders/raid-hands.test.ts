/**
 * A raid's party is missed from the ship (T302; docs/design/batteries.md, "The party is missed from the ship"): its seamen and those who keep the boats are drawn from their stations while they are away,
 * its killed and wounded are counted out of her afterwards, and the first lieutenant says beforehand what it leaves her guns.
 */
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { boatParty } from "../../src/orders/boats.ts";
import { casualtiesOf, lossesAnswer } from "../../src/orders/damage.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { hit, beginRaid, raidResult, recallRaid } from "../../src/orders/raid-ashore.ts";
import { councilPick, gunGoes, openCouncil } from "../../src/orders/raid-council.ts";
import { RAID_HANDS, shipLosses, stepRaidHands } from "../../src/orders/raid-hands.ts";
import type { RaidPlan } from "../../src/orders/raid.ts";
import { menAt, partyMen, partyOf } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { menOut } from "../../src/orders/rulings.ts";
import { councilLines, raidLetter } from "../../src/present/raid-words.ts";
import { Rng } from "../../src/core/rng.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { offErquyPoint, RAID_COVE } from "./battery-support.ts";

const PLAN: RaidPlan = { battery: "battery", leader: "first-lieutenant", men: 30, marines: 0, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" };
/** The launch and the cutter go, and a third of each boat's crew stay with her: four and four. */
const KEEP = 8;

const until = (w: World, done: () => boolean, hours = 4): void => { for (let i = 0; i < hours * 7200 && !done(); i++) stepWorld(w); expect(done()).toBe(true); };
const sent = (plan: Partial<RaidPlan> = {}, seed = 1): World => { const w = offErquyPoint({ seed }); w.damage = "real"; expect(beginRaid(w, { ...PLAN, ...plan })).not.toBeNull(); return w; };
const away = (w: World): number => partyMen(partyOf(ours(w), RAID_HANDS)) + partyMen(partyOf(ours(w), boatParty("first-cutter")));
const gone = (w: World) => w.raid!.stage !== "over" && partyOf(ours(w), RAID_HANDS) !== undefined;
/** Everybody at a station of the quarter bill. */
const aboard = (w: World): number => billFor(ours(w).cls).groups.reduce((n, g) => n + menAt(ours(w), g.id), 0);
/** The raid at its end, with so many hit. */
const ended = (w: World, hits: number): void => {
  hit(w.raid!, new Rng(5), hits);
  w.raid!.stage = "over";
  Object.assign(w.shoreParties!.find((p) => p.id === w.raid!.party)!, { where: "ship" });
  stepRaidHands(w);
};

describe("a raid's party is missed from the ship (T302)", () => {
  it("they are at their stations till the boats leave her, and not while they are away; the drum may beat before or after", () => {
    for (const drum of ["before", "after", "never"]) {
      const w = sent(), all = ours(w).cls.complement;
      expect(away(w)).toBe(0);
      if (drum === "before") beatToQuarters(w);
      until(w, () => gone(w));
      if (drum === "after") beatToQuarters(w);
      for (let i = 0; i < 10; i++) stepWorld(w);
      expect(away(w), drum).toBe(PLAN.men + KEEP);
      expect(aboard(w), drum).toBe(all - PLAN.men - KEEP);
    }
  });

  it("the officer who leads them is one of the officers; the sergeant and the marines lent are none of hers", () => {
    const a = sent();
    until(a, () => gone(a));
    expect(partyOf(ours(a), RAID_HANDS)!.from.officers).toBe(1);
    const b = sent({ leader: "sergeant", marines: 12 });
    until(b, () => gone(b));
    expect(partyOf(ours(b), RAID_HANDS)!.from.officers).toBeUndefined();
    expect(away(b)).toBe(PLAN.men + KEEP);
  });

  it("they are back at their stations when they are aboard again, but for those who fell; and all of them, if they never landed", () => {
    const w = sent(), all = ours(w).cls.complement;
    until(w, () => w.raid!.stage === "over");
    const r = raidResult(w)!;
    expect(partyOf(ours(w), RAID_HANDS)).toBeUndefined();
    expect(menOut(ours(w))).toBe(r.killed + r.wounded + r.missing);
    expect(aboard(w)).toBe(all - menOut(ours(w)));
    const c = sent();
    until(c, () => gone(c));
    recallRaid(c);
    until(c, () => c.raid!.stage === "over");
    expect(menOut(ours(c))).toBe(0);
    expect(aboard(c)).toBe(all);
  });

  it("the killed and wounded of ours are in the ship's count, once, and the letter does not count them twice", () => {
    const w = raidLevel(1);
    w.raidGround!.marines = 12;
    w.raid = { plan: { ...PLAN, battery: w.raidLevel!.battery, place: "cove", marines: 12 }, party: "raiders", boat: "first-cutter", stage: "beach", until: Infinity, lost: 0, beats: [] };
    (w.shoreParties ??= []).push({ id: "raiders", name: "the raiding party", count: 42, kind: "armed", where: "boat" });
    stepRaidHands(w);
    ended(w, 16);
    const r = raidResult(w)!, own = (k: "killed" | "wounded") => r.lost.seamen[k] + r.lost.officers.filter((o) => o.fate === k).length, marines = r.lost.marines;
    expect(marines.killed + marines.wounded).toBeGreaterThan(0);
    const c = casualtiesOf(ours(w));
    expect([c.killed, c.wounded]).toEqual([own("killed"), own("wounded")]);
    expect(menOut(ours(w))).toBe(own("killed") + own("wounded"));
    stepRaidHands(w);
    expect(casualtiesOf(ours(w)).killed).toBe(own("killed"));
    expect(shipLosses(w)).toEqual({ killed: 0, wounded: 0 });
    w.raidLevel!.ended = "back";
    const letter = raidLetter(w).join(" ").replace(/\s+/g, " ");
    expect(letter).toMatch(new RegExp(`Our loss is ${r.killed === 5 ? "five" : "\\w+"} killed and ${r.wounded === 11 ? "eleven" : "\\w+"} wounded`));
    // Asked, he counts ours, and the others apart.
    expect(lossesAnswer(w).join(" ")).toMatch(/marines/);
  });

  it("an officer lost is counted out of the officers; and where the whole party is lost, every man of it is gone from her", () => {
    const w = sent();
    until(w, () => gone(w));
    w.raid!.lostAll = true;
    w.raid!.stage = "over";
    stepRaidHands(w);
    expect(ours(w).rulings!.out.officers).toBe(1);
    expect(menOut(ours(w))).toBe(PLAN.men);
  });
});

describe("what it leaves her guns, said before they go (T302)", () => {
  const said = (w: World) => councilLines(w).filter((l) => /of our people ashore/.test(l));
  const council = (men?: number): World => { const w = raidLevel(1); w.officers.enabled = false; openCouncil(w); if (men) { w.council!.plan.men = men; } return w; };

  it("once, as the plan is laid, and again only when the party is changed and the guns with it", () => {
    const w = council();
    expect(said(w)).toHaveLength(1);
    expect(said(w)[0]).toMatch(/^First lieutenant: With thirty of our people ashore and eight in the boats, sir, /);
    councilPick(w, 5); councilPick(w, 1); // when: now, as it was
    expect(said(w)).toHaveLength(0);
    councilPick(w, 2); councilPick(w, 3); // forty of them
    expect(said(w)[0]).toMatch(/^First lieutenant: With forty of our people ashore/);
    gunGoes(w, true);
    const again = said(w);
    gunGoes(w, true);
    expect(again.length).toBeLessThanOrEqual(1);
    expect(said(w)).toHaveLength(0);
  });

  it("nothing of it where the hands to spare are enough", () => {
    const w = raidLevel(1, { royalists: 47 });
    openCouncil(w);
    expect(w.council!.plan.men).toBe(10);
    expect(said(w)).toHaveLength(0);
  });

  it("with hands lost already he names the guns that could not be worked", () => {
    const w = council();
    const out = casualtiesOf(ours(w)).out;
    for (const [id, n] of Object.entries({ "sail-trimmers": 30, "upper-9": 2, "upper-8": 2 })) out[id] = n;
    councilPick(w, 2); councilPick(w, 3);
    expect(said(w)[0]).toMatch(/we couldn't work the .*number .* guns?\.$/);
  });

  it.each([20, 30, 40])("and it is true: with %i gone and the drum beaten, as many crews are short, and as many guns idle, as he said", (men) => {
    const w = council();
    w.council!.plan.men = men;
    openCouncil(w); w.raidGround!.handsSaid = undefined;
    const was = w.council!.plan; was.men = men;
    councilPick(w, 5); councilPick(w, 1);
    const line = said(w)[0];
    ours(w).boats.boats["first-cutter"]!.stage = "afloat";
    w.raid = { plan: was, party: "raiders", boat: "first-cutter", stage: "climbing", until: Infinity, lost: 0, beats: [] };
    (w.shoreParties ??= []).push({ id: "raiders", name: "the raiding party", count: men, kind: "armed", where: "ashore", place: "nowhere" });
    stepRaidHands(w);
    beatToQuarters(w);
    delete w.raid; // the beats ashore are not wanted here: only the hands
    stepWorld(w);
    const short = Object.keys(gunsOf(ours(w)).men ?? {}).length;
    const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
    if (!short) expect(line).toBeUndefined();
    else expect(line).toMatch(short === 9 ? /every crew will be short of men/ : new RegExp(`\\b${words[short]} of the crews will be short of men`));
  });
});
