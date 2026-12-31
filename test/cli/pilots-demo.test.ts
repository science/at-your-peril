/**
 * The evening in the pilot's channel played through the REPL as a player would type it (docs/design/the-pilots-channel.md,
 * PC2): in by the marks before the light goes, the passengers landed at the top of the tide, and out before the bar shuts.
 * The eye at the marks is the test's own: it steers by how far they are open, as a captain at the glass would.
 */
import { ferryLeft, soldiersOf } from "../../src/orders/ferry.ts";
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, PILOTS_ENTRY, PILOTS_LINE, PILOTS_MARKS } from "../../src/coast/pilots-bay.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { barWater } from "../../src/orders/channel.ts";
import { crossBearings } from "../../src/orders/departure.ts";
import { parseCourse } from "../../src/command/compass.ts";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { ours } from "../../src/orders/world.ts";
import { keptGame } from "../support/kept.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const me = (s: Session) => ours(s.clock.world);
const line = (s: Session) => byTheLine(me(s).ship);
const hour = (s: Session) => 8 + s.clock.world.t / 3600;

/** A course for the track wanted, laid into the stream as the pilot would have it, ordered when it has changed by three degrees. */
function eye(s: Session) {
  let last = -99, said = "";
  return {
    make: (track: number, minutes: number) => {
      const w = s.clock.world, st = streamAt(w, me(s).ship), a = (track * Math.PI) / 180, across = st.east * Math.cos(a) - st.north * Math.sin(a);
      const h = Math.round(norm360(track - (Math.asin(Math.max(-0.9, Math.min(0.9, across / Math.max(1, me(s).ship.u)))) * 180) / Math.PI));
      if (Math.abs(h - last) >= 3) { said += say(s, `steer ${h}`); last = h; }
      said += `\n${say(s, `wait ${minutes}`)}`;
    },
    said: () => said,
  };
}

/** As the pilot says: off to the north-west full and by, about when he will come to the spire's line with a good half mile in hand, and on till she is on it. */
function standAcross(s: Session): string {
  const spire = PILOTS_MARKS.find((x) => x.id === "spire")!, to = { x: PILOTS_ENTRY.x - 950, y: PILOTS_ENTRY.y + 1160 }, way = (p: { x: number; y: number }) => norm360((Math.atan2(p.x - me(s).ship.x, p.y - me(s).ship.y) * 180) / Math.PI);
  let said = say(s, "full and by on the larboard tack"), about = false;
  for (let i = 0; i < 90; i++) {
    if (!about && way(to) <= 190) { about = true; said += say(s, "tack"); }
    if (about && way(spire) <= 143) break;
    said += `\n${say(s, "wait 1")}`;
  }
  return said;
}

/** From the offing to an anchor in the pool. */
const inside = keptGame(() => createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "off" }), (s) => {
  say(s, "lay off the entry for me");
  standAcross(s);
  const e = eye(s), entry = s.clock.world.levelOrders!.places!.find((p) => p.id === "entry")!;
  while (line(s).along < -2150 && hour(s) < 17) e.make(norm360((Math.atan2(entry.x - me(s).ship.x, entry.y - me(s).ship.y) * 180) / Math.PI), 1);
  let widest = 0, furled = false;
  while (line(s).along < -90 && hour(s) < 17.5) {
    if (line(s).along > -1700) widest = Math.max(widest, Math.abs(line(s).off));
    // The pilot's word: the sail off her short of the pool, and the anchor let go with little way on.
    if (!furled && /[Hh]ave the sail off her now/.test(e.said())) { furled = true; say(s, "take in all sail"); }
    e.make(PILOTS_LINE + Math.max(-25, Math.min(25, line(s).off * 0.4)), 0.34);
  }
  const at = hour(s), said = e.said() + say(s, "let go the anchor") + say(s, "wait 5");
  return { said, widest, at };
});

