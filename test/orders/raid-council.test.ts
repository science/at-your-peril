/**
 * The raid's council (batteries.md, model 8; BA8b): opened by "storm the battery", the plan as it stands with the
 * level's defaults, each item changed by number, the flaws the officers see in it, and "carry on" sending them.
 */
import { describe, expect, it } from "vitest";
import { belayCouncil, carryOn, councilOptions, councilPick, councilFlaws, openCouncil, royalistsGo, planSituation } from "../../src/orders/raid-council.ts";
import { ours } from "../../src/orders/world.ts";
import { offErquyPoint, RAID_COVE } from "./battery-support.ts";
import { councilOpen } from "../../src/cli/raid-deck.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { councilLines } from "../../src/present/raid-words.ts";

describe("the raid's council (BA8b)", () => {
  it("with marines aboard, offers no more seamen than the boat has room for beside them: thirty were offered, and twenty-eight went (the newcomer's mission 2)", () => {
    const w = raidLevel(1);
    w.raidGround!.marines = 12;
    openCouncil(w);
    expect(w.council!.plan).toMatchObject({ men: 28, marines: 12 });
    councilPick(w, 2);
    expect(councilOptions(w, "men")).toEqual([20, 28]);
  });

  it("with royalists going, the party has every boat, and our seamen may be forty beside the marines; without them again, no more than the one boat holds", () => {
    const w = raidLevel(1);
    Object.assign(w.raidGround!, { marines: 12, royalists: 50 });
    openCouncil(w);
    councilPick(w, 2);
    expect(councilOptions(w, "men")).toEqual([8, 20, 30, 40]);
    councilPick(w, 4);
    expect(w.council!.plan).toMatchObject({ men: 40, royalists: 50 });
    royalistsGo(w, 0);
    expect(w.council!.plan).toMatchObject({ men: 28, marines: 12 });
    expect(w.council!.plan.royalists).toBeUndefined();
  });

  it("lies among the Alerts with a button for each thing in it, the royalists the sixth when there are any", () => {
    const parts = (royalists: number) => { const w = raidLevel(1); w.raidGround!.royalists = royalists; openCouncil(w); const { text, answers } = councilOpen(w)!; return { rows: text.split("\n").filter((l) => /^\d\. /.test(l)), answers }; };
    expect(parts(0).rows).toHaveLength(5);
    const { rows, answers } = parts(60);
    expect(rows).toHaveLength(6);
    expect(rows[5]).toMatch(/^6\. .*royalists/i);
    expect(answers).toEqual(["carry on", "1", "2", "3", "4", "5", "6", "belay"]);
  });

  it("opens on the battery with the plan's defaults: the first lieutenant, thirty men, the place out of its arc, spike, now", () => {
    const w = offErquyPoint();
    const r = openCouncil(w);
    expect(r).toEqual({ ok: true });
    expect(w.council!.plan).toMatchObject({ battery: "battery", leader: "first-lieutenant", men: 30, marines: 0, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" });
    expect(w.council!.plan.at).toBeUndefined();
    // "Destroy the battery" opens it with that work.
    const d = offErquyPoint();
    openCouncil(d, { work: "destroy" });
    expect(d.council!.plan.work).toBe("destroy");
  });

  it("opens at the landing place named, by its words as said ('cove under cape'), else the default", () => {
    const w = raidLevel(1);
    expect(openCouncil(w, { place: "cove under cape" })).toEqual({ ok: true });
    expect(w.council!.plan.place).toBe("cove");
    const s = raidLevel(1);
    openCouncil(s, { place: "strand" });
    expect(s.council!.plan.place).toBe("strand");
    // A place the level has not: the default, as if none were named.
    const n = raidLevel(1);
    openCouncil(n, { place: "harbour mouth" });
    expect(n.council!.plan.place).toBe("cove");
  });

  it("the first lieutenant proposes the cove, and says why once; the captain may have the strand, and is obeyed (the user, 2026-12-29)", () => {
    const w = raidLevel(1), said = () => councilLines(w).join("\n");
    openCouncil(w);
    expect(w.council!.plan.place).toBe("cove");
    expect(said()).toMatch(/I'd land them at the cove under the cape\. It's twelve minutes to the battery from there, sir, and twenty from the strand/);
    expect(said()).toMatch(/one gun that bears on it/);
    councilPick(w, 3); councilPick(w, 2);
    expect(w.council!.plan.place).toBe("strand");
    expect(said()).not.toMatch(/I'd land|I'd sooner/);
    belayCouncil(w); openCouncil(w);
    expect(said()).not.toMatch(/I'd land/);
    // Ordered to the strand at the first word, he says it that once, and lands them there.
    const s = raidLevel(1);
    openCouncil(s, { place: "strand" });
    expect(councilLines(s).join("\n")).toMatch(/We'll land at the strand below the town, as you say\. I'd sooner it were the cove under the cape\./);
    expect(s.council!.plan.place).toBe("strand");
  });

  it("will not open with no battery in the level, or with a raid already ashore", () => {
    const w = offErquyPoint();
    w.batteries = [];
    expect(openCouncil(w)).toEqual({ ok: false, why: "no battery" });
    const busy = offErquyPoint();
    openCouncil(busy);
    expect(carryOn(busy)).toEqual({ ok: true });
    expect(openCouncil(busy)).toEqual({ ok: false, why: "raid on" });
  });

  it("an item picked by number offers its options; a second number sets it", () => {
    const w = offErquyPoint();
    openCouncil(w);
    expect(councilPick(w, 2)).toEqual({ asking: "men" });
    expect(councilOptions(w, "men")).toEqual([20, 30, 40]);
    expect(councilPick(w, 3)).toEqual({ set: "men" });
    expect(w.council!.plan.men).toBe(40);
    expect(w.council!.asking).toBeNull();
    // The leader: the sergeant only if marines are lent.
    expect(councilOptions(w, "leader")).toEqual(["first-lieutenant", "second-lieutenant"]);
    w.raidGround!.marines = 12;
    expect(councilOptions(w, "leader")).toEqual(["first-lieutenant", "second-lieutenant", "sergeant"]);
    // A number out of range is refused.
    expect(councilPick(w, 9)).toEqual({ refused: true });
  });

  it("after dark: the plan waits for the night, and the officers see the plan as it will be then", () => {
    const w = offErquyPoint();
    openCouncil(w);
    councilPick(w, 5);
    expect(councilOptions(w, "when")).toEqual(["now", "dark"]);
    councilPick(w, 2);
    expect(w.council!.plan.at).toBeGreaterThan(w.t + 3600);
    expect(planSituation(w, w.council!.plan).dark).toBe(true);
    expect(councilFlaws(w).map((f) => f.flaw)).not.toContain("daylight");
  });

  it("carry on sends the party, now or when the hour comes", () => {
    const w = offErquyPoint();
    openCouncil(w);
    expect(carryOn(w)).toEqual({ ok: true });
    expect(w.council).toBeUndefined();
    expect(w.raid!.stage).toBe("boats");
    const later = offErquyPoint();
    openCouncil(later);
    councilPick(later, 5);
    councilPick(later, 2);
    expect(carryOn(later)).toEqual({ ok: true });
    expect(later.raid).toBeUndefined();
    expect(later.raidDue!.at).toBeGreaterThan(later.t);
    expect(ours(later).boats.boats["first-cutter"]?.stage).toBe("afloat");
  });
});
