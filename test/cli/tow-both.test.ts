/**
 * T58 (the user's UAT, 2026-12-14): "tow the cutter and jolly boat behind us" in the first command, at seed 1. Both
 * boats are hoisted out and towed astern, one after the other, the second astern of the first; the first lieutenant
 * names both, and a boat in tow already is said to be so while the other is hoisted out.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { worldToBody } from "../../src/ship/outline.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
const inTow = (w: World, id: string) => officerOf(w, id)?.duty === "in-tow";
/** "wait 1" until `done`, up to `limit` minutes; what was printed meanwhile. */
const until = (s: Session, done: (w: World) => boolean, limit: number) => {
  const out: string[] = [], end = s.clock.world.t + limit * 60;
  while (!done(s.clock.world) && s.clock.world.t < end) out.push(say(s, "wait 1"));
  return out.join("\n");
};
const start = () => {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
};
/** How far astern of our ship a boat lies (m), along her keel. */
const astern = (w: World, id: string) => -worldToBody(ours(w).ship, w.ships.find((v) => v.id === id)!.ship).x;

describe("towing two of our boats astern (T58)", () => {
  it("both are hoisted out one after the other and towed, the jolly boat astern of the cutter", () => {
    const s = start();
    say(s, "heave to");
    const said = say(s, "tow the cutter and jolly boat behind us");
    expect(said).toContain("Hoist out the cutter and veer her astern, aye aye, sir.");
    expect(said).not.toContain("The hands are at the tackles already");
    expect(said).toMatch(/jolly boat after her/);
    expect(say(s, "status")).toContain("; the jolly boat after her, to tow astern");
    until(s, (w) => inTow(w, "first-cutter") && inTow(w, "jolly-boat"), 30);
    const w = s.clock.world;
    expect(inTow(w, "first-cutter")).toBe(true);
    expect(inTow(w, "jolly-boat")).toBe(true);
    // The jolly boat on her painter astern of the cutter, clear of her.
    expect(astern(w, "jolly-boat")).toBeGreaterThan(astern(w, "first-cutter") + 8);
  });

  it("a boat in tow already is said to be so, and the other is hoisted out and towed", () => {
    const s = start();
    say(s, "heave to");
    say(s, "tow the cutter behind us");
    until(s, (w) => inTow(w, "first-cutter"), 20);
    const said = say(s, "tow the cutter and jolly boat behind us");
    expect(said).toContain("The cutter is in tow astern already, sir.");
    expect(said).toContain("Hoist out the jolly boat and veer her astern, aye aye, sir.");
    until(s, (w) => inTow(w, "jolly-boat"), 20);
    expect(inTow(s.clock.world, "jolly-boat")).toBe(true);
  });
});
