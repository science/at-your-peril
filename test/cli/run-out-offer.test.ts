/**
 * The first lieutenant offers to run out the guns (every-order-understood.md, section 4; O1): an order
 * to fire with no gun run out is not carried out, and he says why and offers the remedy. "Yes" runs
 * the guns out and keeps the captain's order to fire. From the user's great-guns session of
 * 2026-12-07, in which "fire as they bear" was given before the guns were run out.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { setGunTarget } from "../../src/orders/firing.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");

/** The great guns at a mark, at quarters and cleared for action, the guns not run out. */
function cleared(): Session {
  const s = createSession(SCENARIOS["great-guns"]!.create(1));
  say(s, "beat to quarters");
  for (let i = 0; i < 20 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 2");
  return s;
}

const wantedOut = (s: Session, side: "starboard" | "larboard") => {
  const v = ours(s.clock.world);
  return (v.cls.armament ?? []).filter((g) => g.side === side && gunsOf(v).state[g.id]!.want === "run-out").length;
};

describe("the first lieutenant offers to run out the guns", () => {
  it("fire as they bear with no gun run out: he asks, and yes runs out the lee guns and keeps the order to fire", () => {
    const s = cleared(), w = s.clock.world;
    expect(say(s, "fire as they bear")).toBe("First lieutenant: The guns are not run out, sir. Shall I run out the starboard guns?");
    expect(w.officers.inquiry?.kind).toBe("run-out");
    expect(gunsOf(ours(w)).fire ?? null).toBeNull(); // not carried out until he is answered
    expect(say(s, "yes")).toMatch(/^First lieutenant: Run out the starboard guns, aye aye, sir, and fire as they bear\./);
    expect(wantedOut(s, "starboard")).toBe(22);
    expect(gunsOf(ours(w)).fire).toBe("as-they-bear");
    expect(say(s, "status")).toMatch(/firing as they bear at the cask/);
  });

  it("no leaves the guns as they are and gives no order to fire", () => {
    const s = cleared(), w = s.clock.world;
    say(s, "fire as they bear");
    say(s, "no");
    expect(wantedOut(s, "starboard")).toBe(0);
    expect(gunsOf(ours(w)).fire ?? null).toBeNull();
  });

  it("a broadside with no gun run out: yes runs them out and fires the broadside once they are out", () => {
    // A ship 800 m on her starboard beam, as in test/cli/guns.test.ts.
    const s = createSession(SCENARIOS.demo!.create(1)), w = s.clock.world;
    say(s, "beat to quarters");
    for (let i = 0; i < 20 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 2");
    const me = ours(w).ship, h = (me.heading * Math.PI) / 180;
    addVessel(w, { id: "target", cls: APOLLO, name: "Target", preset: "bare poles", heading: me.heading, speedKn: 0, x: me.x + 800 * Math.cos(h), y: me.y - 800 * Math.sin(h), weatherliness: F5_WEATHERLINESS });
    setGunTarget(w, "target");
    expect(say(s, "fire a broadside")).toBe("First lieutenant: The guns are not run out, sir. Shall I run out the starboard guns?");
    expect(say(s, "yes")).toMatch(/^First lieutenant: Run out the starboard guns, aye aye, sir, and fire a broadside when they are out\./);
    let out = "";
    for (let i = 0; i < 10 && !/broadside fired/.test(out); i++) out += say(s, "wait 1");
    expect(out).toMatch(/Starboard broadside fired, sir: [\w-]+ guns\./);
  });

  it("not at quarters: he offers to beat to quarters, and yes beats to quarters", () => {
    const s = createSession(SCENARIOS["great-guns"]!.create(1)), w = s.clock.world;
    expect(say(s, "fire as they bear")).toBe("First lieutenant: We're not at quarters, sir. Shall I beat to quarters? Then I'll run out and fire as you order.");
    expect(w.officers.inquiry?.kind).toBe("to-quarters");
    expect(say(s, "yes")).toMatch(/^First lieutenant: Beat to quarters, aye aye, sir/);
  });

  it("with guns run out and none bearing, he says no gun bears yet", () => {
    const s = cleared();
    say(s, "run out the starboard guns");
    expect(say(s, "fire as they bear")).toMatch(/^First lieutenant: Fire as they bear, aye aye, sir\. No gun bears on her yet\.$/);
  });
});
