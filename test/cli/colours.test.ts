/**
 * Colours as ship state (the-first-command.md, F, first part): each vessel shows none, her own, or
 * another nation's colours. The sloop carries French colours in her flag locker, and the captain may
 * hoist them, or our own, by an order on deck. What a French master makes of them is the belief (F,
 * second part); how the captain makes out another's colours is the captain's view (CV10).
 */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { colours, nationOf, showColours } from "../../src/orders/colours.ts";
import { ours, type World } from "../../src/orders/world.ts";

const session = () => createSession(SCENARIOS["sham-fight"]!.create(1), { autoPause: "off" });
const intentOf = (w: World, line: string) => {
  const r = interpretOffline(line, contextFor(w)).reply;
  return r.kind === "directive" ? r.directive.intent : r;
};

describe("colours: what each vessel shows", () => {
  it("a vessel shows no colours until she hoists them, and her own nation is British unless set", () => {
    const w = session().clock.world;
    expect(colours(ours(w))).toBeNull();
    expect(nationOf(ours(w))).toBe("british");
  });

  it("hoisting French colours shows them; hoisting her own shows her nation's; hauling them down shows none", () => {
    const w = session().clock.world;
    showColours(ours(w), "french");
    expect(colours(ours(w))).toBe("french");
    showColours(ours(w), "own");
    expect(colours(ours(w))).toBe("british");
    showColours(ours(w), "none");
    expect(colours(ours(w))).toBeNull();
  });

  it("the god view shows a vessel's colours once she has hoisted any, and nothing before", () => {
    const w = session().clock.world;
    expect(snapshot(w).ships[0]!.colours).toBeUndefined();
    showColours(ours(w), "french");
    expect(snapshot(w).ships[0]!.colours).toBe("french");
  });
});

describe("the orders to hoist colours", () => {
  it("are read by the lexicon: French colours, our own, or the French hauled down", () => {
    const w = session().clock.world;
    for (const line of ["hoist French colours", "hoist the French colours", "show French colours", "run up French colours", "French colours", "hoist the tricolour", "show them French colours"]) {
      expect(intentOf(w, line), line).toEqual({ kind: "colours", show: "french" });
    }
    for (const line of ["hoist our colours", "show our colours", "hoist British colours", "hoist English colours", "hoist the ensign", "run up our colours", "our own colours", "hoist our own colours", "show our true colours"]) {
      expect(intentOf(w, line), line).toEqual({ kind: "colours", show: "own" });
    }
    for (const line of ["haul down the French colours", "strike the French colours", "take down the French colours"]) {
      expect(intentOf(w, line), line).toEqual({ kind: "colours", show: "none" });
    }
  });

  it("our own colours by any of the names a captain gives them (the user's UAT, 2026-12-10)", () => {
    const w = session().clock.world;
    for (const line of ["run up our english colors", "run up our English colours", "hoist our British colours", "run up navy colors",
      "hoist our navy colours", "hoist the naval colours", "show our national colours", "hoist the King's colours", "hoist the red ensign",
      "hoist the white ensign", "hoist the blue ensign", "hoist the British ensign", "run up our true English colours", "hoist the union jack"]) {
      expect(intentOf(w, line), line).toEqual({ kind: "colours", show: "own" });
    }
    for (const line of ["hoist the French ensign", "hoist the French flag", "run up the French flag"]) {
      expect(intentOf(w, line), line).toEqual({ kind: "colours", show: "french" });
    }
    expect(intentOf(w, "hoist our French English colours"), "two nations").not.toMatchObject({ kind: "colours" });
  });

  it("our own colours hauled down are read as whatever colours fly, and a bare 'strike' is no order about colours", () => {
    const w = session().clock.world;
    for (const line of ["haul down our colours", "strike our colours"]) {
      expect(intentOf(w, line), line).toMatchObject({ kind: "colours", show: "none", any: true });
    }
    expect(intentOf(w, "strike"), "strike").not.toMatchObject({ kind: "colours" });
    expect(intentOf(w, "haul down the French colours")).toEqual({ kind: "colours", show: "none" });
  });

  it("are carried out at once and answered by the signal midshipman", () => {
    const s = session();
    const out = execute(s, "hoist French colours");
    expect(out.join("\n")).toContain("Signal midshipman: French colours, aye aye, sir.");
    expect(colours(ours(s.clock.world))).toBe("french");
    expect(execute(s, "hoist French colours").join("\n")).toContain("French colours are flying already, sir.");
    expect(execute(s, "hoist our colours").join("\n")).toContain("Signal midshipman: Our colours, aye aye, sir.");
    expect(colours(ours(s.clock.world))).toBe("british");
    expect(execute(s, "haul down the French colours").join("\n")).toContain("We're not showing French colours, sir.");
  });

  it("French colours flying are hauled down when ordered (the user's UAT, 2026-12-10: they stayed up)", () => {
    const s = session();
    execute(s, "run up french colors");
    expect(execute(s, "strike french colors").join("\n")).toContain("Signal midshipman: French colours hauled down, aye aye, sir.");
    expect(colours(ours(s.clock.world))).toBeNull();
    expect(execute(s, "haul down the French colours").join("\n")).toContain("We're showing no colours, sir.");
    execute(s, "hoist French colours");
    expect(execute(s, "run up our english colors").join("\n")).toContain("Signal midshipman: Our colours, aye aye, sir.");
    expect(colours(ours(s.clock.world))).toBe("british");
  });

  it("the status shows the colours she is flying", () => {
    const s = session();
    execute(s, "hoist French colours");
    expect(execute(s, "status").join("\n")).toMatch(/Colours: French/);
  });
});
