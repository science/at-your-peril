/**
 * Our nerve in action (the-ships-company-plan.md, K2; the research in docs/references/morale-in-action.md): with nerve
 * on (--nerve), each group at quarters holds while it serves its guns, wears down as its men and the ship's fall, and
 * at a shock may break, all at once: its guns served slower, then men gone below and the guns silent but for a core.
 * Off, nothing of it exists and nothing changes.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { companyFor, FLAG_SKILL, FLAGGING } from "../../src/crew/company.ts";
import { atQuartersWords, peopleAnswer } from "../../src/orders/company.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { repelBoarders, REPEL_FACTOR, REPEL_READY_S, takenAfter } from "../../src/orders/repel.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { ensureGuns, gunPace, gunSkill, stepGuns } from "../../src/orders/guns.ts";
import { boardedShock, boardOrdered, brokenShare, nerveNow, wearCurve, groupsAtQuarters, gunStruckShock, liftNerve, nerveShock, shockOdds, whereOf, BREAKING_S, DISENGAGED_RANGE, DISENGAGED_S, RECOVER_S, VICTORY_LIFT } from "../../src/orders/nerve.ts";
import { nerveWords } from "../../src/present/text.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { addVessel, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

/** Our frigate at quarters, cleared for action, with nerve on (or not). */
function atQuarters(o: { nerve?: boolean; seed?: number; quality?: number } = {}): World {
  const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90, seed: o.seed ?? 1 });
  if (o.nerve !== false) w.nerve = true;
  if (o.quality !== undefined) ours(w).company = companyFor(ours(w).cls, { quality: o.quality });
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  return w;
}

/** A gun crew's id, and one of its guns. */
const crewAndGun = (w: World) => {
  const g = billFor(ours(w).cls).groups.find((x) => x.kind === "gun-crew" && x.id === "upper-12")!;
  return { crew: g, gun: ours(w).cls.armament!.find((x) => x.id === g.guns![0])! };
};

/** A gun crew worn to flagging: four in ten of its men struck, and twenty of the marines about it. */
const wear = (w: World, group: string) => { strike(w, group, 4); strike(w, "marines", 20); };

/** Men struck at a group, as the rulings record them. */
const strike = (w: World, group: string, men: number) => {
  const r = rulingsOf(ours(w));
  r.out[group] = (r.out[group] ?? 0) + men;
};

