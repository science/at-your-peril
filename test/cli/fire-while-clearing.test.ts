/**
 * A fire order given while she clears for action (the agent's UAT, 2026-12-19: "fire by broadsides at the vigilante" at
 * 08:02 was refused, "We're not cleared for action yet, sir: six minutes more", though the load order beside it was
 * kept): kept, and carried out once she is cleared, as a fire order given with the drum is.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";

describe("a fire order while clearing for action", () => {
  it("is kept: once cleared, the guns are run out and fire as ordered", () => {
    const s = createSession(knowTheFrenchIn(createFirstCommand(1)), { autoPause: "off" }), w = s.clock.world;
    execute(s, "hoist our colours");
    execute(s, "beat to quarters");
    const said = execute(s, "fire by broadsides at the vigilante").join(" ");
    expect(said).toMatch(/^Mr Ashby \(1st Lieut\.\): Aye aye, sir: once she's cleared for action, in [a-z ]+, I'll run out and fire by broadsides\.$/);
    expect(gunsOf(ours(w)).fire).not.toBe("by-broadside");
    for (const end = w.t + CLEAR_FOR_ACTION + 5; w.t < end;) stepWorld(w);
    expect(gunsOf(ours(w)).fire).toBe("by-broadside");
  });
});