/** The passengers landed, the boat in, and her head brought round to the way out. */
const landed = keptGame(() => inside().s, (s) => {
  let said = say(s, "darken ship") + say(s, "hoist out the cutter");
  for (let i = 0; i < 90 && !/A light on the shore/.test(said); i++) said += `\n${say(s, "wait 1")}`;
  said += say(s, "answer with one light") + say(s, "land the passengers at the cove") + say(s, "out sweeps") + say(s, "wait 4") + say(s, "steer north by west");
  for (let i = 0; i < 90 && !/The cutter's back/.test(said); i++) said += `\n${say(s, "wait 1")}`;
  said += say(s, "hoist in the cutter") + say(s, "wait 4");
  return { said, at: hour(s) };
});

describe("the pilot's directions as they are written", () => {
  it("begin with where he is, and what the level is comes last", () => {
    const told = SCENARIOS["pilots-channel"]!.describe;
    expect(told.split("\n")[1]).toMatch(/^HMS Pelican/);
    expect(told.split("\n")[0]).not.toMatch(/being built|menu/);
    expect(told.trim()).toMatch(/\(This level is still being built, and is in no menu and no career\.\)$/);
  });
  it("bring a captain who rules them on the chart to within a cable of the entry", () => {
    const text = pilotsLevel(1).levelOrders!.notes!.map((n) => n.text).join(" "), m = /ruined spire to bear ([a-z ]+?) and the lone tree ([a-z ]+?), and you are at the entry/.exec(text)!;
    const mark = (id: string) => PILOTS_MARKS.find((x) => x.id === id)!;
    const at = crossBearings(mark("spire"), parseCourse(m[1]!)!, mark("tree"), parseCourse(m[2]!)!)!;
    expect(Math.hypot(at.x - PILOTS_ENTRY.x, at.y - PILOTS_ENTRY.y)).toBeLessThan(185);
  });
});

/** The entry found as the written orders say: the spire held on its bearing, and the sextant's angle waited for. */
const found = keptGame(() => createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "normal" }), (s) => {
  let said = standAcross(s) + say(s, "tell me when the spire and the tree are 84 degrees apart");
  for (let i = 0; i < 80 && !/Mark!/.test(said); i++) {
    const bears = Number(/, (\d+) degrees/.exec(say(s, "what does the spire bear?"))?.[1]);
    // She must go to the side the bearing calls for: the spire bearing too little, she is west of the line to it, and goes east.
    const w = s.clock.world, st = streamAt(w, me(s).ship), want = 140.6 + Math.max(-30, Math.min(30, (bears - 140.6) * 6));
    const a = (want * Math.PI) / 180, across = st.east * Math.cos(a) - st.north * Math.sin(a);
    said += `${say(s, `steer ${Math.round(norm360(want - (Math.asin(Math.max(-0.9, Math.min(0.9, across / Math.max(1, me(s).ship.u)))) * 180) / Math.PI))}`)}\n${say(s, "wait 1")}`;
  }
  return { said, at: line(s) };
});

