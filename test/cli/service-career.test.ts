/**
 * Mission 2 joined into the career (mission-2-joined.md, J1 and J2; the user's direction, 2026-12-17): the landing
 * played from the career, its end written, the week opened from it, each day kept, and the mission's end.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { openCareer, flowLine, type CareerFlow } from "../../src/cli/career-flow.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute } from "../../src/cli/session.ts";
import { careerDaySeed, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { readCommandLog } from "../../src/cli/record.ts";
import { dayEpoch } from "../../src/exercise/week.ts";
import { ours } from "../../src/orders/world.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";

/** A career standing at mission 2, its scenes at Jersey played. */
function atService(dir: string): void {
  const c: Career = { ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { night: "dark", pilot: "master", berth: "cabin", nephew: "put-off", told: "some" } };
  careerStore("hale", dir).save(c);
}

function landing(dir: string) {
  const r = startLevel("landing", { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
  if ("error" in r) throw new Error(r.error);
  return r;
}

/** The week as a save of before T290 has it: three choices of two days each, and no hours. Such a save plays on so. */
function olderWeek(dir: string): void { const store = careerStore("hale", dir), c = store.load()!; delete c.service!.week!.hours; store.save(c); }

describe("mission 2 in the career", () => {
  it("begins with the landing night, played as a level of the mission", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atService(dir);
    const r = openCareer(careerStore("hale", dir));
    expect(r.lines.join(" ")).toMatch(/A PARTICULAR SERVICE/);
    expect(r.then).toEqual({ level: "landing", service: true });
  });

  it("writes the landing's end into the career, and then opens the week at its first morning", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atService(dir);
    const r = landing(dir);
    expect(r.lines.join("\n")).toMatch(/Career: .* \(the night is written to it when it ends/);
    r.session.clock.world.service!.ended = "landed";
    execute(r.session, "wait 1");
    expect(careerStore("hale", dir).load()!.service).toMatchObject({ part: "week", landed: "landed" });
    expect(r.career!.quit()).toBe("written");
    const next = openCareer(careerStore("hale", dir));
    expect(next.then).toBeUndefined();
    expect(next.lines.join(" ")).toMatch(/lies in the offing at first light/);
    expect(next.lines.join(" ")).toMatch(/Where are we to go first, sir\?/);
    olderWeek(dir);
    expect(openCareer(careerStore("hale", dir)).lines.join(" ")).toMatch(/1\. Bréhat.* 7\. Lie in the offing/);
  });

  it("goes by hours (T290): what is laid off is kept at once, and taken up again at the same hour", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-")), kept = () => careerStore("hale", dir).load()!.service!.week!;
    atWeek(dir);
    const { flow } = openCareer(careerStore("hale", dir));
    flowLine(flow, "sail to saint-quay"); flowLine(flow, "wait till dark");
    expect(kept().hours!.legs).toHaveLength(2);
    expect(openCareer(careerStore("hale", dir)).lines.join(" ")).toMatch(/1\. Sail to Saint-Quay.*2\. Stand off/);
    flowLine(flow, "go");
    const at = kept().hours!.at; expect(at).toBeGreaterThan(16); expect(kept().hours!.legs).toEqual([]);
    openCareer(careerStore("hale", dir)); expect(kept().hours!.at).toBe(at);
  });

  it("goes by hours to its end: back at the cove, the week's report, and then the night of the pickup", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atWeek(dir);
    const { flow } = openCareer(careerStore("hale", dir)); flowLine(flow, "home");
    const r = flowLine(flow, "go"), c = careerStore("hale", dir).load()!;
    expect(r.lines.join(" ")).toMatch(/THE WEEK'S END/); expect(c.service!.part).toBe("pickup"); expect(c.service!.pickupNight ?? 6).toBe(6);
    expect(openCareer(careerStore("hale", dir)).then).toEqual({ level: "pickup", service: true });
  });

  it("goes by hours, and the raid on Erquy is played as a level at the hour it is: it comes back with its hours gone", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-")), store = careerStore("hale", dir);
    atWeek(dir);
    const { flow } = openCareer(store);
    for (const l of ["sail to erquy", "wait till dark", "raid erquy"]) flowLine(flow, l);
    const ask = flowLine(flow, "go"), before = store.load()!.service!.week!.hours!.at;
    // He was there in March (T290, WP6), and by hours he is told so as he was.
    expect(ask.lines.join(" ").replace(/\s+/g, " ")).toMatch(/You've been up to those guns yourself, sir, in March.*Play it yourself, in the dark: you know that ground, and you command it from the deck\./);
    expect(flowLine(flow, choiceNumber(ask.lines, /Play it yourself/)!).then).toEqual({ level: "raid-night", service: true });
    const r = startLevel("raid-night", { seed: 2, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    r.session.clock.world.raidLevel!.ended = "left"; execute(r.session, "wait 1"); expect(r.career!.quit()).toBe("written");
    expect(openCareer(store).lines.join(" ")).toMatch(/came away again/);
    const week = store.load()!.service!.week!; expect(week.log.at(-1)).toMatchObject({ how: "in-hand", at: before }); expect(week.hours!.at).toBeGreaterThan(before); expect(week.hours!.legs).toEqual([]);
  });

  it("keeps each day of the week in the career, so it is taken up again where it was left", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atService(dir);
    const r = landing(dir);
    r.session.clock.world.service!.ended = "landed";
    execute(r.session, "wait 1");
    r.career!.quit(); olderWeek(dir);
    const { flow } = openCareer(careerStore("hale", dir));
    flowLine(flow, "lie in the offing");
    expect(careerStore("hale", dir).load()!.service!.week!.day).toBe(3);
    const again = openCareer(careerStore("hale", dir));
    expect(again.lines.join(" ")).toMatch(/day 3 of 7; the second of three choices/i);
  });

  it("after the six days, the week's report, then the pickup night is played (J5)", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atService(dir);
    const r = landing(dir);
    r.session.clock.world.service!.ended = "landed";
    execute(r.session, "wait 1");
    r.career!.quit(); olderWeek(dir);
    const { flow } = openCareer(careerStore("hale", dir));
    let out: string[] = [];
    for (let i = 0; i < 12 && careerStore("hale", dir).load()!.service!.part !== "pickup"; i++) {
      out = [...out, ...flowLine(flow, "lie in the offing").lines];
    }
    const c = careerStore("hale", dir).load()!;
    expect(c.service!.part).toBe("pickup");
    expect(c.path[0]).toBe("a-particular-service");
    expect(out.join(" ")).toMatch(/THE WEEK'S END/);
    expect(openCareer(careerStore("hale", dir)).then).toEqual({ level: "pickup", service: true });
  });

  it("the passengers taken off end the mission, and the career goes on; left ashore, the night is tried again", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atService(dir);
    const store = careerStore("hale", dir), c0 = store.load()!;
    // The last night she may wait, the 9th (T170): left ashore then, the night is tried again.
    store.save({ ...c0, service: { ...c0.service, part: "pickup", pickupNight: 9 } });
    const left = startLevel("pickup", { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in left) throw new Error(left.error);
    left.session.clock.world.service!.ended = "left-ashore";
    execute(left.session, "wait 1");
    expect(store.load()!.service!.part).toBe("pickup");
    expect(store.load()!.missions["a-particular-service"]).toMatchObject({ attempts: 1 });
    const r = startLevel("pickup", { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    r.session.clock.world.service!.ended = "taken-off";
    execute(r.session, "wait 1");
    const c = store.load()!;
    expect(c.missions["a-particular-service"]?.outcome).toBeDefined();
    expect(c.path[0]).not.toBe("a-particular-service");
    expect(r.career!.quit()).toBe("written");
  });

  it("a landing not done by daylight on the 28th goes on to the 29th, and to the 30th; the three used, it is tried again", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atService(dir);
    const r = landing(dir);
    expect(new Date(r.session.clock.world.epoch!).getUTCDate()).toBe(28);
    r.session.clock.world.service!.ended = "not-landed";
    execute(r.session, "wait 1");
    let c = careerStore("hale", dir).load()!;
    expect(c.path[0]).toBe("a-particular-service");
    expect(c.service!.part ?? "landing").toBe("landing");
    expect(c.service!.landingNight).toBe(29);
    expect(c.missions["a-particular-service"]?.attempts ?? 0).toBe(0);
    for (const night of [29, 30]) {
      expect(c.missions["a-particular-service"]?.attempts ?? 0).toBe(0);
      const again = landing(dir);
      expect(new Date(again.session.clock.world.epoch!).getUTCDate()).toBe(night);
      again.session.clock.world.service!.ended = "not-landed";
      execute(again.session, "wait 1");
      c = careerStore("hale", dir).load()!;
    }
    expect(c.missions["a-particular-service"]).toMatchObject({ attempts: 1 });
    expect(c.service!.landingNight).toBe(28);
  });
});

/** The career at the week's first morning, after the landing. */
function atWeek(dir: string): void {
  atService(dir);
  const r = landing(dir);
  r.session.clock.world.service!.ended = "landed";
  execute(r.session, "wait 1");
  r.career!.quit();
}

/** The number of what is offered whose words match, from the lines shown. */
function choiceNumber(lines: string[], words: RegExp): string | null {
  const m = lines.join("\n").match(new RegExp(`(\\d)\\. ${words.source}`));
  return m ? m[1]! : null;
}
/** Erquy chosen on the chart, the raid on its battery (T227), and to play it (T233). */
function raidErquy(o: { flow: CareerFlow; lines: string[] }) {
  const there = flowLine(o.flow, choiceNumber(o.lines, /Erquy,/)!);
  const how = flowLine(o.flow, choiceNumber(there.lines, /Raid the battery on the Cap d'Erquy/)!);
  return flowLine(o.flow, choiceNumber(how.lines, /Play it/)!);
}

describe("the raid on Erquy from the week's morning (J3)", () => {
  it("chosen, asks by day or by night, then hands the terminal the raid level as a part of the mission", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atWeek(dir); olderWeek(dir);
    const o = openCareer(careerStore("hale", dir));
    const asked = raidErquy(o);
    expect(asked.lines.join(" ")).toMatch(/by day or by night/i);
    const r = flowLine(o.flow, "2");
    expect(r.then).toEqual({ level: "raid-night", service: true });
    expect(careerStore("hale", dir).load()!.service!.pending).toMatchObject({ choice: { kind: "raid", battery: "erquy" }, night: true });
  });

  it("left to chance, the evening names the officer who led it, from the career's people (T233)", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atWeek(dir); olderWeek(dir);
    const o = openCareer(careerStore("hale", dir)), ask = flowLine(o.flow, "raid erquy");
    expect(ask.lines.join(" ")).toMatch(/Mr Ashby/);
    expect(flowLine(o.flow, choiceNumber(ask.lines, /Leave it to chance/)!).lines.join(" ")).toMatch(/Left to chance: your first lieutenant, Mr Ashby, led/);
    expect(careerStore("hale", dir).load()!.service!.week!.day).toBe(3);
  });

  it("its end comes back into the week: the evening's report, then the next morning", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atWeek(dir); olderWeek(dir);
    const o = openCareer(careerStore("hale", dir));
    raidErquy(o);
    flowLine(o.flow, "1");
    const r = startLevel("raid", { seed: 2, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    r.session.clock.world.raidLevel!.ended = "left";
    execute(r.session, "wait 1");
    const c = careerStore("hale", dir).load()!;
    expect(c.service!.pending).toBeUndefined();
    expect(c.service!.week!.day).toBe(2);
    expect(c.service!.week!.log.at(-1)).toMatchObject({ how: "in-hand", outcome: "withdrawn" });
    expect(r.career!.quit()).toBe("written");
    const next = openCareer(careerStore("hale", dir)).lines.join(" ");
    expect(next).toMatch(/THE EVENING .*came away again/);
    // Landed on the 28th, the first night (T170): seven days to the 5th.
    expect(next).toMatch(/day 3 of 7/);
  });
});

// J6, finding 4: the raid played from the career was the level's own day (HMS Albatross, 29 November, Smith's
// convoy, its own wind and a drawn seed). It is the career's: her ship, the week's day, d'Auvergne's orders, the
// day's wind, a seed from the week; kept in the command log's header, so that a replay is the same night.
describe("the raid from the week is the career's day (J6)", () => {
  it("takes the career's ship, date, orders, wind and seed, and a recording of it replays the same day", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atWeek(dir); olderWeek(dir);
    const o = openCareer(careerStore("hale", dir));
    raidErquy(o);
    flowLine(o.flow, "2");
    const c = careerStore("hale", dir).load()!, week = c.service!.week!;
    const r = startLevel("raid-night", { seed: 99, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world, opts = raidOptionsFor(c, { night: true });
    expect(ours(w).ship.name).toBe(c.ship.name);
    expect(w.epoch).toBe(dayEpoch(week.day, week.first));
    expect(w.levelOrders!.from).toMatch(/d'Auvergne/);
    expect(w.wind.meanDir).toBeCloseTo(opts.wind!.from, 6);
    expect(r.session.meta.seed).toBe(careerDaySeed(c, "raid-night"));
    expect(r.lines.join("\n")).not.toMatch(/Albatross|Sidney Smith|convoy/);
    const file = join(dir, "raid.jsonl");
    execute(r.session, `record ${file}`);
    const log = readCommandLog(readFileSync(file, "utf8"));
    expect(log.header.seed).toBe(careerDaySeed(c, "raid-night"));
    expect(log.header.raid).toMatchObject({ ship: c.ship.name, day: week.day, orders: "service" });
    const again = startLevel("raid-night", { seed: log.header.seed, autoPause: "off", station: null, save: null, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(ours(again.session.clock.world).ship.name).toBe(c.ship.name);
    expect(again.session.clock.world.epoch).toBe(dayEpoch(week.day, week.first));
  });
});

describe("the anchorage from the week's morning (J4)", () => {
  /** The career at the week's first morning, with a westerly blow that day. */
  function atBlow(dir: string): void {
    atWeek(dir); olderWeek(dir);
    const store = careerStore("hale", dir), c = store.load()!;
    delete c.service!.week!.three; // an older save's week, a choice each morning: in a week of three choices the blow is told (week-three-flow.test.ts)
    c.service!.week!.weather[0] = { from: 280, force: 6, blow: true };
    store.save(c);
  }

  it("on a westerly blow's morning, chosen, hands the terminal the anchorage level with no question", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atBlow(dir);
    const o = openCareer(careerStore("hale", dir));
    expect(o.lines.join(" ")).toMatch(/she'd ride it out at anchor in the cove/);
    const r = flowLine(o.flow, choiceNumber(o.lines, /Ride out the blow at anchor in the cove/)!);
    expect(r.then).toEqual({ level: "anchorage", service: true });
    expect(careerStore("hale", dir).load()!.service!.pending).toMatchObject({ choice: { kind: "anchorage" } });
  });

  it("is played with the day's wind and no stranger, and its end comes back into the week", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atBlow(dir);
    const o = openCareer(careerStore("hale", dir));
    flowLine(o.flow, choiceNumber(o.lines, /Ride out the blow at anchor in the cove/)!);
    const r = startLevel("anchorage", { seed: 2, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    expect(w.wind.meanDir).toBeCloseTo(280, 0);
    expect(w.ships.length).toBe(1);
    // The day ends at midnight; here, at once. She never anchored: she is at sea.
    w.convoy!.ended = "fog";
    execute(r.session, "wait 1");
    const c = careerStore("hale", dir).load()!;
    expect(c.service!.pending).toBeUndefined();
    expect(c.service!.week!.day).toBe(2);
    expect(c.service!.week!.log.at(-1)).toMatchObject({ how: "in-hand", outcome: "put-to-sea", choice: { kind: "anchorage" } });
    expect(r.career!.quit()).toBe("written");
    const next = openCareer(careerStore("hale", dir)).lines.join(" ");
    expect(next).toMatch(/THE EVENING .*rode it out in the offing/);
  });
});

// J6, and the coordinator's check (2026-12-18): the anchorage played from the career is the career's day, as the raid's.
describe("the anchorage from the week is the career's day (J6)", () => {
  it("takes the career's ship, date and seed, and a recording of it replays the same day", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-service-"));
    atWeek(dir); olderWeek(dir);
    const store = careerStore("hale", dir), c0 = store.load()!;
    delete c0.service!.week!.three; // as above
    c0.service!.week!.weather[0] = { from: 280, force: 6, blow: true };
    c0.ship = { ...c0.ship, name: "Vesper" };
    store.save(c0);
    const o = openCareer(store);
    flowLine(o.flow, choiceNumber(o.lines, /Ride out the blow at anchor in the cove/)!);
    const c = store.load()!, week = c.service!.week!;
    const r = startLevel("anchorage", { seed: 99, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    expect(ours(w).ship.name).toBe("Vesper");
    expect(w.epoch).toBe(dayEpoch(week.day, week.first));
    expect(r.session.meta.seed).toBe(careerDaySeed(c, "anchorage"));
    expect(r.lines.join("\n")).not.toMatch(/Pelican/);
    const file = join(dir, "anchorage.jsonl");
    execute(r.session, `record ${file}`);
    const log = readCommandLog(readFileSync(file, "utf8"));
    expect(log.header.seed).toBe(careerDaySeed(c, "anchorage"));
    expect(log.header.anchorage).toEqual({ ship: "Vesper", day: week.day, first: week.first });
    const again = startLevel("anchorage", { seed: log.header.seed, autoPause: "off", station: null, save: null, replay: log });
    if ("error" in again) throw new Error(again.error);
    expect(ours(again.session.clock.world).ship.name).toBe("Vesper");
    expect(again.session.clock.world.epoch).toBe(dayEpoch(week.day, week.first));
  });
});
