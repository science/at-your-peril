/**
 * The jolly boat in the pilot's channel, with a pole and a dark lantern (docs/design/the-pilots-channel.md, PC7): lying at the bar as
 * a mark, or leading at two hundred yards; the friends' light astern; the line between the two; and the boat picked up.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { channelLights, guideChecks } from "../../src/orders/channel-lead.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { pilotChecks } from "../../src/orders/pilot-counsel.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** Out of the pool in the dark, the passengers ashore: she stands on the line, or `off` metres to the east of it, going out. */
function outward(along: number, off = 0, u = 1): World {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading: PILOTS_LINE + 180, u, v: 0 });
  w.t = at(18, 20);
  me.lights = "darkened";
  w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore";
  return w;
}
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const guide = (s: Session) => s.clock.world.channel!.guide!;
const until = (s: Session, done: () => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(); i++) said += `\n${say(s, "wait 1")}`; return said; };

describe("the jolly boat sent to lie at the bar", () => {
  it("goes with the pilot in her, down the line, and shows her light when she is there", () => {
    const s = session(outward(-40, 0, 0));
    say(s, "let go the anchor");
    expect(channelLights(s.clock.world)).toEqual([]);
    expect(say(s, "send the jolly boat to the bar with a lantern")).toMatch(/jolly boat, aye aye, sir.*pilot.*dark lantern.*minutes/s);
    const said = until(s, () => guide(s).stage === "lying", 45);
    expect(guide(s).stage).toBe("lying");
    expect(said).toMatch(/jolly boat's light/);
    const p = byTheLine(guide(s));
    expect(Math.abs(p.off)).toBeLessThan(5);
    expect(p.along).toBeLessThan(-1900);
    expect(channelLights(s.clock.world).map((l) => l.id)).toEqual(["jolly-boat", "astern"]);
  }, 60_000);

  it("while she is away the pilot says nothing, for he is in her", () => {
    const s = session(outward(-1000, 60));
    s.clock.world.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2000) };
    expect(pilotChecks(s.clock.world)).toEqual([]);
    expect(say(s, "what does the pilot say?")).toMatch(/pilot's in the jolly boat/i);
  });

  it("her light and the friends' are in the captain's sight, by name, and on the god view", () => {
    const w = outward(-900);
    w.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2000) };
    const seen = captainFrame(w).lights!.map((l) => l.name);
    expect(seen).toContain("the jolly boat's light");
    expect(seen).toContain("the friends' light on the white rock");
    expect(snapshot(w).lanterns!.map((l) => l.id)).toEqual(expect.arrayContaining(["jolly-boat", "astern"]));
  });
});

describe("the line between the two lights", () => {
  const by = (off: number) => { const w = outward(-900, off); ours(w).crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 }; w.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2000) }; return w; };
  it("how do the lights stand? opposite each other on the line, and both to one side of us off it", () => {
    expect(say(session(by(0)), "how do the lights stand?")).toMatch(/opposite each other/);
    expect(say(session(by(50)), "how do the lights stand?")).toMatch(/both lie to larboard, sir: I judge us fifty yards off the line\. She wants to go to the west/);
    expect(say(session(by(-140)), "how do the lights stand?")).toMatch(/starboard.*a hundred and fifty yards off the line/);
    expect(say(session(by(-50)), "how do the marks stand?")).toMatch(/both.*starboard.*to the east/);
  });
  it("the master calls it when they open, and is silent on the line", () => {
    const kinds = (w: World) => guideChecks(w).map((f) => f.kind);
    expect(kinds(by(0))).not.toContain("lights-open");
    expect(guideChecks(by(40)).find((f) => f.kind === "lights-open")).toMatchObject({ role: "master", facts: { toward: "west" } });
    expect(guideChecks(by(-40)).find((f) => f.kind === "lights-open")).toMatchObject({ facts: { toward: "east" } });
  });
});

describe("the jolly boat leading", () => {
  it("keeps two hundred yards ahead on the line as the ship comes on", () => {
    const s = session(outward(-300));
    s.clock.world.channel!.guide = { stage: "alongside", want: "lead", ...onTheLine(-300) };
    expect(say(s, "have the jolly boat lead us out")).toMatch(/two hundred yards/);
    until(s, () => guide(s).stage === "leading", 12);
    expect(guide(s).stage).toBe("leading");
    const ahead = () => byTheLine(ours(s.clock.world).ship).along - byTheLine(guide(s)).along;
    say(s, "wait 1");
    expect(ahead()).toBeGreaterThan(150);
    expect(ahead()).toBeLessThan(220);
    expect(Math.abs(byTheLine(guide(s)).off)).toBeLessThan(10);
  }, 60_000);
});

describe("the ship coming up on her as she leads", () => {
  const near = (along: number, gap: number) => {
    const s = session(outward(along, 0, 1));
    say(s, "take in all sail");
    s.clock.world.channel!.guide = { stage: "leading", want: "lead", ...onTheLine(along - gap) };
    return say(s, "wait 1");
  };
  it("is told in the channel, and not when she has stopped at the bar for us to pass", () => {
    expect(near(-900, 40)).toMatch(/coming up on the jolly boat/);
    expect(near(-1960, 55)).not.toMatch(/coming up on the jolly boat/);
  });
});

describe("the jolly boat brought home", () => {
  it("comes alongside of herself once the ship is over the bar, and is not left behind", () => {
    const s = session(outward(-2120, 0, 0));
    s.clock.world.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2000) };
    const said = say(s, "take in all sail") + until(s, () => guide(s).stage === "alongside", 15);
    expect(said).toMatch(/jolly boat's alongside/i);
    expect(pilotChecks(s.clock.world)).toBeDefined();
    expect(channelLights(s.clock.world)).toEqual([]);
  }, 60_000);
  it("is called back by the captain's word", () => {
    const s = session(outward(-600, 0, 0));
    s.clock.world.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2000) };
    expect(say(s, "recall the jolly boat")).toMatch(/jolly boat/);
    expect(guide(s).stage).toBe("coming");
  });
});

describe("the master's suggestion", () => {
  it("is made at anchor with the passengers gone in, and a yes sends her", () => {
    const w = outward(-40, 0, 0), s = session(w);
    Object.assign(soldiersOf(w)!, { where: "ship" }); soldiersOf(w)!.ferried!.aboard = soldiersOf(w)!.count; // the soldiers brought off, and the boat free (ferry.test.ts has her at the beach)
    say(s, "take in all sail"); say(s, "let go the anchor"); say(s, "wait 2"); say(s, "out sweeps"); say(s, "steer north by west");
    let said = until(s, () => s.clock.world.officers.inquiry?.kind === "jolly-offered", 25);
    expect(said).toMatch(/Penhallow \(Master\): .*jolly boat.*lantern.*Shall I send her/s);
    said = say(s, "yes");
    expect(said).toMatch(/jolly boat, aye aye/i);
    expect(guide(s).stage).not.toBe("alongside");
  }, 60_000);
  it("in another level there is no channel to send her down", () => {
    const w = start(); delete w.channel;
    expect(say(session(w), "send the jolly boat to the bar with a lantern")).toMatch(/no channel/);
  });
});
