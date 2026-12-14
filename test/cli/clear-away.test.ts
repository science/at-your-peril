/**
 * Ticket T37: "clear away the cutter", the hoisting out done in advance up to the hook on, and "secure the cutter"
 * to stow her again. Played through the REPL as the player types it.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { frigateAtSea } from "../orders/support.ts";

const hove = () => createSession(frigateAtSea({ preset: "bare poles", heading: 0, windKn: 8.5, speedKn: 0 }));

describe("clear away the cutter (T37)", () => {
  it("cleared away in three minutes, said so in status; hoisted out then from the hook on, five minutes", () => {
    const s = hove();
    expect(execute(s, "clear away the cutter")).toContain("First lieutenant: Clear away the cutter, aye aye, sir. She'll be ready to hoist out in three minutes.");
    const out = execute(s, "wait 5");
    expect(out.join("\n")).toMatch(/First lieutenant: The cutter's cleared away, sir: ready to hoist out\./);
    expect(execute(s, "status").join("\n")).toMatch(/The cutter is cleared away, ready to hoist out/);
    expect(execute(s, "hoist out the cutter").join("\n")).toMatch(/Hoist out the cutter, aye aye, sir\. She'll be in the water and manned in five minutes\./);
  });

  it("secured again, she is stowed: status says nothing of her, and hoisting out takes the eight minutes", () => {
    const s = hove();
    execute(s, "clear away the cutter");
    execute(s, "wait 5");
    expect(execute(s, "secure the cutter")).toContain("First lieutenant: Secure the cutter, aye aye, sir.");
    expect(execute(s, "status").join("\n")).not.toMatch(/cleared away/);
    expect(execute(s, "secure the cutter")).toContain("First lieutenant: The cutter's not cleared away, sir.");
    expect(execute(s, "hoist out the cutter").join("\n")).toMatch(/manned in eight minutes/);
  });

  it("cleared away already, he says so", () => {
    const s = hove();
    execute(s, "clear away the cutter");
    expect(execute(s, "clear away the cutter")).toContain("First lieutenant: They're clearing her away now, sir.");
    execute(s, "wait 5");
    expect(execute(s, "clear away the cutter")).toContain("First lieutenant: The cutter's cleared away already, sir.");
  });
});
