/**
 * The captain's last word to a boat is the one that counts (T246; the user's game, 2026-12-27: told to follow us on her way back and then recalled three times, the cutter hung a cable and a half
 * astern for half an hour, the first lieutenant answering "She's on her way back to us already, sir"). Whatever she was doing and whatever she was told before, a recall brings her alongside.
 */
import { describe, expect, it } from "vitest";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { awayBoat, carryOutSignal, obeyRecall, officerOf } from "../../src/orders/boat-officer.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import type { PrizeStep } from "../../src/orders/prizes.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { F5_WEATHERLINESS, sail } from "./support.ts";

const say = (s: Session, l: string) => execute(s, l).join("\n");
/** The frigate under bare poles with no way on, her cutter `off` metres to leeward and ahead, coming back to us or out on her course. */
function cutterOff(duty: "returning" | "leading", off = 250): { s: Session; w: World } {
  const w = createWorld({ cls: APOLLO, name: "Apollo", preset: "bare poles", heading: 0, speedKn: 0, wind: { from: 270, kn: 9 }, seed: 3, weatherliness: F5_WEATHERLINESS });
  hoistOut(w); sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  expect(awayBoat(w, undefined, [{ x: 0, y: 4000 }]).ok).toBe(true);
  const o = officerOf(w)!, me = ours(w), b = boatVessel(w)!;
  me.boatRope = null; Object.assign(o, { duty: "leading", clear: true, from: { x: 0, y: 0 } });
  Object.assign(b.ship, { x: me.ship.x + off * 0.7, y: me.ship.y + off * 0.7, u: 0, v: 0 });
  if (duty === "returning") obeyRecall(w, b, o, null);
  return { s: createSession(w, { autoPause: "off" }), w };
}
const told = (w: World, step: PrizeStep) => carryOutSignal(w, boatVessel(w)!, [step], null);
const back = (w: World) => ours(w).boatRope?.vessel === boatVessel(w)!.id;
/** The minutes till she has our line; null if she never has it in `most`. */
function home(s: Session, most = 30): number | null { for (let i = 0; i <= most; i++) { if (back(s.clock.world)) return i; say(s, "wait 1"); } return null; }

const TOLD: [string, (w: World) => PrizeStep][] = [
  ["follow us", () => ({ kind: "follow" })], ["heave to", () => ({ kind: "heave-to" })], ["steer north", () => ({ kind: "course", heading: 0 })],
  ["keep her distance", (w) => ({ kind: "keep-from", vessel: ours(w).id, miles: 0.3 })],
];
describe("recalled, she comes alongside, whatever she was told before", () => {
  for (const duty of ["returning", "leading"] as const) for (const [words, step] of TOLD) {
    it(`${duty === "returning" ? "on her way back" : "out ahead"}, and told to ${words}`, () => {
      const { s, w } = cutterOff(duty); told(w, step(w)); say(s, "wait 1");
      expect(say(s, "recall the cutter")).toMatch(/Recall the cutter, aye aye, sir/);
      expect(home(s)).not.toBeNull();
    }, 60_000);
  }
  it("and on her way back with nothing else told her, he says so", () => {
    const { s } = cutterOff("returning"); expect(say(s, "recall the cutter")).toMatch(/on her way back to us already/);
  });
  it("an older signal still flying comes down for a newer one", () => {
    const { s, w } = cutterOff("leading", 600);
    say(s, "signal the cutter to heave to"); say(s, "recall the cutter");
    const flying = ours(w).hoists!.filter((h) => h.down === undefined).map((h) => h.kind);
    expect(flying).toEqual(["recall"]);
    say(s, "signal the cutter to follow us");
    expect(ours(w).hoists!.filter((h) => h.down === undefined).map((h) => h.kind)).toEqual(["prize"]);
  });
  it("called aboard in his own words", () => {
    for (const l of ["hail the cutter to come aboard", "tell the cutter to come aboard", "signal the cutter to come alongside", "signal the cutter to come aboard", "order the cutter back aboard", "signal the cutter with a light"]) {
      const { s, w } = cutterOff("returning"); told(w, { kind: "follow" }); say(s, "wait 1");
      expect(say(s, l), l).toMatch(/Recall the cutter, aye aye, sir/);
    }
  });
});

describe("by night", () => {
  it("out of hail she is shown a lantern, sees it a mile and a half off, and comes in", () => {
    const w = pilotsLevel(3), s = createSession(w, { autoPause: "off" }), me = ours(w);
    Object.assign(me.ship, { x: 0, y: 4800, heading: 340, u: 0, v: 0 }); w.t = 11 * 3600; say(s, "bare poles"); say(s, "hoist out the cutter");
    for (let i = 0; i < 60 && !awayBoat(w).ok; i++) say(s, "wait 1");
    const b = boatVessel(w)!, o = officerOf(w)!; me.boatRope = null;
    Object.assign(o, { duty: "leading", clear: true, course: [{ x: 0, y: 12000 }], from: { x: 0, y: 4800 } }); Object.assign(b.ship, { x: me.ship.x, y: me.ship.y + 2700, u: 0, v: 0 });
    expect(say(s, "recall the cutter")).toMatch(/a lantern shown toward her/);
    for (let i = 0; i < 4; i++) say(s, "wait 1");
    expect(officerOf(w)!.duty).toBe("returning");
  }, 60_000);
});

describe("following us on her way back", () => {
  it("the ship hove to, she takes it that we wait for her, and comes alongside of herself", () => {
    const { s, w } = cutterOff("returning"); told(w, { kind: "follow" }); Object.assign(ours(w).ship, { heading: 45, u: 2 }); say(s, "wait 1"); say(s, "heave to");
    let all = ""; for (let i = 0; i < 30 && !back(w); i++) all += say(s, "wait 1");
    expect(back(w)).toBe(true); expect(all).toMatch(/We're stopped, sir, and the cutter's coming in alongside\./);
  }, 60_000);
  it("sent out to follow us, and not on her way back, she keeps her station while we lie to", () => {
    const { s, w } = cutterOff("leading"); told(w, { kind: "follow" }); say(s, "heave to");
    expect(home(s, 20)).toBeNull();
  }, 60_000);
});

describe("overdue", () => {
  it("is not said of a boat in plain sight, nor of one the captain has given other orders", () => {
    const { s, w } = cutterOff("returning"); officerOf(w)!.due = w.t + 60; told(w, { kind: "heave-to" });
    let all = ""; for (let i = 0; i < 5; i++) all += say(s, "wait 1");
    expect(all).not.toMatch(/overdue/);
  });
});
