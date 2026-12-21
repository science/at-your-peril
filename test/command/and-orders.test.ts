/**
 * Two orders joined by "and" alone (P9 matches: "wear and steer SE" was not understood offline,
 * though "wear, then steer SE" was). A line is split at "and" only when every part is an order the
 * lexicon reads whole; "and" inside one order ("three hundred and thirty", "meet her and steady")
 * keeps it whole.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";

const ctx = contextFor(createTrial("windward-leeward", 1, { par: false }));
const read = (line: string) => interpretOffline(line, ctx);

describe("two orders joined by and", () => {
  it("reads 'wear and steer SE' as wear, then steer south-east", () => {
    const r = read("wear and steer SE");
    expect(r.unresolved).toBe(false);
    expect(r.reply).toEqual(read("wear, then steer SE").reply);
  });

  it("reads 'run out the starboard guns and fire as they bear' as both orders", () => {
    const r = read("run out the starboard guns and fire as they bear");
    expect(r.unresolved).toBe(false);
    expect(r.reply).toEqual(read("run out the starboard guns then fire as they bear").reply);
  });

  it("keeps an order whole where 'and' is part of it", () => {
    expect(read("steer three hundred and thirty").reply).toEqual(read("steer 330").reply);
  });

  it("reads '..., yawing as each broadside is ready' as '... and yaw as each broadside is ready' (the agent's UAT, 2026-12-19)", () => {
    const fc = contextFor(knowTheFrenchIn(createFirstCommand(1)));
    const r = interpretOffline("fire by broadsides at the vigilante, yawing as each broadside is ready", fc);
    expect(r.unresolved).toBe(false);
    expect(r.reply).toEqual(interpretOffline("fire by broadsides at the vigilante and yaw as each broadside is ready", fc).reply);
    expect(interpretOffline("fire as they bear, yawing to bring the guns to bear on the vigilante", fc).unresolved).toBe(false);
  });
});
