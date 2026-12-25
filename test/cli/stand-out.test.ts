/**
 * T187 item 3 (docs/review/mission-2-nights-played.md, choice 3): "stand out to sea" is an order. The master chooses the
 * course that takes her clear of the land, over clear water by his chart, runs three miles on it and says so. With the
 * boat away or the people still aboard, the first lieutenant says what is left undone.
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { seawardCourse } from "../../src/orders/pilotage.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { frigateAtSea } from "../orders/support.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const STANDS = /Master: Aye aye, sir\. I'll stand her out to sea: ([NESW][A-Za-z ]*), and (?:3|three) miles of it will give us an offing\./;
/** The landing on the 29th, she put `nm` north of the bay's origin (the cove lies a third of a mile south of it). */
function off(nm: number): { s: Session; w: World } {
  const s = createSession(landingLevel(1, 29), { autoPause: "off" }), w = s.clock.world;
  ours(w).ship.x = 0;
  ours(w).ship.y = nm * NAUTICAL_MILE;
  w.reckoned = undefined; // his reckoning is not what these test: he knows where she is
  return { s, w };
}

describe("stand out to sea (T187, 3)", () => {
  it("the master takes her off the land by a course she can lie, over clear water, and says when she has run it", () => {
    const { s, w } = off(1.5);
    expect(say(s, "stand out to sea")).toMatch(STANDS);
    const spec = ours(w).order!.spec;
    expect(spec).toMatchObject({ kind: "steer", distanceNm: 3, seaward: true });
    const y0 = ours(w).ship.y;
    let said = "";
    for (let i = 0; i < 90 && !/run our (?:3|three) miles/.test(said); i++) { if (w.officers.inquiry) execute(s, "no"); said += say(s, "wait 1"); }
    expect(said).toMatch(/We've run our (?:3|three) miles, sir/);
    expect(ours(w).ship.aground).toBeFalsy();
    expect(ours(w).ship.y).toBeGreaterThan(y0 + 1.2 * NAUTICAL_MILE); // the land lies to the south
  });

  for (const line of ["stand out", "stand off the land", "stand off shore", "make an offing", "get clear of the land", "take her out to sea", "head out to sea", "claw off the land", "stand away from the land", "stand off from the shore", "put to sea"]) {
    it(`"${line}" is the same order`, () => {
      expect(say(off(1.5).s, line)).toMatch(STANDS);
    });
  }

  it("the passengers still aboard, the first lieutenant says so, and how the night is left; the night goes on", () => {
    const { s, w } = off(1.5);
    expect(say(s, "stand out to sea")).toMatch(/First lieutenant: We've the passengers aboard still, sir\. \(come back tomorrow leaves it for tonight\)/);
    expect(w.service!.ended).toBeUndefined();
  });

  it("the boat away, he says that she is not back", () => {
    const { s, w } = off(1);
    say(s, "hoist out the cutter");
    say(s, "wait 12");
    if (w.officers.inquiry) say(s, "no");
    w.service!.lightAsked = true; // his question of the friends' light is not what this tests
    say(s, "land the passengers at the cove");
    say(s, "wait 5");
    expect(say(s, "stand out to sea")).toMatch(/First lieutenant: The cutter's not back to us, sir\./);
  });

  it("the passengers ashore and the boat aboard, it ends the night, and he says so; at anchor too, but not aground", () => {
    for (const how of ["under way", "at anchor", "aground"] as const) {
      const { s, w } = off(1.5);
      w.shoreParties!.find((p) => p.id === w.service!.party)!.where = "ashore";
      w.service!.ended = "landed";
      if (how === "at anchor") ours(w).crew.moored = true as never;
      if (how === "aground") ours(w).ship.aground = { bottom: "sand", at: "forefoot", lacking: 1 } as never;
      const said = say(s, "stand out to sea");
      if (how === "aground") { // told how to leave her for the night (T218): it could not be ended at all
        expect(s.dayEnded, said).toBe(false);
        expect(said).toMatch(/fast ashore.*come back tomorrow/);
        expect(say(s, "come back tomorrow")).toMatch(/night is over: the passengers are ashore, and she lies fast ashore/);
        expect(s.dayEnded).toBe(true);
        continue;
      }
      expect(said).toMatch(/Master: Aye aye, sir\. I'll stand her out to sea, and have her out of sight of the land by daylight\./);
      expect(said).toMatch(/\(The night is over: the passengers are ashore\. Quit to leave it\.\)/);
      expect(s.dayEnded).toBe(true);
    }
  });

  it("at anchor, he asks to weigh first, as for any course", () => {
    const { s, w } = off(1400 / NAUTICAL_MILE);
    say(s, "have the cables bent");
    say(s, "come to an anchor");
    for (let i = 0; i < 40 && !ours(w).crew.moored; i++) { if (w.officers.inquiry) say(s, "no"); say(s, "wait 1"); }
    expect(ours(w).crew.moored).toBeTruthy();
    expect(say(s, "stand out to sea")).toMatch(/weigh first/);
  });

  it("with no land by, there is nothing to stand off from", () => {
    const s = createSession(frigateAtSea({ heading: 90, speedKn: 6 }), { autoPause: "off" });
    expect(say(s, "stand out to sea")).toBe("Master: There's no land near us to stand off from, sir. Give me a course.");
  });

  it("the course is one she can lie, and clear for the run, wherever the wind", () => {
    for (let wind = 0; wind < 360; wind += 45) {
      const w = anchorageLevel(1), v = ours(w);
      w.wind.meanDir = wind;
      const heading = seawardCourse(w, v);
      expect(heading, `wind ${wind}`).not.toBeNull();
      const twa = Math.abs(((heading! - wind + 540) % 360) - 180);
      expect(twa, `wind ${wind}`).toBeGreaterThanOrEqual(v.crew.weatherliness.closeHauledTwa - 1);
    }
  });
});
