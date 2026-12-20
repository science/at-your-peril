/**
 * Ticket T37: "clear away the cutter", the hoisting out done in advance up to the hook on, and "secure the cutter"
 * to stow her again. Played through the REPL as the player types it.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { partyMen, partyOf } from "../../src/orders/parties.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "../orders/support.ts";

const hove = () => createSession(frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 }));

describe("clear away the cutter (T37)", () => {
  it("cleared away in three minutes, said so in status; hoisted out then from the hook on, five minutes", () => {
    const s = hove();
    expect(execute(s, "clear away the cutter")[0]).toMatch(/^First lieutenant: Clear away the cutter, aye aye, sir\. She'll be ready to hoist out in three minutes, /);
    const out = execute(s, "wait 5");
    expect(out.join("\n")).toMatch(/First lieutenant: The cutter's cleared away, sir, her crew mustered and armed/);
    expect(execute(s, "status").join("\n")).toMatch(/The cutter is cleared away, ready to hoist out/);
    // Her crew mustered (T113 part 5), she is manned in a quarter of the time.
    expect(execute(s, "hoist out the cutter").join("\n")).toMatch(/Hoist out the cutter, aye aye, sir\. She'll be in the water and manned in (?:three|four) minutes\./);
  });

  it("secured again, she is stowed: status says nothing of her, and hoisting out takes the eight minutes", () => {
    const s = hove();
    execute(s, "clear away the cutter");
    execute(s, "wait 5");
    expect(execute(s, "secure the cutter")).toContain("First lieutenant: Secure the cutter, aye aye, sir: her crew back to their stations.");
    expect(execute(s, "status").join("\n")).not.toMatch(/cleared away/);
    expect(execute(s, "secure the cutter")).toContain("First lieutenant: The cutter's not cleared away, sir.");
    expect(execute(s, "hoist out the cutter").join("\n")).toMatch(/manned in eight minutes/);
  });

  it("cleared away already, he says so", () => {
    const s = hove();
    execute(s, "clear away the cutter");
    expect(execute(s, "clear away the cutter")).toContain("First lieutenant: They're clearing her away now, sir.");
    execute(s, "wait 5");
    expect(execute(s, "clear away the cutter")).toContain("First lieutenant: The cutter's cleared away already, sir, her crew mustered and armed, Mr Lisle to command.");
  });
});

describe("readying the cutter (T113 part 5, the user: 'ready the cutter and clear away the cutter seem like synonyms')", () => {
  it("cleared away, her crew mustered at the side and armed, her officer named; the watch's men, not at quarters", () => {
    const s = hove();
    expect(execute(s, "ready the cutter")).toEqual(["First lieutenant: Clear away the cutter, aye aye, sir. She'll be ready to hoist out in three minutes, her crew mustering at the side with cutlasses and pistols, a musket to every other man, and Mr Lisle to command her. Her crew from the watch."]);
    expect(partyMen(partyOf(ours(s.clock.world), "boat:first-cutter"))).toBe(10);
    expect(execute(s, "wait 5").join("\n")).toMatch(/First lieutenant: The cutter's cleared away, sir, her crew mustered and armed, Mr Lisle to command\./);
  });

  it("at quarters her crew come from the hands to spare, then the sail trimmers, then the after guns, and he says so (T131)", () => {
    const s = hove();
    execute(s, "beat to quarters");
    execute(s, "wait 8");
    const said = execute(s, "clear away the cutter").join("\n");
    expect(said).toMatch(/Her crew from the hands to spare(?: and the sail trimmers)?\.|men from the after guns' crews/);
  });

  it("readied, she is manned in a quarter of the time: hoisted out from the hook on in four minutes, not five", () => {
    const s = hove();
    execute(s, "clear away the cutter");
    execute(s, "wait 5");
    expect(execute(s, "hoist out the cutter").join("\n")).toMatch(/She'll be in the water and manned in (?:three|four) minutes\./);
  });

  it("secured, her crew stand down to their stations", () => {
    const s = hove();
    execute(s, "clear away the cutter");
    execute(s, "wait 5");
    expect(execute(s, "secure the cutter")).toEqual(["First lieutenant: Secure the cutter, aye aye, sir: her crew back to their stations."]);
    expect(partyMen(partyOf(ours(s.clock.world), "boat:first-cutter"))).toBe(0);
  });

  it("manned, her crew are in her: the party is gone", () => {
    const s = hove();
    execute(s, "clear away the cutter");
    execute(s, "wait 5");
    execute(s, "hoist out the cutter");
    sail(s.clock.world, 600, () => ours(s.clock.world).boats.boats["first-cutter"]!.stage === "afloat");
    expect(ours(s.clock.world).boats.boats["first-cutter"]!.stage).toBe("afloat");
    expect(partyOf(ours(s.clock.world), "boat:first-cutter")).toBeUndefined();
  });
});
