/**
 * All three of the sloop's boats out and towed astern (docs/design/all-her-boats.md, 1; the user, 2026-12-30: "check that it's possible to tow multiple boats"), in one order and one by
 * one. The hands are at one boat at a time, and the others wait their turns; the first lieutenant answers for each. Played through the REPL as the player types it.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { toKnots } from "../../src/core/units.ts";
import { waiting } from "../../src/crew/boats.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { createWorld, ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { knownLevel } from "../support/briefed.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";

const CUTTER = "first-cutter", JOLLY = "jolly-boat", LAUNCH = "launch", ALL = [CUTTER, JOLLY, LAUNCH];
const say = (s: Session, line: string) => execute(s, line).join("\n");
const world = (s: Session) => s.clock.world;
const boats = (s: Session) => ours(world(s)).boats;
const sloop = (speedKn = 0) => createSession(createWorld({ cls: ALBATROSS, name: "Pelican", preset: speedKn ? "topsails" : "bare poles", heading: 270, speedKn, wind: { from: 0, kn: 8.5 }, seed: 1, weatherliness: F5_WEATHERLINESS }));
const channel = () => {
  const r = knownLevel(startLevel("pilots-channel", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  delete r.session.clock.world.channel?.planning;
  return r.session;
};
const inTow = (w: World) => ALL.filter((id) => officerOf(w, id)?.duty === "in-tow");
const until = (s: Session, done: (w: World) => boolean, seconds: number) => { sail(world(s), seconds, () => done(world(s))); expect(done(world(s))).toBe(true); };
const towed = (speedKn = 0) => { const s = sloop(speedKn); say(s, "tow all three boats"); until(s, (w) => inTow(w).length === 3, 1500); sail(world(s), 5); return s; };
const astern = (w: World, id: string) => -worldToBody(ours(w).ship, boatVessel(w, id)!.ship).x;

describe("the order for all three", () => {
  it.each(["tow the boats", "tow all three boats", "tow all the boats", "tow all our boats astern", "hoist out all the boats and tow them", "take all the boats in tow", "tow the cutter, the jolly boat and the launch",
    "put all the boats in the water and tow them astern", "veer all the boats astern", "get all three boats out and tow them behind us"])("%s", (line) => {
    for (const s of [sloop(), channel()]) {
      const said = say(s, line);
      expect(said).toMatch(/Hoist out the cutter and veer her astern, aye aye, sir\./);
      expect(said).toMatch(/The jolly boat after her, aye aye, sir: she'll be veered astern of the cutter in [\w-]+ minutes\./);
      expect(said).toMatch(/The launch after the jolly boat, aye aye, sir: she'll be veered astern of the jolly boat in [\w-]+ minutes\./);
      expect(boats(s).work).toMatchObject({ boat: CUTTER, kind: "hoist-out" });
      expect(waiting(boats(s)).map((x) => [x.boat, x.tow])).toEqual([[JOLLY, true], [LAUNCH, true]]);
    }
  }, 60_000);

  it("both boats are the cutter and the jolly boat", () => {
    const s = sloop();
    say(s, "tow both boats");
    expect(waiting(boats(s)).map((x) => x.boat)).toEqual([JOLLY]);
  });

  it("one by one, the third waits after the second and is not refused", () => {
    const s = sloop();
    say(s, "tow the cutter"); say(s, "tow the jolly boat");
    expect(say(s, "tow the launch")).toMatch(/The launch after the jolly boat, aye aye, sir/);
    expect(say(s, "status")).toMatch(/the jolly boat after her, to tow astern, and the launch after the jolly boat/);
    expect(say(s, "tow the launch")).toBe("First lieutenant: The launch waits her turn, sir, after the jolly boat.");
  });

  it("hoist out all the boats: every one, and he says so; the launch and the jolly boat astern and the cutter alongside", () => {
    for (const s of [sloop(), channel()]) {
      if (world(s).channel) say(s, "heave to");
      const said = say(s, "hoist out all the boats");
      for (const b of ["cutter", "jolly boat", "launch"]) expect(said).toContain(b);
      until(s, (w) => inTow(w).length === 2 && ours(w).boatRope?.vessel === CUTTER && !boats(s).work, 1800);
      expect(inTow(world(s))).toEqual([JOLLY, LAUNCH]);
    }
  }, 60_000);

  it("ready all three boats: each cleared away, with her crew", () => {
    const s = sloop();
    expect(say(s, "ready all three boats")).toMatch(/The launch after the jolly boat, aye aye, sir: she'll be ready to hoist out in four minutes/);
    until(s, () => ALL.every((id) => boats(s).boats[id]!.stage === "cleared away"), 400);
  });

  it("belay the boats: all three stopped and named", () => {
    const s = sloop();
    say(s, "tow all three boats");
    expect(say(s, "belay the boats")).toMatch(/Belay hoisting out the cutter, the jolly boat and the launch, aye aye, sir\./);
    expect(waiting(boats(s))).toEqual([]);
  });
});

describe("three in tow", () => {
  it("each lies on her own painter astern of the one before, clear of her and of our stern", () => {
    const s = towed(), w = world(s);
    const at = [CUTTER, JOLLY, LAUNCH].map((id) => ({ from: astern(w, id) - boatVessel(w, id)!.cls.hull.lwl / 2, to: astern(w, id) + boatVessel(w, id)!.cls.hull.lwl / 2 }));
    expect(at[0]!.from).toBeGreaterThan(ours(w).cls.hull.lwl / 2 + 5);
    expect(at[1]!.from).toBeGreaterThan(at[0]!.to + 5);
    expect(at[2]!.from).toBeGreaterThan(at[1]!.to + 5);
  });

  it("where are the boats? names each of the three", () => {
    for (const s of [towed(), (() => { const c = channel(); say(c, "heave to"); say(c, "tow all three boats"); until(c, (w) => inTow(w).length === 3, 2400); return c; })()]) {
      const said = say(s, "where are the boats?");
      for (const b of ["cutter", "jolly boat", "launch"]) expect(said.toLowerCase()).toContain(`the ${b}`);
      expect(said).not.toMatch(/launch[^.]*aboard/);
    }
  }, 60_000);

  it("each is in the captain's frame, in tow, by day and in the dark, and in the god view's", () => {
    const s = towed(), w = world(s);
    const seen = () => captainFrame(w).things.filter((t) => t.towed).map((t) => [t.id, t.clarity > 0]);
    expect(seen()).toEqual([[CUTTER, true], [JOLLY, true], [LAUNCH, true]]);
    const c = channel(), n = world(c); n.t = 11.5 * 3600; // half past seven in the evening, in November
    say(c, "heave to"); say(c, "tow all three boats"); until(c, (x) => inTow(x).length === 3, 2400);
    expect(captainFrame(n).things.filter((t) => t.towed).map((t) => t.name)).toEqual(["the cutter", "the jolly boat", "the launch"]);
    expect(snapshot(w).ships[0]!.boats!.filter((b) => b.towed).map((b) => b.id).sort()).toEqual([CUTTER, JOLLY, LAUNCH]);
    expect(snapshot(w).ships.filter((x) => x.going === "tow").map((x) => x.id).sort()).toEqual([CUTTER, JOLLY, LAUNCH]);
  }, 60_000);

  it("empty, going at our speed: nobody pulls an oar in her", () => {
    const s = towed(), w = world(s);
    say(s, "make sail topsails"); say(s, "steer west"); sail(w, 600);
    expect(toKnots(ours(w).ship.u)).toBeGreaterThan(3);
    for (const id of ALL) expect(captainFrame(w).things.find((t) => t.id === id)!.boat!.going).toBe("lying");
  });

  it("hoist in all the boats: one after another, till all three are stowed", () => {
    const s = towed();
    const said = say(s, "hoist in all the boats");
    for (const b of ["cutter", "jolly boat", "launch"]) expect(said).toContain(b);
    until(s, (w) => ALL.every((id) => ours(w).boats.boats[id]!.stage === "stowed"), 3000);
  });

  it("one hauled up: those astern of her come up to their places by degrees, and none jumps through another", () => {
    const s = towed(), w = world(s), at = () => Object.fromEntries([JOLLY, LAUNCH].map((id) => [id, astern(w, id)]));
    let was = at();
    say(s, "haul up the cutter");
    for (let i = 0; i < 240; i++) {
      sail(w, 0.5);
      const now = at();
      for (const id of [JOLLY, LAUNCH]) expect(Math.abs(now[id]! - was[id]!)).toBeLessThan(1.5);
      expect(now[LAUNCH]! - now[JOLLY]!).toBeGreaterThan(8);
      was = now;
    }
    expect(astern(w, JOLLY)).toBeCloseTo(ours(w).cls.hull.lwl / 2 + 15, 0);
    // Veered astern again, she lies last of the three, and the others keep their places.
    say(s, "tow the cutter"); sail(w, 5);
    expect(astern(w, CUTTER)).toBeGreaterThan(astern(w, LAUNCH) + 8);
    expect(astern(w, JOLLY)).toBeCloseTo(was[JOLLY]!, 0);
  });

  it("at anchor, turning under sweeps, and going astern: none is lost, and none comes near our hull", () => {
    const s = (() => { const c = channel(); say(c, "heave to"); say(c, "tow all three boats"); until(c, (w) => inTow(w).length === 3, 2400); return c; })(), w = world(s);
    const clear = () => { expect(inTow(w)).toEqual(ALL); for (const id of ALL) expect(astern(w, id) - boatVessel(w, id)!.cls.hull.lwl / 2).toBeGreaterThan(ours(w).cls.hull.lwl / 2 + 5); };
    for (const line of ["take in all sail", "out sweeps", "turn her head to the north west", "lay all aback", "take in all sail", "let go the anchor"]) { say(s, line); for (let i = 0; i < 6; i++) { sail(w, 60); clear(); } }
  }, 60_000);

  it("each has her own drag, and three cost her more way than one", () => {
    const s = towed(), w = world(s), drag = (ours(w).ship.dragging ?? []).filter((d) => d.id.startsWith("towed-"));
    expect(drag.map((d) => d.id).sort()).toEqual(["towed-first-cutter", "towed-jolly-boat", "towed-launch"]);
    const speed = (boatsOut: string) => { const x = sloop(); if (boatsOut) say(x, boatsOut); sail(world(x), 1500); say(x, "make sail topsails"); say(x, "steer west"); sail(world(x), 1200); return toKnots(ours(world(x)).ship.u); };
    const none = speed(""), one = speed("tow the cutter"), three = speed("tow all three boats");
    expect(one).toBeLessThan(none);
    expect(three).toBeLessThan(one);
    expect(none - three).toBeLessThan(1); // a drag, and not an anchor
  });
});
