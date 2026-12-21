/**
 * The captain wounded, as the player meets it (T111; docs/design/the-captain-wounded.md): carried below to the cockpit,
 * he cannot go on deck again and has no chart there; the status says where he lies.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { woundCaptain } from "../../src/orders/wounded.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { ours } from "../../src/orders/world.ts";
import { norm180 } from "../../src/core/angles.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";

const OPTS = { seed: 1, autoPause: "off", station: null, save: null, par: false, nerve: true } as const;

/** The first command with --nerve, the captain struck down a minute in, and carried to the cockpit. */
function wounded(): Session {
  const r = startLevel("first-command", OPTS);
  if ("error" in r) throw new Error(r.error);
  execute(r.session, "wait 1");
  woundCaptain(r.session.clock.world, "vigilante");
  execute(r.session, "wait 2");
  return r.session;
}

describe("the captain in the cockpit", () => {
  it("cannot go on deck again: the surgeon will not hear of it", () => {
    const s = wounded();
    expect(execute(s, "go on deck").join("\n")).toMatch(/surgeon will not hear of it/);
    expect(execute(s, "go below").join("\n")).toMatch(/in the cockpit/i);
  });

  it("has no chart, nor the sailing directions", () => {
    const s = wounded();
    expect(execute(s, "chart").join("\n")).toMatch(/no chart in the cockpit/i);
    expect(execute(s, "erase all").join("\n")).toMatch(/no chart in the cockpit/i);
    expect(execute(s, "directions").join("\n")).toMatch(/no chart in the cockpit/i);
  });

  it("the status and the stop line say he is in the cockpit, wounded", () => {
    const s = wounded();
    expect(execute(s, "status").join("\n")).toMatch(/In the cockpit, wounded/);
    expect(execute(s, "status").join("\n")).not.toMatch(/tell-tale compass/);
  });

  it("the captain's frame says he is wounded, for the deck page", () => {
    const s = wounded();
    expect(captainFrame(s.clock.world).captain).toMatchObject({ at: "below", to: null, wounded: true });
  });
});

describe("orders from the cockpit (W3)", () => {
  /** The Vigilante fighting us, the captain struck down and in the cockpit. */
  function inAction(): Session {
    const r = startLevel("first-command", OPTS);
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    execute(r.session, "wait 1");
    captainOf(w.ships.find((v) => v.id === "vigilante"))!.fighting = true;
    woundCaptain(w, "vigilante");
    execute(r.session, "wait 2");
    return r.session;
  }

  it("a question carried up keeps its own mark: no stop after it (the nerve playtest, 2026-12-19)", () => {
    const s = wounded();
    execute(s, "how are the people?");
    const later = execute(s, "wait 2").join("\n");
    expect(later).toMatch(/Your order, sir: how are the people\?/i);
    expect(later).not.toMatch(/\?\./);
  });

  it("an order is carried up by a midshipman, and carried out and answered a minute later", () => {
    const s = wounded(), w = s.clock.world;
    const sent = execute(s, "steer north").join("\n");
    expect(sent).toMatch(/send a midshipman up/i);
    expect(ours(w).order?.spec.kind).not.toBe("steer");
    const later = execute(s, "wait 2").join("\n");
    expect(later).toMatch(/first lieutenant: Your order, sir: steer north/i);
    expect(later).toMatch(/Steady, sir: N/);
    expect(Math.abs(norm180(ours(w).ship.heading))).toBeLessThan(5);
  });

  it("the game's own controls are not carried up: status is answered at once", () => {
    const s = wounded();
    expect(execute(s, "status").join("\n")).not.toMatch(/midshipman/);
  });

  it("with an enemy fighting us, the first lieutenant fights her; an order of the captain's holds him, and 'fight her as you see fit' gives it back", () => {
    const s = inAction(), w = s.clock.world;
    expect(captainOf(ours(w))?.enemy).toBe("vigilante");
    execute(s, "heave to");
    // A minute: carried up, and she is hove to within the next (T141: the sloop recalibrated heaves to in about a
    // minute, and the order is done once she lies to).
    execute(s, "wait 1");
    expect(ours(w).officer ?? null).toBeNull();
    expect(ours(w).order?.spec.kind).toBe("heave-to");
    execute(s, "wait 2");
    expect(ours(w).officer ?? null).toBeNull(); // held: he does not take her back of himself
    const sent = execute(s, "fight her as you see fit").join("\n");
    expect(sent).toMatch(/midshipman/);
    const later = execute(s, "wait 2").join("\n");
    expect(later).toMatch(/I'll fight her as I see fit/);
    expect(captainOf(ours(w))?.enemy).toBe("vigilante");
  });

  it("'fight her as you see fit' on deck, with the captain well: he has her himself", () => {
    const r = startLevel("first-command", OPTS);
    if ("error" in r) throw new Error(r.error);
    expect(execute(r.session, "fight her as you see fit").join("\n")).toMatch(/You have her yourself, sir/);
  });
});
