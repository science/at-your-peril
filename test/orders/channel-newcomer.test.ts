/**
 * The pilot's channel as a newcomer played it (docs/review/pilots-channel-newcomer.md, 2026-12-27): his plain words read, and the officers' answers
 * that misled him put right. Each test is a thing that stopped him.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { PILOTS_ENTRY } from "../../src/coast/pilots-bay.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const session = (w: World = start()): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const LOST = /don't understand|Which mark/;

describe("his plain words", () => {
  it.each(["what's our situation?", "what is the situation?", "how do we stand?"])("%s is answered with what is to be done", (line) => {
    const said = say(session(), line);
    expect(said).not.toMatch(LOST);
    expect(said).toBe(say(session(), "what do we do now?"));
  });

  it("what should we do now? is the master's advice, as without the now", () => expect(say(session(), "what should we do now?")).toBe(say(session(), "what should we do?")));

  it.each([["a mile north of the entry", 0, 1852], ["at a mile to the north of the entry", 0, 1852]])("mark a waypoint %s", (where, dx, dy) => {
    const s = session();
    expect(say(s, `mark a waypoint ${where}`)).toMatch(/The entry's on no chart, sir/);
    say(s, "lay off the entry for me");
    expect(say(s, `mark a waypoint ${where}`)).toMatch(/Marked on the chart as waypoint P/);
    const p = s.clock.world.waypoints![0]!;
    expect(Math.hypot(p.x - PILOTS_ENTRY.x - dx, p.y - PILOTS_ENTRY.y - dy)).toBeLessThan(150);
  });

  it("mark a waypoint three cables west of the spire, called the turn", () => {
    const s = session(), spire = s.clock.world.channel!.marks.find((m) => m.id === "spire")!;
    say(s, "mark a waypoint three cables west of the spire called the turn");
    expect(s.clock.world.waypoints).toMatchObject([{ name: "the turn" }]);
    const p = s.clock.world.waypoints![0]!;
    expect(p.x).toBeCloseTo(spire.x - 555.6, -1); expect(p.y).toBeCloseTo(spire.y, -1);
  });

  it.each([["wait 3 minutes", 180], ["wait for three minutes", 180], ["wait a quarter of an hour", 900], ["wait half a minute", 30]])("%s", (line, s_) => {
    const s = session(), t = s.clock.world.t;
    say(s, line);
    expect(s.clock.world.t - t).toBe(s_);
  });

  it("send the jolly boat to the bar with the pilot; send both boats for the soldiers", () => {
    const s = session();
    expect(say(s, "send the jolly boat to the bar with the pilot")).toBe(say(session(), "send the jolly boat to the bar with a lantern"));
    const both = say(session(), "send both boats for the soldiers");
    expect(both).not.toMatch(LOST);
    expect(both).toBe(say(session(), "send the cutter for the soldiers and send the jolly boat for the soldiers"));
  });

  it("are we at the entry, and how do we get to it, are answered of the entry marked", () => {
    const s = session(); say(s, "where is the entry?");
    expect(say(s, "are we at the entry?")).toBe(say(s, "where is the entry?"));
    expect(say(s, "how do we get to the entry?")).toMatch(/must lay it off/);
    say(s, "lay off the entry for me");
    expect(say(s, "are we at the entry?")).toBe(say(s, "where is the entry?"));
    expect(say(s, "how do we get to the entry?")).toBe(say(s, "how do we beat up to the entry?"));
  });

  it("get her off the sand is answered with what the master would do", () => {
    const aground = () => { const s = session(); ours(s.clock.world).ship.aground = { since: 0, at: "midships", lacking: 0.3, borne: 0.1, bottom: "sand" }; return s; };
    for (const line of ["get her off", "get us off", "how do we get off the sand?", "how do we get her off?", "press her off"]) expect(say(aground(), line), line).toBe(say(aground(), "what would you advise?"));
  });
});
