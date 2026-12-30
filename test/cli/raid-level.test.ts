/**
 * The raid's level on the real bay (batteries.md, model 10; BA9b): the three batteries of Smith's letter on the Cap
 * d'Erquy, the landing places, the ship four miles off, by day and by night; and what T88 reads of it, raidResult.
 */
import { describe, expect, it } from "vitest";
import { letGo, tackleOf } from "../../src/orders/anchors.ts";
import { ERQUY, MARINES_LENT, raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { happened } from "../../src/exercise/career-log.ts";
import { LENT_MARINES } from "../../src/exercise/interlude.ts";
import { giveAlarm } from "../../src/orders/alarm.ts";
import { batteryBears, batteryOf } from "../../src/orders/battery.ts";
import { isBeach } from "../../src/coast/beach.ts";
import { chartedDepth } from "../../src/coast/coast.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { carryOn } from "../../src/orders/raid-council.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { councilFlaws, councilOptions, openCouncil } from "../../src/orders/raid-council.ts";
import { boatCarries, raidResult } from "../../src/orders/raid-ashore.ts";
import { placeOf } from "../../src/orders/landing.ts";
import { clockTime } from "../../src/present/text.ts";
import { raidLetter } from "../../src/present/raid-words.ts";

const day = raidLevel(1);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe("the raid's level (BA9b)", () => {
  it("has the battery on the cape on the heights, with its furnace, and the gun on the point exposed", () => {
    const cape = batteryOf(day, ERQUY)!, town = batteryOf(day, "erquy-town")!, point = batteryOf(day, "erquy-point")!;
    expect(cape.guns).toHaveLength(2);
    expect(cape.furnace).toBeDefined();
    expect(cape.platform - 12.7).toBeGreaterThan(40); // above high water
    expect(town.platform - 12.7).toBeGreaterThan(40);
    expect(point.works).toBe("none");
    expect(point.platform - 12.7).toBeGreaterThan(15);
    for (const b of [cape, town, point]) expect(b.district).toBe("erquy");
  });

  it("lies four miles north of the cape in open water, hove to, at one in the afternoon", () => {
    const me = ours(day);
    expect(dist(me.ship, batteryOf(day, ERQUY)!) / 1852).toBeCloseTo(4, 0);
    expect(chartedDepth(day, me.ship)).toBeGreaterThan(15);
    expect(clockTime(day.t)).toBe("13:00");
    expect(day.sky?.dark ?? false).toBe(false);
  });

  it("has two beaches: the cove under the town battery's gun, the strand out of every arc", () => {
    const cove = placeOf(day, "cove")!, strand = placeOf(day, "strand")!;
    expect(isBeach(day, cove)).toBe(true);
    expect(isBeach(day, strand)).toBe(true);
    expect(batteryBears(batteryOf(day, "erquy-town")!, cove)).toBe(true);
    for (const b of day.batteries!) expect(batteryBears(b, strand) && dist(b, strand) < 2800).toBe(false);
  });

  it("the council takes the cove first, which a gun bears on; and of the strand the second lieutenant says that it is a long climb", () => {
    const w = raidLevel(1);
    w.raidGround!.regard = { "second-lieutenant": 0 };
    expect(openCouncil(w, {}).ok).toBe(true);
    expect(w.council!.plan.place).toBe("cove");
    expect(councilFlaws(w).map((f) => f.flaw)).toContain("boats-in-arc");
    w.council!.plan.place = "strand";
    expect(councilFlaws(w).map((f) => f.flaw)).toContain("long-climb");
  });

  it("by night it is dark at six in the evening, in November", () => {
    const w = raidLevel(1, { night: true });
    expect(clockTime(w.t)).toBe("18:00");
    stepWorld(w);
    expect(w.sky!.dark).toBe(true);
    const d = raidLevel(1);
    stepWorld(d);
    expect(d.sky!.dark).toBe(false);
  });

  it("raidResult: none before a party is sent", () => {
    expect(raidResult(day)).toBeNull();
  });

  it("standing out of the bay with nobody sent, he is asked first, and has time to stand in again; 'next' does not run past it", () => {
    const w = raidLevel(1, { night: true, wind: { from: 236, kn: 11 } }), s = createSession(w, { autoPause: "normal" });
    execute(s, "darken ship"); execute(s, "steer north by west");
    let said = "";
    for (let i = 0; i < 30 && !/leave the battery be/.test(said); i++) said = [...execute(s, "next 20"), ...tick(s, 1500)].join(" ").replace(/\s+/g, " ");
    expect(said).toMatch(/We're standing out of the bay, sir, and we've landed nobody\. The cove under the cape bears .*\(make for the cove; or stand out to sea\)/);
    expect(w.raidLevel!.ended).toBeUndefined();
    execute(s, "make for the cove");
    expect(ours(w).order?.spec.kind).toBe("make-for");
    tick(s, 1500);
    expect(w.raidLevel!.ended).toBeUndefined();
    expect(w.raidLevel!.out).toBeUndefined();
  });

  it("ends when she leaves the bay with no party out: the letter says the batteries were not attempted", () => {
    const w = raidLevel(1);
    const s = createSession(w, { autoPause: false });
    execute(s, "go");
    ours(w).ship.y += 3 * 1852;
    w.raidLevel!.out = w.t - 3600; // told of it an hour since
    const said = tick(s, 2).join("\n");
    expect(w.raidLevel!.ended).toBe("left");
    expect(said).toMatch(/Your letter to the admiral:/);
    expect(said).toMatch(/His Majesty's Sloop Albatross, off the Cap d'Erquy, 17 March 1796\./);
    expect(said).toMatch(/I did not judge it prudent to attempt them/);
    expect(said).toMatch(/\(The raid is over: the sloop has left the bay\. Quit to leave it\.\)/);
  });

  it("a party sent by day: the raid runs to its end, raidResult and the letter agree with it", () => {
    const w = raidLevel(2);
    w.officers.enabled = false;
    // At anchor in deep water a mile off the cove, as her captain would lie while his boat is away (T178 part 1; hove to
    // at six points she forereaches onto the drying bank).
    const cove = placeOf(w, "cove")!;
    ours(w).ship.x = cove.x - 1200;
    ours(w).ship.y = cove.y - 775;
    const bower = tackleOf(ours(w))[0]!;
    bower.bent = true;
    expect(letGo(w, ours(w), bower.id, 150).ok).toBe(true);
    if (!hoistOut(w).ok) throw new Error("no boat");
    for (let i = 0; i < 3600 && ours(w).boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
    expect(openCouncil(w, {}).ok).toBe(true);
    w.council!.plan.place = "cove";
    expect(carryOn(w).ok).toBe(true);
    const types: string[] = [];
    let errands = 0, waited = false;
    for (let i = 0; i < 4 * 7200 && !w.raidLevel!.ended; i++) {
      types.push(...stepWorld(w).map((e) => e.type));
      const l = w.landingsDue?.[0]?.landing ?? w.ships.map((v) => boatOfficerOf(v)?.landing).find(Boolean);
      if (l && l.how === "take-off") errands++;
      if (l?.wait) waited = true;
    }
    // One errand (NB11): she lands them, lies off, and brings them off when they come down.
    expect(waited).toBe(true);
    expect(errands).toBe(0);
    expect(types).toContain("BoatRunningIn");
    expect(w.raidLevel!.ended).toBe("back");
    expect(types).toContain("RaidReported");
    expect(types).toContain("RaidEnded");
    const r = raidResult(w)!;
    expect(r.battery).toBe(ERQUY);
    // Seen (T88's attention): by day the assault is always heard. Nothing heard, nothing alarmed: not seen.
    expect(r.seen).toBe(true);
    delete w.raid!.discovered;
    delete w.raid!.alarmAt;
    for (const b of w.batteries!) delete b.alarm;
    expect(raidResult(w)!.seen).toBe(false);
    w.batteries![0]!.alarm = { t: 0, why: "roused" };
    expect(raidResult(w)!.seen).toBe(false);
    expect(r.killed + r.wounded).toBe(w.raid!.lost);
    expect(r.missing).toBe(0);
    expect(r.state === "standing").toBe(!w.raid!.done);
    if (r.state === "spiked") expect(r.spikedUntil).toBeGreaterThan(w.t);
    const letter = raidLetter(w).join(" ");
    expect(letter).toMatch(/the battery on the cape commanded the anchorage(?: of Erquy)?, I sent my first lieutenant with thirty seamen to land at the cove under the cape and take it from the land side\./);
  });
});

// The launch is a real boat now (T75 A8b). Until the party goes in two boats, the raid's own boat stands for the
// cutter and the launch together: naming the launch must not leave the party the launch's own 22 places.
describe("the raid's boats, with the launch a real boat", () => {
  it("the first cutter or the launch: forty places, the two boats together; a smaller boat by her length", () => {
    const w = raidLevel(1);
    expect(boatCarries(w, "first-cutter")).toBe(40);
    expect(boatCarries(w, "launch")).toBe(40);
    expect(boatCarries(w, "jolly-boat")).toBeLessThan(20);
  });
});

describe("the week's day passed in (T88: the raid from the week's mornings)", () => {
  it("roused: every battery starts alarmed, why roused; not roused, none", () => {
    const w = raidLevel(1, { roused: true });
    expect(w.batteries!.every((b) => b.alarm?.why === "roused")).toBe(true);
    expect(day.batteries!.some((b) => b.alarm)).toBe(false);
  });

  it("the day's wind and sea, else the level's own", () => {
    const w = raidLevel(1, { wind: { from: 200, kn: 20 }, waveHeight: 1.8 });
    expect(w.wind.meanDir).toBe(200);
    expect(w.wind.meanSpeed).toBeCloseTo(20 * 0.514444, 2);
    expect(w.sea.waveHeight).toBeCloseTo(1.8, 1);
    expect(day.wind.meanDir).toBe(292.5);
    expect(day.sea.waveHeight).toBeCloseTo(0.6, 1);
  });
});

describe("the marines lent from the flagship (the career's fitting)", () => {
  it("are in the raid's ground when the level is given them, and none otherwise", () => {
    expect(raidLevel(1).raidGround!.marines).toBeUndefined();
    expect(raidLevel(1, { marines: MARINES_LENT }).raidGround!.marines).toBe(MARINES_LENT);
    // A sergeant's party: a sergeant, a corporal and ten privates (ESTIMATE).
    expect(MARINES_LENT).toBe(12);
  });

  it("come from the career's fittings: the admiral's sergeant's party if he lent it", () => {
    const c = newCareer("Test");
    expect(raidOptionsFor(c, { night: true })).toEqual({ night: true });
    c.fittings.push(LENT_MARINES);
    expect(raidOptionsFor(c, { night: true })).toEqual({ night: true, marines: MARINES_LENT });
  });

  it("their sergeant lost on an earlier raid, those who are left come, and he is not offered to lead them", () => {
    const c = newCareer("Test");
    c.fittings.push(LENT_MARINES);
    happened(c, { when: "a-particular-service", kind: "men-lost-ashore", who: ["sergeant"], facts: { marines: 2 } });
    const opts = raidOptionsFor(c, {});
    expect(opts).toEqual({ marines: MARINES_LENT - 3, sergeantLost: true });
    const w = raidLevel(1, opts);
    openCouncil(w);
    expect(councilOptions(w, "leader")).toEqual(["first-lieutenant", "second-lieutenant"]);
  });

  it("go with the party at the council, and the sergeant may lead it", () => {
    const w = raidLevel(1, { marines: MARINES_LENT });
    expect(openCouncil(w)).toEqual({ ok: true });
    expect(w.council!.plan.marines).toBe(MARINES_LENT);
  });
});

describe("the coast's alarm at Erquy (T88's signal posts)", () => {
  it("the post on the cape alarmed, every battery of Erquy's district takes it from the coast and mans its guns", () => {
    const w = raidLevel(1);
    expect(w.alarm).toBeDefined();
    expect(w.batteries!.every((b) => !b.alarm)).toBe(true);
    giveAlarm(w, "cap-erquy");
    stepWorld(w);
    for (const b of w.batteries!) expect(b.alarm?.why, b.id).toBe("coast");
  });
});

describe("the strand among the orders' places (J6's UAT: 'where is the strand below the town?' was not understood)", () => {
  it("is asked after and answered by the master from his reckoning, as the cove is", async () => {
    const { createSession, execute } = await import("../../src/cli/session.ts");
    const s = createSession(raidLevel(3), { autoPause: "off" });
    expect(execute(s, "where is the strand below the town?")).toEqual([expect.stringMatching(/^Master: The strand below the town bears [a-z -]+, [0-9.]+ miles, by account, sir\./)]);
    expect(execute(s, "where is the strand?")[0]).toMatch(/^Master: The strand below the town bears/);
  });
});