describe("our nerve in action (K2)", () => {
  it("off, nothing of it exists: no nerve aboard at quarters, and the guns as they were", () => {
    const w = atQuarters({ nerve: false });
    expect(ours(w).nerve).toBeUndefined();
    expect(groupsAtQuarters(w, ours(w))).toEqual([]);
  });

  it("on, every group that could leave its work has nerve at quarters, holding and fresh", () => {
    const w = atQuarters();
    const groups = groupsAtQuarters(w, ours(w));
    expect(groups.map((g) => g.id)).toContain("upper-12");
    expect(groups.map((g) => g.id)).toContain("sail-trimmers");
    expect(groups.map((g) => g.id)).not.toContain("officers");
    for (const g of groups) expect(g).toMatchObject({ nerve: 1, state: "holding" });
  });

  it("wears down as a group's men fall, and flags: its guns served slower and laid worse", () => {
    const w = atQuarters(), v = ours(w), { crew, gun } = crewAndGun(w);
    const skill = gunSkill(v, gun);
    wear(w, crew.id);
    sail(w, 2);
    const g = groupsAtQuarters(w, v).find((x) => x.id === crew.id)!;
    expect(g.nerve).toBeLessThan(FLAGGING);
    expect(g.state).toBe("flagging");
    expect(gunSkill(v, gun)).toBeLessThan(skill);
  });

  it("a flagging crew's guns are served slower at the guns' own step, not only laid worse (ce's measure, 2026-12-19)", () => {
    const w = atQuarters(), v = ours(w), { crew, gun } = crewAndGun(w);
    const st = ensureGuns(v);
    for (const s of Object.values(st.state)) { s.busy = null; s.load = true; s.loaded = null; }
    v.nerve!.groups[crew.id]!.state = "flagging";
    stepGuns(w, v);
    const job = (id: string) => st.state[id]!.busy!;
    const mine = job(gun.id);
    const other = v.cls.armament!.find((g) => g.kind === gun.kind && g.side === gun.side && !crew.guns!.includes(g.id)
      && job(g.id) && job(g.id).to === mine.to && !!job(g.id).load === !!mine.load)!;
    expect(other).toBeDefined();
    expect(mine.until - w.t).toBeGreaterThan((job(other.id).until - w.t) * 1.02);
  });

  it("a poor company wears faster than a good one under the same losses", () => {
    const nerveAt = (quality: number) => {
      const w = atQuarters({ quality }), { crew } = crewAndGun(w);
      strike(w, crew.id, 2);
      sail(w, 2);
      return groupsAtQuarters(w, ours(w)).find((x) => x.id === crew.id)!.nerve;
    };
    expect(nerveAt(-2)).toBeLessThan(nerveAt(0));
    expect(nerveAt(0)).toBeLessThan(nerveAt(2));
  });

  it("a fresh group never breaks at gunfire; a worn one may, and then goes below and its guns fall silent", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const fresh = atQuarters({ seed });
      expect(nerveShock(fresh, ours(fresh), "raked")).toEqual([]);
      sail(fresh, 2);
      expect(groupsAtQuarters(fresh, ours(fresh)).every((g) => g.state === "holding")).toBe(true);
    }

    // Worn to the edge, the shock breaks it: over a minute the men go below, and its guns are silent but for a core.
    const w = atQuarters(), v = ours(w), { crew, gun } = crewAndGun(w);
    wear(w, crew.id);
    sail(w, 2);
    let broke = false;
    for (let i = 0; i < 30 && !broke; i++) { nerveShock(w, v, "captain-down"); sail(w, 1); broke = groupsAtQuarters(w, v).find((x) => x.id === crew.id)!.state !== "flagging"; }
    expect(broke).toBe(true);
    sail(w, BREAKING_S + 2);
    expect(groupsAtQuarters(w, v).find((x) => x.id === crew.id)!.state).toBe("broken");
    expect(gunPace(v, ensureGuns(v), gun)).toBeNull();
    expect(brokenShare(v)).toBeGreaterThan(0);
  });

  it("a guard at the hatchways holds men at their quarters: a broken crew still serves its guns", () => {
    const w = atQuarters(), v = ours(w), { crew, gun } = crewAndGun(w);
    v.nerve!.guard = 1;
    v.nerve!.groups[crew.id] = { nerve: 0, state: "broken", since: w.t };
    sail(w, 1);
    expect(gunPace(v, ensureGuns(v), gun)).not.toBeNull();
  });

  it("a lift raises a group's nerve, and lapses when it is given a time", () => {
    const w = atQuarters(), v = ours(w), { crew } = crewAndGun(w);
    wear(w, crew.id);
    sail(w, 2);
    const worn = groupsAtQuarters(w, v).find((x) => x.id === crew.id)!.nerve;
    liftNerve(w, v, "all", 0.3, w.t + 60);
    sail(w, 2);
    expect(groupsAtQuarters(w, v).find((x) => x.id === crew.id)!.nerve).toBeGreaterThan(worn);
    sail(w, 70);
    expect(groupsAtQuarters(w, v).find((x) => x.id === crew.id)!.nerve).toBeCloseTo(worn, 2);
  });

  it("the officers struck down is a shock, once", () => {
    const w = atQuarters(), v = ours(w);
    strike(w, "officers", Math.ceil(billFor(v.cls).groups.find((g) => g.id === "officers")!.men * 0.4));
    sail(w, 2);
    expect(v.nerve!.shocks.filter((s) => s.kind === "officers-down")).toHaveLength(1);
    sail(w, 10);
    expect(v.nerve!.shocks.filter((s) => s.kind === "officers-down")).toHaveLength(1);
  });

  it("the retreat ends it", () => {
    const w = atQuarters(), v = ours(w);
    expect(v.nerve).toBeDefined();
    v.quarters = undefined;
    stepWorld(w);
    expect(v.nerve).toBeUndefined();
  });
});

