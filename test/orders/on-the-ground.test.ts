/**
 * On the ground, as the captain is told of it and as sail serves her there (the user's UAT, 2026-12-28): which side the bank is and the
 * water on either; "aground" told apart from "nothing under the keel"; and sail made to press her off, with the wind off the bank.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, onTheLine } from "../../src/coast/pilots-bay.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { keelOnGround } from "../../src/sailing/ground.ts";
import { draughtOf } from "../../src/orders/lighten.ts";
import { FATHOM, keepCast } from "../../src/orders/lead.ts";
import { bankSide } from "../../src/orders/on-the-ground.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { soundingLines } from "../../src/present/soundings.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { isSet } from "../../src/ship/ship.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));

/** Lying along the bank on that side of the channel at twenty-four minutes to five, so much water short (m), no sail set and no way on her. */
function lying(side: "east" | "west", short: number): World {
  const w = start(), me = ours(w), by = side === "east" ? 1 : -1;
  w.t = (16 - 8) * 3600 + 36 * 60;
  let off = 40;
  while (depthAt(w, onTheLine(-700, by * off)) > draughtOf(me) - short && off < 90) off += 0.1;
  Object.assign(me.ship, onTheLine(-700, by * off), { heading: 173, u: 0, v: 0, r: 0, heel: 0 });
  me.crew.helm.order = { kind: "course", heading: 173 };
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  delete w.reckoned; delete w.channel!.planning;
  return w;
}
it("how long she lay there is kept once she floats, the longest time of any", () => {
  const w = lying("west", 0.1), me = ours(w);
  stepWorld(w); expect(me.ship.aground).toBeTruthy();
  me.ship.aground!.since = w.t - 3600; const from = me.ship.aground!.since;
  Object.assign(me.ship, onTheLine(-700, 0)); stepWorld(w);
  expect(me.ship.aground).toBeFalsy(); expect(me.layAground!.from).toBe(from); expect(me.layAground!.to - from).toBeGreaterThanOrEqual(3600);
});
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("which side the ground is", () => {
  it("is to starboard on the west bank as she heads in, and to larboard on the east", () => {
    expect(bankSide(lying("west", 0.1), ours(lying("west", 0.1)))).toBe("starboard");
    const e = lying("east", 0.1);
    expect(bankSide(e, ours(e))).toBe("larboard");
    const mid = lying("west", 0.1); Object.assign(ours(mid).ship, onTheLine(-700, 0));
    expect(bankSide(mid, ours(mid))).toBeNull();
  });
  it("is told as she takes the ground", () => {
    const w = lying("west", 0.1);
    let told: string | null = null;
    for (let i = 0; i < 20 && !told; i++) for (const e of stepWorld(w)) if (e.type === "Grounded") told = describeEvent(e, w);
    expect(told).toMatch(/She's taken the ground, sir, .* on sand: the bank's to starboard, and the deeper water to larboard\.$/);
  });
  it("is told to a captain who asks whether she is aground, with the water on either side in feet", () => {
    const w = lying("west", 0.15); for (let i = 0; i < 4; i++) stepWorld(w);
    expect(say(session(w), "are we aground?")).toMatch(/fast on the sand.*\. There's (\w+) feet of water to starboard of her, and \w+ to larboard\./);
  });
});

describe("the slate, aground and nearly so", () => {
  it("says that she is aground, where, and the water on either side, and does not give the last cast's water under her keel", () => {
    const w = lying("west", 0.15); for (let i = 0; i < 4; i++) stepWorld(w);
    const lines = soundingLines(w);
    expect(lines[0]).toMatch(/^AGROUND amidships, on sand; the bank to starboard$/);
    expect(lines[1]).toMatch(/^Water: \d+ ft to starboard, \d+ ft to larboard$/);
    expect(lines.join("\n")).not.toMatch(/under the keel/);
  });
  it("afloat with none to spare, says that and not that she is aground", () => {
    const w = start(), me = ours(w);
    Object.assign(me.ship, onTheLine(-700, 0)); w.t = 8.6 * 3600;
    keepCast(me, { t: w.t, x: me.ship.x, y: me.ship.y, fathoms: Math.round((draughtOf(me) / FATHOM) * 4) / 4, bottom: "sand" });
    expect(soundingLines(w)[0]).toMatch(/^Lead: 1¾ fathoms, sand, afloat, with nothing to spare under the keel \(just now\)$/);
    expect(soundingLines(w).join("\n")).not.toMatch(/AGROUND/);
  });
});

describe("sail, to press her off", () => {
  /** Minutes till she is afloat and five metres off toward the deep water; null, not in twenty-five. */
  const clears = (w: World): number | null => {
    const from = w.t, off = byTheLine(ours(w).ship).off;
    for (let i = 0; i < 3000; i++) { stepWorld(w); if (!ours(w).ship.aground && Math.abs(byTheLine(ours(w).ship).off) < Math.abs(off) - 5) return (w.t - from) / 60; }
    return null;
  };
  it("takes her off a bank to windward in half the time the tide would", () => {
    const bare = lying("west", 0.15), pressed = lying("west", 0.15);
    bare.officers.enabled = pressed.officers.enabled = false;
    say(session(pressed), "all plain sail");
    const without = clears(bare)!, with_ = clears(pressed)!;
    expect(with_).toBeLessThan(without * 0.6);
  }, 60_000);
  it("a course ordered aground leaves the sails as he ordered them, and the master says that she cannot turn yet", () => {
    const w = lying("west", 0.3), s = session(w); w.officers.enabled = false;
    for (let i = 0; i < 4; i++) stepWorld(w);
    say(s, "all plain sail");
    expect(say(s, "steer south")).toMatch(/Aye aye, sir.* But she's aground, and won't turn till she floats/);
    for (let i = 0; i < 600; i++) stepWorld(w);
    expect(isSet(ours(w).ship.sails["fore-course"]!)).toBe(true);
    expect(ours(w).crew.underWay ?? null).toBeNull();
  }, 60_000);
  it("lies over to leeward and draws less at ten degrees of heel, but not at twenty-five, when her bilge is the lowest of her", () => {
    const w = lying("west", 0.1), me = ours(w), hull = ALBATROSS.hull;
    const lacks = (heel: number) => keelOnGround(w, { ...me.ship, heel }, hull)?.lacking ?? 0;
    expect(lacks(0)).toBeCloseTo(0.1, 1);
    expect(lacks(0) - lacks(-10)).toBeGreaterThan(0.03);
    // Heeled toward the bank, the other way about, she is worse off than upright.
    expect(lacks(25)).toBeGreaterThan(lacks(0));
  });
});

describe("the master, aground with the wind to help or to hurt", () => {
  const asked = (w: World, minutes: number) => { const s = session(w); let said = ""; for (let i = 0; i < minutes; i++) said += `\n${say(s, "wait 1")}`; return { s, said }; };
  it("with the wind off the bank and little sail on her, offers to press her off with more", () => {
    const w = lying("west", 0.3), { s, said } = asked(w, 2);
    expect(said).toMatch(/Penhallow.*The wind's off the bank, sir, .*Shall I make all plain sail, to press her off\?/);
    say(s, "yes");
    for (let i = 0; i < 700; i++) stepWorld(w);
    expect(isSet(ours(w).ship.sails["main-topsail"]!)).toBe(true);
  }, 60_000);
  it("with the wind on to the bank and sail on her, offers to take it off", () => {
    const w = lying("east", 0.3);
    for (const id of ["fore-topsail", "main-topsail", "jib"]) ours(w).ship.sails[id]!.stage = "set";
    expect(asked(w, 2).said).toMatch(/Penhallow.*The wind's setting her on, sir, and her sails with it\. Shall I take the sail off her\?/);
  }, 60_000);
  it("says nothing of it to a ship with the sail she wants already set", () => {
    const w = lying("west", 0.3); w.officers.enabled = false;
    say(session(w), "all plain sail"); for (let i = 0; i < 700 && ours(w).ship.aground; i++) stepWorld(w);
    w.officers.enabled = true;
    expect(asked(w, 1).said).not.toMatch(/press her off/);
  }, 60_000);
});
