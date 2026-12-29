/**
 * The marks closing, the pilot says so or holds his tongue (T269; the user's play of 2026-12-28, seed 19867). She stood in from the west of the line, south-southeast half east and then
 * south-southeast, with the marks closing at forty-five metres a minute, and was told twice that the course would not bring them together: steered as he said, southeast, she would have been
 * over the line in under a minute, and on to the east bank.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { byTheLine, onTheLine } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(19867), s = createSession(w, { scenario: "pilots-channel", seed: 19867, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
/** Standing in from there on a course, at so many knots; what the pilot says of the marks, with when (s from the start) and how far off the line she was. */
const standsIn = (along: number, off: number, order: string, heading: number, kn = 4.5) => {
  const w: World = start(), me = ours(w), t0 = at(16, 15);
  Object.assign(me.ship, onTheLine(along, off), { heading, u: kn * KNOT, v: 0, r: 0 }); w.t = t0; delete w.reckoned; w.landWatch = { lastSeen: t0, bearing: 185 }; me.crew.helm.order = { kind: "course", heading };
  const s = createSession(w, { scenario: "pilots-channel", seed: 19867, autoPause: "off" }); execute(s, order); execute(s, "make four knots");
  const said: { t: number; off: number; words: string }[] = [], place = () => byTheLine(me.ship);
  const run = (to: number, stop?: RegExp) => {
    while (w.t < t0 + to && !me.ship.aground) {
      runTo(s.clock, w.t + 1);
      const got = tick(s, 0).filter((l) => /(?:Pilot\)?|pilot):.*(?:mill|in one)/.test(l)).map((words) => ({ t: w.t - t0, off: Math.round(place().off), words })); said.push(...got);
      if (stop && got.some((x) => stop.test(x.words))) return true;
    }
    return false;
  };
  return { s, w, me, said, place, run };
};
const COMING = /coming in one, Captain: steer ([a-z -]+) now/;

describe("standing in with the marks closing", () => {
  it("from the west, south-southeast half east and then south-southeast, as the user did: not a word against his course, and called to the line in time to keep on it", () => {
    const g = standsIn(-2700, -360, "steer south-southeast half east", 152, 5);
    g.run(230); execute(g.s, "sse");
    expect(g.run(600, COMING)).toBe(true);
    expect(g.said.map((x) => x.words).join("\n")).not.toMatch(/won't bring|They're open/);
    // The set is to the eastward: the course that holds them is the line's own or to the west of it, and not the one he came in on.
    const steer = COMING.exec(g.said.at(-1)!.words)![1]!; expect(["south by east", "south", "south by west"]).toContain(steer);
    execute(g.s, `steer ${steer}`); let most = -Infinity; const t = g.w.t - at(16, 15);
    for (let k = 10; k <= 180; k += 10) { g.run(t + k); most = Math.max(most, g.place().off); }
    expect(most).toBeLessThan(30); expect(g.me.ship.aground).toBeFalsy();
  }, 60_000);

  it("from the east, closing slowly close-hauled, likewise", () => {
    const g = standsIn(-2700, 90, "steer south by west", 189);
    g.run(400, COMING);
    expect(g.said.filter((x) => /won't bring/.test(x.words))).toEqual([]);
    expect(g.said.some((x) => COMING.test(x.words))).toBe(true);
  }, 60_000);

  it("on a course that does not bring them together he still speaks, and the course he gives takes her to the line and not over it on to the other bank", () => {
    const g = standsIn(-2400, -150, "steer south", 180);
    expect(g.run(200, /Steer ([a-z -]+) till/i)).toBe(true);
    const steer = /[Ss]teer ([a-z -]+) till/.exec(g.said.at(-1)!.words)![1]!; execute(g.s, `steer ${steer}`);
    expect(g.run(900, COMING)).toBe(true); const back = COMING.exec(g.said.at(-1)!.words)![1]!; execute(g.s, `steer ${back}`);
    let most = -Infinity; const t = g.w.t - at(16, 15); for (let k = 10; k <= 120; k += 10) { g.run(t + k); most = Math.max(most, g.place().off); }
    expect(most).toBeLessThan(35);
  }, 60_000);
});
