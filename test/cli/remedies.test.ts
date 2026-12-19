/**
 * The captain's remedies as the player gives them (T111, K3; docs/design/the-remedies.md): in the first command with
 * --nerve, at quarters, each read by the parser and answered by the first lieutenant.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { GUARD } from "../../src/orders/remedies.ts";

const OPTS = { seed: 1, autoPause: "off", station: null, save: null, par: false, nerve: true } as const;

describe("the remedies, typed", () => {
  it("at quarters: the hatches, a cheer, an officer to the after guns and the colours nailed, each answered", () => {
    const r = startLevel("first-command", OPTS);
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world;
    execute(s, "beat to quarters");
    execute(s, "wait 3");
    expect(ours(w).nerve).toBeDefined();
    expect(execute(s, "lay the hatches").join("\n")).toMatch(/midshipman at every ladder/);
    expect(ours(w).nerve!.guard).toBe(GUARD);
    expect(execute(s, "give them a cheer").join("\n")).toMatch(/Three cheers, lads/);
    expect(execute(s, "send Mr Lisle to the after guns").join("\n")).toMatch(/Mr Lisle to the after guns/);
    expect(Object.values(ours(w).nerve!.officerAt ?? {})).toContain("second-lieutenant");
    expect(execute(s, "Mr Penhallow to the forward guns").join("\n")).toMatch(/has the con/);
    expect(execute(s, "nail the colours to the mast").join("\n")).toMatch(/nailed to the mast/);
    // The playtest's words (nerve-playtest-2026-12-19.md), and a place she does not have, answered with those she has.
    expect(execute(s, "drive them back to their guns").join("\n")).toMatch(/midshipman at every ladder/);
    const which = execute(s, "send a midshipman to the forecastle guns").join("\n");
    expect(which).toMatch(/Which, sir\? The forward guns, the guns in the waist, the after guns, the marines or the sail trimmers\?/);
  });
});
