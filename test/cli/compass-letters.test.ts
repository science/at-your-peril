/**
 * T162 (the user's UAT, journal 2026-12-21T04-28-56-first-command, t 4515 and 5185.5): "N" was taken as "no" to an
 * open question. At sea a bare compass letter is always a course, and the question stays open; "s" is no longer the
 * status (it is south): "status" or "st".
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");
const steering = (s: Session) => (ours(s.clock.world).order?.spec as { kind: string; heading?: number } | undefined);
function askToQuarters(s: Session) {
  const w = s.clock.world;
  w.officers.inquiry = { kind: "to-quarters", role: "first-lieutenant", nature: "danger", facts: { object: "x", name: "the brig" }, proposal: { kind: "quarters", beat: "to" }, at: w.t, matter: "t162" };
}

describe("a compass letter alone is a course (T162)", () => {
  it("'N' with a question open steers north, and the question stays open", () => {
    const s = play();
    say(s, "E");
    askToQuarters(s);
    const out = say(s, "N");
    expect(steering(s)).toEqual({ kind: "steer", heading: 0 });
    expect(out).not.toMatch(/Very good, sir|No need/);
    expect(s.clock.world.officers.inquiry?.kind).toBe("to-quarters");
  });

  it("'n' in lower case is north as well", () => {
    const s = play();
    say(s, "w");
    askToQuarters(s);
    say(s, "n");
    expect(steering(s)).toEqual({ kind: "steer", heading: 0 });
    expect(s.clock.world.officers.inquiry?.kind).toBe("to-quarters");
  });

  it("'S' steers south, and is not the status", () => {
    const s = play();
    const out = say(s, "S");
    // South lies inside the wind at the start: the master says so, of a course S; it is not the status.
    expect(out).toMatch(/She'll not lie S, sir/);
    expect(out).not.toMatch(/^Heading|Wind:/m);
  });

  it("'st' gives the status", () => {
    const s = play();
    expect(say(s, "st")).toEqual(say(s, "status"));
  });

  it("'no' still answers the question", () => {
    const s = play();
    askToQuarters(s);
    say(s, "no");
    expect(s.clock.world.officers.inquiry).toBeFalsy();
  });
});
