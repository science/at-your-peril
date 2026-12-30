/**
 * Erquy when the coast has been warned (docs/design/batteries.md, "A coast that was warned, played"): what they have made ready is there to be
 * seen and spoken of, and it is that which makes the raid the harder, and no factor on the dice.
 */
import { describe, expect, it } from "vitest";
import { raidDayOf, raidLevel, raidOptionsFor, ROUSED_AT } from "../../src/cli/raid-level.ts";
import { leftOf, REST } from "../../src/exercise/week-attention.ts";
import { raidPlayed } from "../../src/exercise/week-day.ts";
import { createWeek, type DayLog } from "../../src/exercise/week.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { batteryOf } from "../../src/orders/battery.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { partyOf, placeOf } from "../../src/orders/landing.ts";
import { carryOn, openCouncil, planSituation } from "../../src/orders/raid-council.ts";
import { marchFor, RAIDERS, recallRaid, stepRaid } from "../../src/orders/raid-ashore.ts";
import { discoveryChance } from "../../src/orders/raid.ts";
import { picketSees } from "../../src/orders/raid-warned.ts";
import { Rng } from "../../src/core/rng.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { councilLines, raidReportWords } from "../../src/present/raid-words.ts";
import { describeEvent } from "../../src/present/text.ts";
import { eventSpeaker } from "../../src/present/speaker.ts";

