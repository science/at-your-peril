/**
 * The captain wounded, as the player meets it (T111; docs/design/the-captain-wounded.md): carried below to the cockpit,
 * he cannot go on deck again and has no chart there; the status says where he lies.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { woundCaptain } from "../../src/orders/wounded.ts";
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
