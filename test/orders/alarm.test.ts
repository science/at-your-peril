/**
 * The alarm along the coast (docs/design/the-week.md, model 4; WK4): the signal posts on the headlands of the bay
 * of Saint-Brieuc pass the alarm from one to the next, by smoke and flags by day, by fire by night, by bells and a
 * mounted messenger in thick weather; a battery whose district's post has it is alarmed from along the coast.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createWorld, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { alarmReached, createAlarm, giveAlarm, postOf, POST_DISTRICT, stepAlarm } from "../../src/orders/alarm.ts";
import { ours } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { raiseAlarm } from "../../src/orders/battery-commander.ts";
import { placeBattery, type Battery } from "../../src/orders/battery.ts";
import { F5_WEATHERLINESS } from "./support.ts";

const DAY = Date.UTC(1796, 10, 30, 8, 10), NIGHT = Date.UTC(1796, 10, 30, 20, 10);

/** A world in the bay, a ship far out to sea, the coast's posts in it and no coast grid. */
function bay(epoch: number): World {
  const w = createWorld({
    cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 270, kn: 8.5 }, seed: 1,
    weatherliness: F5_WEATHERLINESS, origin: { lat: 49.2, lon: -2.6 }, epoch,
  });
  w.alarm = createAlarm(w);
  return w;
}

/** A battery of one gun far inland of the ship, in a district. */
function battery(w: World, id: string, district: string): Battery {
  return placeBattery(w, { id, name: id, x: 0, y: -60_000, platform: 30, facing: 0, arc: 60, works: "earthwork", guns: [{ id: "g1", kind: "french-long-24", along: 0 }], gunners: 11, district });
}

/** Steps the world up to `seconds`, collecting its events; stops early once `done` holds. */
function run(w: World, seconds: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < seconds * 2 && !done(all); i++) all.push(...stepWorld(w));
  return all;
}

const alarmed = (w: World, id: string) => postOf(w, id)!.alarmedAt;

describe("the coast's signal posts", () => {
  it("are seven, west to east round the bay, each with its district and its neighbours either side", () => {
    const w = bay(DAY);
    expect(w.alarm!.posts.map((p) => p.id)).toEqual(["brehat", "plouezec", "saint-quay", "roselier", "cap-erquy", "frehel", "saint-cast"]);
    expect(postOf(w, "cap-erquy")).toMatchObject({ district: "erquy", neighbours: ["roselier", "frehel"] });
    expect(postOf(w, "brehat")!.neighbours).toEqual(["plouezec"]);
    expect(POST_DISTRICT.plouezec).toBe("saint-quay");
  });
});

