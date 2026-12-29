/** "What's our heading?" and "which way is she pointing?": asked in a captain's own words (docs/review/mission-2-rehearsal.md), and answered from what the ship knows. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const session = (w: World = start()): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const inPool = (): Session => {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  delete w.reckoned; delete w.channel!.planning; w.t = 9.5 * 3600;
  Object.assign(tackleOf(me)[0]!, { where: "down", x: me.ship.x, y: me.ship.y, scope: 60, bitted: true, brokenOut: false });
  me.crew.moored = { x: me.ship.x, y: me.ship.y } as never;
  return session(w);
};

describe("which way she is heading, asked", () => {
  it.each(["What's our heading?", "what is her heading now?", "heading?", "What's our course?", "What course are we steering?", "what course are we on?", "What heading are we on?", "Which way are we heading?", "which way are we going?",
    "Which way is she pointing?", "where is she pointing?", "Which way are we facing?", "Which way is she pointing, and has she got as far round as I asked?", "Is her head pointing the way I wanted? She doesn't look it.",
    "How does she head?", "How's her head?", "Which way does her head lie?", "where's her head now?", "Has her head come round yet?", "is she pointing the right way?", "are we on our course?", "are we on course?"])("%s", (line) => {
    const r = interpretOffline(line, contextFor(start())).reply;
    expect(r.kind === "directive" ? r.directive.intent : r.kind).toEqual({ kind: "ask", about: "heading" });
  });
  it.each(["heading south", "which way is the pool?", "which way is the wind?", "are we going aground?", "which way is the tide going?", "what course should we steer?", "which way should we go?"])("not \"%s\"", (line) => {
    const r = interpretOffline(line, contextFor(start())).reply;
    expect(r.kind === "directive" ? r.directive.intent : r.kind).not.toEqual({ kind: "ask", about: "heading" });
  });
});

it("with another vessel spoken of, \"she\" is that vessel, and \"we\" are not", () => {
  const ctx = { ...contextFor(start()), service: undefined, named: "hoy", vessels: ["hoy"] };
  const of = (line: string) => { const r = interpretOffline(line, ctx).reply; return r.kind === "directive" && r.directive.intent.kind === "ask" ? r.directive.intent.about : null; };
  expect(of("which way is she heading?")).not.toBe("heading"); expect(of("which way are we heading?")).toBe("heading");
});

describe("and answered", () => {
  it("on her course, and coming to it", () => {
    const s = session(), w = s.clock.world, me = ours(w).ship; say(s, "steer south"); me.u = 3; w.ships[0]!.crew.manoeuvre = null;
    Object.assign(me, { heading: 180 }); expect(say(s, "what's our heading?")).toMatch(/Officer of the watch.*: Her head's south, sir, and that's her course\./i);
    Object.assign(me, { heading: 135 }); expect(say(s, "which way is she pointing?")).toMatch(/Her head's southeast, sir\. Her course is south, and she's not on it yet\./);
  });
  it("the master has her", () => { const s = session(); say(s, "lay off the entry for me"); say(s, "make for the entry"); say(s, "wait 2"); expect(say(s, "what's our heading?")).toMatch(/Her head's [a-z ]+, sir.*The master has the helm, to make for the entry\./); });
  it("full and by, she has no course", () => { const s = session(); say(s, "full and by on the larboard tack"); say(s, "wait 3"); expect(say(s, "what course are we on?")).toMatch(/full and by on the larboard tack/); });
  it("at her anchor: as she lies, and as far as the sweeps have brought her", () => {
    const s = inPool(), me = ours(s.clock.world);
    expect(say(s, "which way is she pointing?")).toMatch(/Her head's [a-z ]+, sir, as she lies to her anchor\./);
    say(s, "turn her head out"); say(s, "wait 6");
    expect(say(s, "has her head come round yet?")).toMatch(/she's to come to north by west: the sweeps are bringing her round/);
    me.ship.heading = 349; expect(say(s, "is her head pointing the way I wanted?")).toMatch(/where you wanted it, and the sweeps are holding it there/);
  });
  it("on the ground", () => { const s = inPool(); ours(s.clock.world).ship.aground = { since: 0 } as never; expect(say(s, "how does she head?")).toMatch(/she's fast on the ground/); });
});
