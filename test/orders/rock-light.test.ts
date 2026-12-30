/** A lantern on the white rock, for the captain who thinks to ask for one (src/orders/rock-light.ts; the user, 2026-12-29). */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { rockLit } from "../../src/orders/channel.ts";
import { channelLights } from "../../src/orders/channel-lead.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptGame, keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const until = (s: Session, done: (w: World) => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(s.clock.world); i++) said += `\n${say(s, "wait 1")}`; return said; };
const inPool = (t: number): Session => {
  const w = start(), me = ours(w), out = PILOTS_LINE + 180;
  Object.assign(me.ship, onTheLine(0, 0), { heading: out, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: out };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  soldiersOf(w)!.place = "cove";
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  say(s, "let go the anchor"); say(s, "out sweeps"); say(s, "steer north by west");
  return s;
};
const pool = keptGame(() => inPool(at(17, 50)), () => "");
const ASK = "ask the soldiers to put a lantern on the white rock";

describe("asked for", () => {
  const read = (line: string) => { const r = interpretOffline(line, contextFor(pool().s.clock.world)).reply; return r.kind === "directive" ? r.directive.intent.kind : r.kind; };
  for (const line of [ASK, "could the soldiers put a light on that white rock for us", "have a lantern hung on the rock", "send word to the beach to set a lantern on the white rock", "get the friends to light the rock", "I want a light on the white rock to steer by",
    "tell the cutter to take a lantern in for the white rock", "leave a lantern at the rock"]) it(line, () => expect(read(line)).toBe("rock-light"));
  for (const line of ["is there a light on the white rock?", "what does the white rock bear?", "how do the lights stand?", "send the jolly boat to the bar with a lantern", "show one light to the shore"]) it(`not ${line}`, () => expect(read(line)).not.toBe("rock-light"));
});

describe("done", () => {
  it("the lantern goes in the next boat, is carried round, and burns till morning", () => {
    const { s } = pool(), w = s.clock.world;
    expect(say(s, ASK)).toMatch(/first boat that goes in.*quarter of an hour/s);
    until(s, () => false, 3); expect(w.channel!.rock!.burns).toBeUndefined();
    say(s, "send the jolly boat for the soldiers");
    const said = until(s, rockLit, 45);
    expect(rockLit(w)).toBe(true); expect(said).toMatch(/light on the white rock, sir/);
    expect(channelLights(w).map((l) => l.id)).toEqual(["astern"]);
    expect(say(s, "how do the lights stand?")).toMatch(/light on the white rock bears south by east, sir: she's on the line/);
    expect(say(s, ASK)).toMatch(/burning now/);
    w.t += 3 * 3600; expect(rockLit(w)).toBe(true);
  }, 90_000);
  it("a boat that has left the ship already has not got it", () => {
    const { s } = pool(), w = s.clock.world;
    say(s, "send the jolly boat for the soldiers"); until(s, () => soldiersOf(w)!.ferried!.jolly?.stage === "in", 10); say(s, "wait 2");
    expect(say(s, ASK)).toMatch(/next boat that goes in/);
    until(s, () => soldiersOf(w)!.ferried!.jolly?.stage === "out", 20);
    expect(w.channel!.rock!.burns).toBeUndefined();
  }, 90_000);
  it("with nobody ashore, or no water for a boat, he says so", () => {
    const { s } = pool(); s.clock.world.t = at(20, 30); expect(say(s, ASK)).toMatch(/no water left for a boat/);
    const gone = pool().s; soldiersOf(gone.clock.world)!.where = "ship"; expect(say(gone, ASK)).toMatch(/nobody ashore/);
  });
  it("at the mill it would be seen by others", () => expect(say(pool().s, "have a lantern put at the mill")).toMatch(/road by the mill/));
});

describe("nobody speaks of it", () => {
  it("not the master when he offers the jolly boat, nor she when she is there, nor anybody asked", () => {
    const { s } = pool(); let said = say(s, "send the jolly boat to the bar with a lantern");
    said += until(s, (w) => w.channel!.guide!.stage === "lying", 45);
    for (const q of ["what would you advise?", "what do I do now?", "how do the lights stand?", "help marks", "how do we get out?"]) said += say(s, q);
    expect(said).toMatch(/jolly boat's light/);
    expect(said).not.toMatch(/(?:light|lantern)[^.]*\bon the (?:white )?rock/i);
  }, 90_000);
});