describe("the alarm passed along the coast", () => {
  it("by day goes by smoke and flags, ten to twenty-five minutes a hop, both ways from where it was given", () => {
    const w = bay(DAY);
    const given = giveAlarm(w, "cap-erquy");
    expect(given).toMatchObject({ type: "PostAlarmed", data: { post: "cap-erquy", by: "smoke" } });
    const es = run(w, 3600, () => alarmed(w, "roselier") !== undefined && alarmed(w, "frehel") !== undefined);
    for (const id of ["roselier", "frehel"]) {
      const hop = (alarmed(w, id)! - alarmed(w, "cap-erquy")!) / 60;
      expect(hop).toBeGreaterThanOrEqual(10);
      expect(hop).toBeLessThanOrEqual(25);
      expect(postOf(w, id)!.by).toBe("smoke");
    }
    expect(es.filter((e) => e.type === "PostAlarmed").map((e) => e.data?.post).sort()).toEqual(["frehel", "roselier"]);
  });

  it("by night goes by fire, twenty to forty-five minutes a hop", () => {
    const w = bay(NIGHT);
    giveAlarm(w, "cap-erquy");
    run(w, 3600, () => alarmed(w, "frehel") !== undefined);
    const hop = (alarmed(w, "frehel")! - alarmed(w, "cap-erquy")!) / 60;
    expect(hop).toBeGreaterThanOrEqual(20);
    expect(hop).toBeLessThanOrEqual(45);
    expect(postOf(w, "frehel")!.by).toBe("fire");
  });

  it("in thick weather goes by bells and a mounted messenger, an hour for each ten kilometres", () => {
    const w = bay(DAY);
    w.visibility = { clear: 500 };
    giveAlarm(w, "cap-erquy");
    const a = postOf(w, "cap-erquy")!, b = postOf(w, "frehel")!;
    const km = Math.hypot(a.x - b.x, a.y - b.y) / 1000;
    run(w, 4 * 3600, () => alarmed(w, "frehel") !== undefined);
    expect((alarmed(w, "frehel")! - a.alarmedAt!) / 3600).toBeCloseTo(km / 10, 1);
    expect(b.by).toBe("bells");
  });

  it("is given once: a post alarmed again passes nothing more", () => {
    const w = bay(DAY);
    giveAlarm(w, "frehel");
    expect(giveAlarm(w, "frehel")).toBeNull();
    const es = run(w, 2 * 3600);
    const told = es.filter((e) => e.type === "PostAlarmed").map((e) => e.data?.post);
    expect(new Set(told).size).toBe(told.length);
  });

  it("reaches a battery two posts away in under an hour by day", () => {
    const w = bay(DAY);
    const latte = battery(w, "la-latte", "frehel");
    giveAlarm(w, "roselier");
    expect(alarmReached(w, latte)).toBe(false);
    run(w, 3600, () => alarmReached(w, latte));
    expect(alarmReached(w, latte)).toBe(true);
    expect(w.t).toBeLessThan(3600);
  });

  it("is given at a battery's district post when its commander is alarmed by what he sees, but not by the coast's word", () => {
    const w = bay(DAY);
    stepAlarm(w, [raiseAlarm(w, battery(w, "erquy", "erquy"), "ship")]);
    expect(alarmed(w, "cap-erquy")).toBe(w.t);
    const v = bay(DAY);
    stepAlarm(v, [raiseAlarm(v, battery(v, "erquy", "erquy"), "coast")]);
    expect(alarmed(v, "cap-erquy")).toBeUndefined();
  });

  it("changes nothing in a world with no posts", () => {
    const w = bay(DAY);
    delete w.alarm;
    expect(stepAlarm(w, [])).toEqual([]);
  });
});

describe("the alarm seen from our deck (WK4, second part)", () => {
  /** The ship three miles off the Cap d'Erquy, the post alarmed. */
  function offTheCape(epoch: number): World {
    const w = bay(epoch), cape = postOf(w, "cap-erquy")!;
    Object.assign(ours(w).ship, { x: cape.x, y: cape.y + 3 * 1852 });
    giveAlarm(w, "cap-erquy");
    return w;
  }
  const seen = (es: GameEvent[]) => es.filter((e) => e.type === "AlarmSeen");

  it("by day is smoke on the headland, reported once by the officer of the watch", () => {
    const w = offTheCape(DAY);
    const es = seen(run(w, 120));
    expect(es).toHaveLength(1);
    expect(es[0]!.data).toMatchObject({ post: "cap-erquy", by: "smoke" });
    expect(describeEvent(es[0]!, w)).toMatch(/^Officer of the watch: Smoke on the Cap d'Erquy, sir\. They've seen us\./);
  });

  it("by night is a fire on it", () => {
    const w = offTheCape(NIGHT);
    const es = seen(run(w, 120));
    expect(es).toHaveLength(1);
    expect(describeEvent(es[0]!, w)).toMatch(/A fire on the Cap d'Erquy, sir: their signal post\. They've seen us\./);
  });

  it("is not seen from far out to sea, nor when the word goes by bells in thick weather", () => {
    const far = bay(DAY);
    giveAlarm(far, "cap-erquy");
    expect(seen(run(far, 120))).toEqual([]);
    const thick = bay(DAY);
    thick.visibility = { clear: 500 };
    const cape = postOf(thick, "cap-erquy")!;
    Object.assign(ours(thick).ship, { x: cape.x, y: cape.y + 3 * 1852 });
    giveAlarm(thick, "cap-erquy");
    expect(seen(run(thick, 120))).toEqual([]);
  });
});