describe("the first lieutenant tells it (K2)", () => {
  it("names the guns where they stand, and the people looking aft when most have gone below", () => {
    const w = atQuarters();
    expect(whereOf(ours(w), ["upper-12", "upper-13"])).toBe("the after guns");
    expect(whereOf(ours(w), ["upper-1", "quarterdeck-2"])).toBe("the forward guns and the quarterdeck guns");
    expect(nerveWords("flagging", "the after guns", false)).toBe("The men at the after guns are flagging, sir: they're slow in serving them.");
    expect(nerveWords("breaking", "the sail trimmers", false)).toBe("The waist is thinning, sir: men going below!");
    expect(nerveWords("broken", "the after guns", true)).toMatch(/^They're running below, sir! The after guns are silent\. The people are looking aft/);
  });

  it("is told as our people flag, with the game's own event", () => {
    const w = atQuarters(), { crew } = crewAndGun(w);
    wear(w, crew.id);
    const events = stepWorld(w);
    const told = events.find((e) => e.type === "NerveChanged")?.data;
    expect(told).toMatchObject({ state: "flagging" });
    expect(told!.groups).toContain(crew.id);
    expect(told!.where).toMatch(/the after guns/);
  });
});

describe("whose nerve (K2)", () => {
  it("ours, and another ship's only once her company is set (K4 sets the French crews')", () => {
    const w = atQuarters(), me = ours(w).ship;
    const her = addVessel(w, { id: "circe", cls: APOLLO, name: "Circe", preset: "bare poles", heading: 90, speedKn: 0, x: me.x, y: me.y - 2000, weatherliness: F5_WEATHERLINESS });
    beatToQuarters(w, her);
    sail(w, 2);
    expect(her.nerve).toBeUndefined();
    her.company = companyFor(APOLLO, { quality: -2 });
    sail(w, 2);
    expect(her.nerve).toBeDefined();
  });
});

describe("how are the people, at quarters (K2)", () => {
  it("all holding, standing to their guns; then the worst first", () => {
    const w = atQuarters(), v = ours(w);
    expect(peopleAnswer(w)).toEqual(["First lieutenant: They're standing to their guns, sir."]);
    v.nerve!.groups["upper-13"] = { nerve: 0, state: "broken", since: w.t };
    v.nerve!.groups["upper-1"] = { nerve: 0.3, state: "flagging", since: w.t };
    expect(peopleAnswer(w)).toEqual(["First lieutenant: The after guns have gone below, sir. The forward guns are flagging. The rest are standing to it."]);
  });
});

describe("the god view (K2)", () => {
  it("each ship's frame carries her groups' true nerve at quarters, and nothing with nerve off", () => {
    const w = atQuarters(), { crew } = crewAndGun(w);
    wear(w, crew.id);
    sail(w, 2);
    const mine = snapshot(w).ships[0]!.nerve!;
    expect(mine.standing).toBe(0);
    expect(mine.band).toBe("ordinary");
    expect(mine.groups.find((g) => g.id === "upper-1")?.place).toBe("the forward guns");
    expect(mine.groups.find((g) => g.id === crew.id)).toMatchObject({ state: "flagging", work: 1 });
    expect(snapshot(atQuarters({ nerve: false })).ships[0]!.nerve).toBeUndefined();
  });
});

describe("a gun struck (K2)", () => {
  it("a gun dismounted with men struck shocks its own crew and no other", () => {
    const w = atQuarters(), v = ours(w), { crew, gun } = crewAndGun(w);
    gunStruckShock(w, v, [gun.id]);
    expect(v.nerve!.shocks.map((s) => s.kind)).toEqual(["gun-struck"]);
    expect(v.nerve!.groups[crew.id]!.jolts?.length).toBe(1);
    expect(Object.entries(v.nerve!.groups).filter(([id, g]) => id !== crew.id && g.jolts?.length)).toEqual([]);
  });
});

describe("the odds at a shock (K2)", () => {
  it("rise as nerve falls, never at full nerve, and a raw crew is likelier to break than a seasoned one at the same nerve", () => {
    const par = { quality: 0, confidence: 0, belief: 0 };
    expect(shockOdds("raked", 1, par)).toBe(0);
    expect(shockOdds("gun-struck", 1, par)).toBe(0);
    expect(shockOdds("raked", 0.3, par)).toBeGreaterThan(shockOdds("raked", 0.6, par));
    expect(shockOdds("raked", 0.4, { ...par, quality: -2 })).toBeGreaterThan(shockOdds("raked", 0.4, par));
    expect(shockOdds("raked", 0.4, { ...par, quality: 2 })).toBeLessThan(shockOdds("raked", 0.4, par));
  });
});

describe("the shock breaks them, not the dead (the coordinator's direction after ce's measure, 2026-12-19)", () => {
  it("the wear saturates: it flags at the same losses as before, and never runs to nothing however many fall", () => {
    expect(wearCurve(0)).toBe(0);
    expect(wearCurve(0.55)).toBeCloseTo(1 - FLAGGING, 2);
    expect(wearCurve(1)).toBeLessThan(0.75);
    expect(wearCurve(4)).toBeLessThan(0.95);
    expect(wearCurve(2)).toBeGreaterThan(wearCurve(1));
    // A poor crew with half its own men down and a fifth of the ship's: worn deep, still not at nothing.
    const w = atQuarters({ quality: -2 }), v = ours(w), { crew } = crewAndGun(w);
    strike(w, crew.id, Math.floor(crew.men / 2));
    strike(w, "marines", Math.round(v.cls.complement / 5));
    sail(w, 2);
    expect(nerveNow(w, v, crew.id)).toBeGreaterThan(0.05);
  });

  it("the research's shocks can break a crew still fresh, a raw one likelier; gunfire breaks only a worn one", () => {
    const par = { quality: 0, confidence: 0, belief: 0 }, poor = { ...par, quality: -2 };
    for (const kind of ["captain-down", "officers-down", "boarded", "board-ordered", "fire", "gun-burst"] as const) {
      expect(shockOdds(kind, 1, par)).toBeGreaterThan(0);
      expect(shockOdds(kind, 1, poor)).toBeGreaterThan(shockOdds(kind, 1, par));
      // Weighted much less by the wear than (1 - nerve) squared was: worn out, not many times likelier than fresh.
      expect(shockOdds(kind, 0.1, par) / shockOdds(kind, 1, par)).toBeLessThan(4);
    }
  });

  it("a gun crew with too few men left to work its gun is not rolled for at a shock", () => {
    const w = atQuarters({ quality: -3 }), v = ours(w), { crew } = crewAndGun(w);
    strike(w, crew.id, crew.men - Math.ceil(crew.men / 2) + 1);
    sail(w, 2);
    for (let i = 0; i < 30; i++) expect(nerveShock(w, v, "boarded", { by: "foe" })).not.toContain(crew.id);
  });
});

describe("boarding (K2)", () => {
  it("laid aboard is a shock to every group, once for each vessel boarding her", () => {
    const w = atQuarters(), v = ours(w);
    boardedShock(w, v, "vigilante");
    boardedShock(w, v, "vigilante");
    boardedShock(w, v, "furet");
    expect(v.nerve!.shocks.map((s) => `${s.kind}:${s.by}`)).toEqual(["boarded:vigilante", "boarded:furet"]);
    // Two shocks' jolts each, and one of contagion from every other group that broke at them (a fresh crew may now).
    const broke = Object.entries(v.nerve!.groups).filter(([, g]) => g.state === "breaking").map(([id]) => id);
    for (const [id, g] of Object.entries(v.nerve!.groups)) expect(g.jolts?.length).toBe(2 + broke.filter((x) => x !== id).length);
  });

  it("people broken and gone below buy no time against the boarders, and those standing buy it all", () => {
    const w = atQuarters(), v = ours(w);
    repelBoarders(w, v);
    const ready = w.t + REPEL_READY_S;
    expect(takenAfter(v, 60, ready)).toBe(60 * REPEL_FACTOR);
    for (const g of Object.values(v.nerve!.groups)) g.state = "broken";
    expect(takenAfter(v, 60, ready)).toBe(60);
  });

  it("boarders ordered away: a shock, and with most of the people broken none will follow", () => {
    const w = atQuarters(), v = ours(w);
    expect(boardOrdered(w, v)).toBe(true);
    expect(v.nerve!.shocks.map((s) => s.kind)).toEqual(["board-ordered"]);
    for (const g of Object.values(v.nerve!.groups)) g.state = "broken";
    expect(boardOrdered(w, v)).toBe(false);
    const off = atQuarters({ nerve: false });
    expect(boardOrdered(off, ours(off))).toBe(true);
  });
});

describe("the words, from the playtest (K2 mends, 2026-12-19)", () => {
  it("say each kind of group in its own words: guns served, the marines giving way, the braces short-handed", () => {
    expect(nerveWords("flagging", "", false, { places: ["the forward guns", "the marines"] }))
      .toBe("The men at the forward guns are flagging, sir: they're slow in serving them. The marines are flagging too.");
    expect(nerveWords("breaking", "", false, { places: ["the marines", "the sail trimmers"] }))
      .toBe("The marines are giving way, sir! The waist is thinning: men going below!");
    expect(nerveWords("breaking", "", false, { places: ["the guns in the waist"], again: true })).toBe("More men leaving the guns in the waist for the hatchways, sir!");
    expect(nerveWords("broken", "", false, { places: ["the sail trimmers"] })).toBe("The sail trimmers have gone below, sir: the braces are short-handed.");
    expect(nerveWords("broken", "", false, { places: ["the forward guns"], again: true })).toBe("They're running below, sir! More of the forward guns are silent.");
  });

  it("a place told flagging is not told flagging again; a second break there is told as more men", () => {
    const w = atQuarters(), v = ours(w), g = v.nerve!.groups;
    const run = (n: number) => { const out: GameEvent[] = []; for (let k = 0; k < n; k++) out.push(...stepWorld(w)); return out.filter((e) => e.type === "NerveChanged"); };
    strike(w, "marines", 30); strike(w, "upper-1", 3);
    const first = run(2).filter((e) => e.data!.state === "flagging");
    expect(first.some((e) => (e.data!.places as string[]).includes("the forward guns"))).toBe(true);
    strike(w, "upper-2", 3);
    const second = run(2).filter((e) => e.data!.state === "flagging");
    expect(second.some((e) => (e.data!.places as string[]).includes("the forward guns"))).toBe(false);
    g["upper-1"]!.state = "breaking"; g["upper-1"]!.since = w.t;
    expect(run(1).find((e) => e.data!.state === "breaking")?.data!.again).toBe(false);
    g["upper-2"]!.state = "breaking"; g["upper-2"]!.since = w.t;
    expect(run(1).find((e) => e.data!.state === "breaking")?.data!.again).toBe(true);
  });

  it("'how are the people?' names each place once, by its worst, and the rest only when some stand", () => {
    const w = atQuarters(), v = ours(w), g = v.nerve!.groups;
    g["upper-1"]!.state = "broken"; g["upper-2"]!.state = "flagging"; g["upper-12"]!.state = "flagging";
    expect(atQuartersWords(w, v)).toBe("The forward guns have gone below, sir. The after guns are flagging. The rest are standing to it.");
    g["upper-3"]!.state = "breaking";
    expect(atQuartersWords(w, v)).toMatch(/^The forward guns have gone below, sir\./);
    for (const x of Object.values(g)) x.state = "flagging";
    expect(atQuartersWords(w, v)).toBe("They're all flagging, sir, at every quarter.");
    for (const x of Object.values(g)) x.state = "broken";
    expect(atQuartersWords(w, v)).toMatch(/^Every quarter has gone below, sir/);
  });

  it("after the retreat, the people's answer is of the company again, and boarders ordered away stir with nerve off", () => {
    const w = atQuarters(), v = ours(w);
    delete v.quarters;
    expect(peopleAnswer(w).join(" ")).toMatch(/company/);
    w.nerve = undefined;
    for (const x of Object.values(v.nerve!.groups)) x.state = "broken";
    expect(boardOrdered(w, v)).toBe(true);
  });
});

describe("victory and rest, and the braces (the coordinator's defaults after the playtest, 2026-12-19)", () => {
  it("an enemy beaten lifts every group, and the broken rally", () => {
    const w = atQuarters(), v = ours(w);
    const foe = addVessel(w, { id: "foe", cls: APOLLO, name: "Foe", preset: "bare poles", heading: 90, speedKn: 0, x: v.ship.x, y: v.ship.y - 2000, weatherliness: F5_WEATHERLINESS });
    stepWorld(w);
    v.nerve!.groups["upper-1"]!.state = "broken";
    v.nerve!.groups["upper-1"]!.told = "broken";
    rulingsOf(foe).beaten = { t: w.t, why: "men" };
    const events = stepWorld(w).filter((e) => e.type === "NerveChanged");
    expect(v.nerve!.groups["upper-1"]!.state).not.toBe("broken");
    expect(events.some((e) => e.data!.state === "rallied")).toBe(true);
    expect(v.nerve!.groups["upper-2"]!.lifts?.[0]?.amount).toBe(VICTORY_LIFT);
  });

  it("out of action an hour, the strain of her losses passes off, and the flagging steady", () => {
    const w = atQuarters(), v = ours(w), { crew } = crewAndGun(w);
    wear(w, crew.id);
    stepWorld(w); stepWorld(w);
    expect(v.nerve!.groups[crew.id]!.state).toBe("flagging");
    v.felt!.at = w.t - DISENGAGED_S - RECOVER_S;
    stepWorld(w);
    expect(v.nerve!.groups[crew.id]!.state).toBe("holding");
  });

  it("flagging trimmers slow the braces as flagging gunners slow the guns; the marines' flagging is not told", () => {
    const w = atQuarters(), v = ours(w);
    stepWorld(w);
    expect(v.ship.crew.hands).toBeUndefined();
    v.nerve!.groups["sail-trimmers"]!.state = "flagging";
    v.nerve!.groups["marines"]!.state = "flagging";
    const events = stepWorld(w).filter((e) => e.type === "NerveChanged");
    expect(v.ship.crew.hands).toBeCloseTo(FLAG_SKILL);
    expect(events.some((e) => (e.data!.places as string[]).includes("the marines"))).toBe(false);
  });
});

describe("T139 part 1: a crew of ours that broke is remembered after the action, once", () => {
  it("broken, the group and its place are kept in world.ran, once", () => {
    const w = atQuarters(), v = ours(w), { crew } = crewAndGun(w);
    wear(w, crew.id);
    sail(w, 2);
    for (let i = 0; i < 30 && groupsAtQuarters(w, v).find((x) => x.id === crew.id)!.state === "flagging"; i++) { nerveShock(w, v, "captain-down"); sail(w, 1); }
    expect(w.ran).toBeUndefined(); // breaking is not yet run
    sail(w, BREAKING_S + 2);
    expect(groupsAtQuarters(w, v).find((x) => x.id === crew.id)!.state).toBe("broken");
    // The shocks break others too: each broken group is kept, with its place, once.
    expect(w.ran).toContainEqual({ group: crew.id, where: whereOf(v, [crew.id]), t: expect.any(Number) });
    const n = w.ran!.length;
    expect(new Set(w.ran!.map((r) => r.group)).size).toBe(n);
    sail(w, 30);
    expect(w.ran!.length).toBeGreaterThanOrEqual(n);
    expect(new Set(w.ran!.map((r) => r.group)).size).toBe(w.ran!.length);
  });
});

describe("T139 part 5 (the user, 2026-12-20): the strain passes off when she is disengaged, not only out of action", () => {
  /** Flagging, the last man struck long since: only the guns fired about her can hold the strain. */
  const worn = () => {
    const w = atQuarters(), v = ours(w), { crew } = crewAndGun(w);
    wear(w, crew.id);
    stepWorld(w); stepWorld(w);
    expect(v.nerve!.groups[crew.id]!.state).toBe("flagging");
    v.felt!.at = w.t - DISENGAGED_S - RECOVER_S;
    return { w, v, crew };
  };
  const foe = (w: World, off: number) => addVessel(w, { id: "foe", cls: APOLLO, name: "Foe", preset: "bare poles", heading: 90, speedKn: 0, x: ours(w).ship.x, y: ours(w).ship.y - off, weatherliness: F5_WEATHERLINESS });

  it("disengaged: no gun of any ship within five cables fired these two minutes, and the strain passes off", () => {
    expect([DISENGAGED_S, DISENGAGED_RANGE]).toEqual([120, 5 * CABLE]);
    const { w, v, crew } = worn();
    const far = foe(w, 6 * CABLE);
    ensureGuns(far).lastFired = w.t; // beyond five cables: no matter
    stepWorld(w);
    expect(v.nerve!.groups[crew.id]!.state).toBe("holding");
  });

  it("a gun fired within five cables, hers or ours, holds it: the rest begins two minutes after the last", () => {
    for (const whose of ["hers", "ours"] as const) {
      const { w, v, crew } = worn();
      const near = foe(w, 4 * CABLE);
      ensureGuns(whose === "hers" ? near : v).lastFired = w.t;
      stepWorld(w);
      expect(v.nerve!.groups[crew.id]!.state, whose).toBe("flagging");
      expect(v.felt!.at, whose).toBeGreaterThan(w.t - 1);
    }
  });
});
