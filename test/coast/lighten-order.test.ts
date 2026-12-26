/** Lightening her by the captain's order: "we must lighten her", the master says of a ship hard aground, and here is the order that does it. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const session = (): Session => createSession(start(), { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("lighten her", () => {
  it("asked with nothing named, he says what may go, and nothing goes", () => {
    const s = session();
    expect(say(s, "lighten her")).toMatch(/fresh water.*inches.*guns/s);
    expect(ours(s.clock.world).lightened).toBeUndefined();
  });
  it("starts the water, once", () => {
    const s = session();
    expect(say(s, "start the fresh water over the side")).toMatch(/aye aye, sir.*minutes/);
    expect(ours(s.clock.world).lightened?.water).toBeDefined();
    expect(say(s, "start the water")).toMatch(/started/);
  });
  it("heaves so many guns over, and asks how many if he is not told", () => {
    const s = session();
    expect(say(s, "throw the guns overboard")).toMatch(/How many/);
    expect(ours(s.clock.world).lightened).toBeUndefined();
    expect(say(s, "heave four guns overboard")).toMatch(/[Ff]our guns.*aye aye/);
    expect(ours(s.clock.world).lightened?.guns?.going).toHaveLength(4);
  });
});