const NM = 1852;
/** Off the strand, the cutter alongside. */
function lying(opts: Parameters<typeof raidLevel>[1], miles = 1): World {
  const w = raidLevel(2, opts), me = ours(w), p = placeOf(w, "strand")!, out = (p.seaward! * Math.PI) / 180;
  Object.assign(me.ship, { x: p.x + miles * NM * Math.sin(out), y: p.y + miles * NM * Math.cos(out), u: 0, v: 0 });
  delete w.reckoned;
  hoistOut(w, "first-cutter");
  for (let i = 0; i < 3600 && me.boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
  return w;
}
/** The party put ashore at once at the place. */
function ashore(w: World, place: string) {
  openCouncil(w);
  w.council!.plan.place = place;
  carryOn(w);
  Object.assign(partyOf(w, RAIDERS)!, { where: "ashore", place });
  return stepRaid(w);
}

describe("Erquy warned (the raid played by hand)", () => {
  it("the guard at the battery is doubled and keeps awake, and the soldiers of the village are nearer to hand", () => {
    const quiet = raidLevel(1), warned = raidLevel(1, { warned: true });
    openCouncil(quiet); openCouncil(warned);
    const q = planSituation(quiet, quiet.council!.plan), w = planSituation(warned, { ...warned.council!.plan, place: quiet.council!.plan.place });
    expect(w.guard).toBe(2 * q.guard);
    expect(w.marchS).toBeLessThan(q.marchS);
    expect(marchFor(warned.raidGround!, "cove")).toBeLessThan(marchFor(quiet.raidGround!, "cove"));
    expect(discoveryChance(warned.council!.plan, w, false)).toBeGreaterThan(discoveryChance(warned.council!.plan, q, false));
    // It is not alarmed: nobody has seen her, and its gunners are not at their guns.
    expect(w.alarmed).toBe(false);
    expect(batteryOf(warned, "erquy")!.gunners).toBe(batteryOf(quiet, "erquy")!.gunners);
  });

  it("a coast that was not warned is the ground that it was", () => {
    expect(raidLevel(1, {}).raidGround).not.toHaveProperty("warned");
  });

  it("the first lieutenant proposes the place that has no picket on it, and says what they have made ready before the party goes", () => {
    const w = raidLevel(1, { warned: true });
    openCouncil(w);
    expect(w.council!.plan.place).toBe("cove");
    const said = councilLines(w).join("\n");
    expect(said).toMatch(/They've been warned, sir\. .*forty-four men/);
    expect(said).toMatch(/picket .* on the strand/);
    expect(said).toMatch(/I shan't stand and fight it out under that bank/);
    // One guard, whoever counts it.
    expect(said).toMatch(/few against a guard of forty-four/);
    w.council!.plan.place = "strand";
    expect(councilLines(w).join("\n")).toMatch(/I'd land them at the cove/);
    const quiet = raidLevel(1); openCouncil(quiet);
    expect(councilLines(quiet).join("\n")).not.toMatch(/warned|picket/);
  });

  it("a party landed on the strand by day is fired on by the picket as it lands, the alarm is given, and the picket is one with the guard", () => {
    const w = lying({ warned: true });
    // His die falls on the common side of nineteen in twenty.
    w.umpires = { raid: new Rng(3) };
    const seen = ashore(w, "strand").find((e) => e.type === "RaidDiscovered")!;
    expect(seen.data).toMatchObject({ picket: true, place: "the strand below the town" });
    expect(describeEvent(seen, w)).toMatch(/: Musket shots on the strand below the town, sir!/);
    expect(w.raid!.alarmAt).toBe(w.t);
    expect(batteryOf(w, "erquy")!.alarm).toBeDefined();
    expect(w.raid!.picketMet).toBe(true);
    // Recalled at that word, they are down at the boats again before the village is up.
    expect(describeEvent(seen, w)).toMatch(/If you recall them now/);
    recallRaid(w);
    for (let i = 0; i < 2 * 240 && w.raid!.stage !== "beach"; i++) stepRaid(w), (w.t += 0.5);
    expect(w.raid!.stage).toBe("beach");
    expect(w.t - w.raid!.alarmAt!).toBeLessThan(marchFor(w.raidGround!, "strand"));
  });

  it("sent on up from the strand, they find the soldiers of the village there before them: they turn back, and are not thrown away against them", () => {
    const w = lying({ warned: true });
    w.umpires = { raid: new Rng(3) };
    const events = ashore(w, "strand"), step = () => { w.t += 0.5; events.push(...stepRaid(w)); };
    for (let i = 0; i < 2 * 3600 && w.raid!.stage !== "beach"; i++) step();
    const back = events.find((e) => e.type === "RaidTurnedBack")!;
    expect(w.raid!.turnedBack).toBe(true);
    expect(events.some((e) => e.type === "RaidAssault")).toBe(false);
    expect(describeEvent(back, w)).toMatch(/soldiers are up at the battery on the cape before them, sir\. Our people have turned back/);
    expect(raidReportWords({ ...back.data, turnedBack: true, picket: true, lost: 3 })).toMatch(/^We were seen as we landed, sir, and the soldiers of the village were up at the battery before us\..*stands\.$/);
  });

  it("beaten off, a party that was told of the double guard falls back at the first fire, and loses the fewer; one that was not fights it out", () => {
    const lost = (warned: boolean): number => {
      let n = 0, beaten = 0;
      const w = lying(warned ? { warned: true } : {}), was = structuredClone(w.batteries!);
      for (let seed = 1; seed <= 60; seed++) {
        Object.assign(w, { batteries: structuredClone(was), umpires: { raid: new Rng(seed), "raid:losses": new Rng(seed) } });
        delete w.raid; delete w.shoreParties; delete w.ships.find((v) => v.id === "first-cutter")!.officer; ours(w).boatRope = { vessel: "first-cutter" } as never;
        ashore(w, "cove");
        for (let i = 0; i < 2 * 1200 && !w.raid!.beats.some((b) => b.beat === "assault"); i++) { w.t += 0.5; stepRaid(w); }
        if (!w.raid!.taken) { beaten++; n += w.raid!.lost; }
      }
      return n / beaten;
    };
    expect(lost(true)).toBeLessThan(lost(false) * 0.8);
  });

  it("the picket sees boats by day almost for certain; in the dark about as often as not, and less when the first to answer the sentry are French", () => {
    const day = picketSees({ dark: false, moon: false }, false), moon = picketSees({ dark: true, moon: true }, false), dark = picketSees({ dark: true, moon: false }, false);
    expect(day).toBeGreaterThan(moon); expect(moon).toBeGreaterThan(dark);
    expect(picketSees({ dark: true, moon: false }, true)).toBeLessThan(dark);
    expect(picketSees({ dark: false, moon: false }, true)).toBe(day);
  });

  it("nobody is on the beach of the cove", () => {
    const w = lying({ warned: true });
    expect(ashore(w, "cove").map((e) => e.type)).not.toContain("RaidDiscovered");
  });

  it("the lookout reports the picket once, when the strand can be seen from the ship: by day the men, by night their fire", () => {
    for (const night of [false, true]) {
      const w = lying({ warned: true, ...(night ? { night: true } : {}) }), all = [];
      delete w.raidGround!.warned!.told;
      for (let i = 0; i < 600; i++) all.push(...stepWorld(w));
      const said = all.filter((e) => e.type === "PicketSeen");
      expect(said).toHaveLength(1);
      expect(describeEvent(said[0]!, w)).toMatch(night ? /fire on the strand/ : /Soldiers on the strand/);
      expect(eventSpeaker(said[0]!, w)).toBe("lookout");
    }
    const far = raidLevel(1, { warned: true }), heard = [];
    for (let i = 0; i < 600; i++) heard.push(...stepWorld(far));
    expect(heard.some((e) => e.type === "PicketSeen")).toBe(false);
  });

  it("the orders do not call their guard quiet", () => {
    const text = (o: Parameters<typeof raidLevel>[1]) => raidLevel(1, o).levelOrders!.lines.join(" ");
    expect(text({})).toMatch(/Their guard is quiet now/);
    expect(text({ warned: true })).not.toMatch(/guard is quiet now/);
    expect(text({ warned: true })).toMatch(/doubled/);
  });

  it("the week that was warned gives its raid a warned Erquy, kept with the day for a replay", () => {
    const c = { ...newCareer("Thomas Hale"), service: { part: "week" as const, landed: "landed" as const, week: createWeek(3, 29, { alarmed: true }) } };
    const o = raidOptionsFor(c);
    expect(o.warned).toBe(true);
    expect(raidDayOf(o)).toMatchObject({ warned: true });
    c.service.week = createWeek(3);
    expect(raidOptionsFor(c)).not.toHaveProperty("warned");
  });
});

describe("Erquy sitting up for her after another raid (the user, 2026-12-30; the-week-in-three.md, \"The feint\")", () => {
  const SINCE = { sitting: "Bréhat" };
  it("the guard is half as many again, and awake; there is no picket, the soldiers of the village are in their billets, and nobody has the alarm", () => {
    const quiet = raidLevel(1), up = raidLevel(1, SINCE);
    openCouncil(quiet); openCouncil(up);
    const q = planSituation(quiet, quiet.council!.plan), s = planSituation(up, up.council!.plan);
    expect(up.council!.plan.place).toBe(quiet.council!.plan.place);
    expect(s.guard).toBe(1.5 * q.guard); expect(s.marchS).toBe(q.marchS); expect(s.alarmed).toBe(false);
    expect(discoveryChance(up.council!.plan, s, false)).toBeCloseTo(2 * discoveryChance(up.council!.plan, q, false));
    expect(batteryOf(up, "erquy")!.gunners).toBe(batteryOf(quiet, "erquy")!.gunners);
    expect(up.raidGround).not.toHaveProperty("warned"); expect(raidLevel(1, {}).raidGround).not.toHaveProperty("sitting");
  });
  it("the first lieutenant says so before the party goes, and why, and what he means to do", () => {
    const w = raidLevel(1, SINCE); openCouncil(w);
    const said = councilLines(w).join("\n");
    expect(said).toMatch(/sitting up for us .*since we were at Bréhat/); expect(said).toMatch(/thirty-three/); expect(said).toMatch(/I shan't stand and fight it out under that bank/); expect(said).not.toMatch(/picket|warned/);
    const here = raidLevel(1, { sitting: "Erquy" }); openCouncil(here); expect(councilLines(here).join("\n")).toMatch(/since we were here last/);
  });
  it("beaten off, the party falls back at the first fire, as one does that knew what it would meet", () => {
    const lost = (o: Parameters<typeof raidLevel>[1]): number => {
      const w = lying(o); ashore(w, "cove"); w.raid!.discovered = true; w.raid!.until = w.t;
      const was = structuredClone({ raid: w.raid!, parties: w.shoreParties! }); let all = 0, n = 0;
      for (let s = 1; s <= 200; s++) { w.raid = structuredClone(was.raid); w.shoreParties = structuredClone(was.parties); w.umpires = { raid: new Rng(s) }; stepRaid(w); if (w.raid.taken === false) { all += w.raid.lost; n++; } }
      expect(n).toBeGreaterThan(50); return all / n;
    };
    expect(lost(SINCE)).toBeLessThan(0.6 * lost({}));
  });
  const c = (log: DayLog[], day = 5) => { const week = createWeek(4, 28, { three: true }); week.log = log; week.day = day; return { ...newCareer("James Darrow"), service: { part: "week" as const, week } }; };
  const raided: DayLog = { day: 1, choice: { kind: "raid", district: "brehat", battery: "brehat" }, how: "reported", outcome: "destroyed", words: "" };
  it("comes from the week: after a raid somewhere else, until she has been shown or has looked in at a third place; and is kept with the day", () => {
    const o = raidOptionsFor(c([raided])); expect(o.sitting).toBe("Bréhat"); expect(raidDayOf(o)).toMatchObject({ sitting: "Bréhat" }); expect(raidLevel(1, o).raidGround!.sitting).toEqual({ since: "Bréhat" });
    expect(raidOptionsFor(c([]))).not.toHaveProperty("sitting");
    for (const [choice, outcome] of [[{ kind: "show", district: "saint-cast" }, "seen"], [{ kind: "look", district: "saint-cast", harbour: "saint-cast" }, "looked"]] as const) expect(raidOptionsFor(c([raided, { day: 3, choice, how: "reported", outcome, words: "" }]))).not.toHaveProperty("sitting");
  });
  it("the noise of the first raid is not counted a second time there", () => {
    const at = c([raided], 2), w = at.service.week, other = leftOf("brehat", "destroyed", "erquy", 1);
    w.attention.erquy = REST + ROUSED_AT * (1 - REST) + other / 2; expect(raidOptionsFor(at).roused).toBeUndefined();
    w.log = []; expect(raidOptionsFor(at).roused).toBe(true);
  });
  it("is told of in the evening", () => {
    const w = c([raided]).service.week, r = { ended: "back" as const, state: "standing" as const, killed: 2, wounded: 3, missing: 0 };
    expect(raidPlayed(w, { kind: "raid", district: "erquy", battery: "erquy" }, r).words).toMatch(/beaten off.*sitting up for us every night since we were at Bréhat/);
  });
});