describe("the pilot's channel, played", () => {
  // The user, 2026-12-27: "a west to east wind, start in the north east, beat down to get on the right answer with the spire, and then tack down towards the entry".
  it("she begins to the north and east of the entry and must beat for it: off to the north-west, about, and down to the spire's line", () => {
    const s = createSession(pilotsLevel(1), { scenario: "pilots-channel", seed: 1, autoPause: "off" }), v = me(s), w = s.clock.world;
    expect(v.ship.y).toBeGreaterThan(PILOTS_ENTRY.y + 1500); expect(v.ship.x).toBeGreaterThan(PILOTS_ENTRY.x + 500);
    expect(norm180(v.ship.heading - w.wind.meanDir)).toBeCloseTo(v.crew.weatherliness.closeHauledTwa, -1);
    expect(standAcross(s)).toMatch(/[Tt]ack|about/);
    const p = me(s).ship, to = norm360((Math.atan2(PILOTS_ENTRY.x - p.x, PILOTS_ENTRY.y - p.y) * 180) / Math.PI);
    expect(p.x).toBeLessThan(PILOTS_ENTRY.x); expect(to).toBeGreaterThan(125); expect(to).toBeLessThan(155);
    expect(hour(s)).toBeLessThan(16.25);
  }, 60_000);

  it("the entry is found by one mark held on its bearing and the angle to the other, and nothing else", () => {
    const { played } = found();
    expect(played.said).toMatch(/Mark! The ruined spire and the lone tree are 84 degrees apart/);
    expect(Math.abs(played.at.off)).toBeLessThan(120);
    expect(Math.abs(played.at.along + 2100)).toBeLessThan(150);
  }, 60_000);

  it("in by the marks before the light goes, with no shoal cried and the ground never touched", () => {
    const { s, played } = inside();
    expect(played.said).not.toMatch(/taken the ground|Shoal water ahead|setting down/);
    expect(played.widest).toBeLessThan(40);
    expect(played.at).toBeLessThan(16.75);
    expect(line(s).along).toBeGreaterThan(-170);
    expect(me(s).ship.aground).toBeFalsy();
  }, 120_000);

  it("the passengers are landed and the boat is back within the hour, and she is told to be gone before the bar shuts", () => {
    const { s, played } = landed();
    expect(played.said).toMatch(/passengers landed, all four/);
    expect(played.said).toMatch(/turn her head to N by W/);
    expect(played.at).toBeLessThan(18.6);
    // Landed is not done: she is in the pool yet, with the tide to beat.
    expect(played.said).not.toMatch(/night's work is done|ten hundred/);
    expect(played.said).toMatch(/royalists are coming down to the beach, a hundred and twenty of them to be brought off; and she has still to be got out/);
    say(s, "wait 1");
    expect(s.clock.world.levelOrders!.aim).toMatch(/Bring off the royalists from the beach, a hundred and twenty of them/);
  }, 120_000);

  it("at anchor in the pool nobody says that she is too far off, and the master's offer turns her head out at a yes", () => {
    const { s, played } = inside();
    expect(s.clock.world.levelOrders!.aim).toMatch(/^Darken ship/);
    let said = played.said + say(s, "darken ship");
    for (let i = 0; i < 20 && !/Shall I get the sweeps out, and turn her head to north by west/.test(said); i++) said += `\n${say(s, "wait 1")}`;
    expect(said).toMatch(/Shall I get the sweeps out, and turn her head to north by west/);
    expect(said).not.toMatch(/too far off/);
    expect(s.clock.world.levelOrders!.aim).not.toMatch(/Close the cove/);
    expect(s.clock.world.levelOrders!.aim).toMatch(/water on the bar for about/);
    say(s, "yes"); say(s, "wait 20");
    expect(Math.abs(norm180(me(s).ship.heading - 348.75))).toBeLessThan(45);
  }, 120_000);

  it("and out over the bar in the dark with the tide still up", () => {
    const { s } = landed(), e = eye(s);
    let said = say(s, "weigh anchor");
    for (let i = 0; i < 14 && me(s).crew.moored; i++) said += say(s, "wait 1");
    said += say(s, "set the topsails") + say(s, "wait 1");
    for (let i = 0; i < 200 && line(s).along > -2150 && !me(s).ship.aground; i++) e.make(norm360(PILOTS_LINE + 180 - Math.max(-25, Math.min(25, line(s).off * 0.4))), 0.34);
    expect(`${said}${e.said()}`).not.toMatch(/taken the ground/);
    expect(line(s).along).toBeLessThan(-2100);
    expect(s.clock.world.t).toBeLessThan(barWater(s.clock.world)?.until ?? Infinity);
    expect(s.clock.world.levelOrders!.aim).toMatch(/clear of the sands/);
  }, 120_000);
});

/** The evening as it is meant to go (T252): the four ashore, both boats to and fro for the soldiers, the jolly boat given up to the pilot when the master asks for her, and out on the tide. */
describe("the soldiers brought off, and the ship out after them", () => {
  const evening = keptGame(() => landed().s, (s) => {
    const w = s.clock.world, e = eye(s);
    let said = say(s, "bring off the soldiers") + say(s, "send the jolly boat for the soldiers"), asked = 0;
    for (let i = 0; i < 80 && ferryLeft(w) > 0 && soldiersOf(w)!.ferried!.held === undefined; i++) {
      said += `\n${say(s, "wait 1")}`;
      if (w.officers.inquiry?.kind === "jolly-offered") { asked = hour(s); said += `\n${say(s, "yes")}`; }
    }
    for (let i = 0; i < 25 && soldiersOf(w)!.ferried!.boat; i++) said += `\n${say(s, "wait 1")}`;
    const off = w.shoreParties![1]!.ferried!.aboard, from = hour(s);
    said += say(s, "hoist in the cutter") + say(s, "wait 4") + say(s, "weigh anchor");
    for (let i = 0; i < 14 && me(s).crew.moored; i++) said += say(s, "wait 1");
    said += say(s, "set the topsails") + say(s, "wait 1");
    for (let i = 0; i < 200 && line(s).along > -2150 && !me(s).ship.aground; i++) e.make(norm360(PILOTS_LINE + 180 - Math.max(-25, Math.min(25, line(s).off * 0.4))), 0.34);
    return { said: said + e.said(), off, asked, from, at: hour(s), out: line(s).along };
  });

  it("most of them are aboard, and she is over the bar while there is water on it", () => {
    const { s, played } = evening();
    expect(played.off, `at ${played.from}, asked ${played.asked}, out ${played.at}`).toBeGreaterThanOrEqual(35);
    expect(played.said).toMatch(/up the side, sir/);
    expect(played.said).not.toMatch(/taken the ground/);
    expect(played.out).toBeLessThan(-2100);
    expect(me(s).ship.aground).toBeFalsy();
  }, 180_000);
});

/**
 * Out between the two lights: the jolly boat sent while the passengers go in, and the captain steering by nothing but what is
 * told him of the lights. He goes a little to the side the master names, and back to N by W when they are opposite.
 */
describe("the way out between the lights (PC7)", () => {
  const byLights = keptGame(() => inside().s, (s) => {
    let said = say(s, "darken ship") + say(s, "hoist out the cutter") + say(s, "out sweeps") + say(s, "steer north by west");
    for (let i = 0; i < 90 && !/A light on the shore/.test(said); i++) said += `\n${say(s, "wait 1")}`;
    said += say(s, "answer with one light") + say(s, "land the passengers at the cove") + say(s, "wait 5") + say(s, "send the jolly boat to the bar with a lantern");
    for (let i = 0; i < 90 && !/The cutter's back/.test(said); i++) said += `\n${say(s, "wait 1")}`;
    said += say(s, "hoist in the cutter") + say(s, "wait 4");
    for (let i = 0; i < 40 && !/jolly boat's light/.test(said); i++) said += `\n${say(s, "wait 1")}`;
    said += say(s, "weigh anchor");
    for (let i = 0; i < 14 && me(s).crew.moored; i++) said += say(s, "wait 1");
    said += say(s, "set the topsails");
    let widest = 0, last = "";
    for (let i = 0; i < 120 && line(s).along > -2110 && !me(s).ship.aground; i++) {
      const lights = say(s, "how do the lights stand?"), to = /to the west/.test(lights) ? "steer NW by N" : /to the east/.test(lights) ? "steer N by E" : "steer N by W";
      if (to !== last) said += say(s, (last = to));
      said += `\n${say(s, "wait 1")}`;
      if (!me(s).ship.aground) widest = Math.max(widest, Math.abs(line(s).off));
    }
    return { said, widest, at: hour(s), out: line(s).along };
  });

  it("she goes out under her topsails between them, never near the edge, and picks up the jolly boat", () => {
    const { s, played } = byLights();
    expect(played.said).not.toMatch(/taken the ground/);
    expect(played.out).toBeLessThan(-2100);
    expect(played.widest).toBeLessThan(60);
    expect(played.at).toBeLessThan(19.6);
    let said = played.said + say(s, "in sweeps") + say(s, "take in all sail");
    for (let i = 0; i < 15 && !/jolly boat's alongside/.test(said); i++) said += `\n${say(s, "wait 1")}`;
    expect(said).toMatch(/jolly boat's alongside/);
    // Out with time in hand, there may be a load of the soldiers to be had from here yet.
    expect(s.clock.world.levelOrders!.aim).toMatch(/clear of the sands|from here, while there is water/);
  }, 180_000);
});
