/**
 * Orders for named sails, read offline (docs/design/working-the-sails.md, R5): clew up, furl,
 * set, let fly, reef one sail; and the spill that reads as the plan after it.
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpret } from "../../src/command/interpret.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import type { Intent } from "../../src/orders/directive.ts";

const ctx = contextFor(createTrial("windward-leeward", 1, { par: false }));

const reads = (cases: Record<string, Intent>) => {
  for (const [line, intent] of Object.entries(cases)) {
    it(line, async () => {
      const r = await interpret(line, ctx);
      expect(r.reply).toEqual({ kind: "directive", directive: { intent } });
    });
  }
};

describe("clew up, haul up, brail up, haul down: into the gear", () => {
  reads({
    "clew up the topgallants": { kind: "handle-sail", work: "clew-up", sails: "topgallants" },
    "clew up topgallants": { kind: "handle-sail", work: "clew-up", sails: "topgallants" },
    "haul up the courses": { kind: "handle-sail", work: "clew-up", sails: "courses" },
    "haul up the mainsail": { kind: "handle-sail", work: "clew-up", sails: "main course" },
    "brail up the spanker": { kind: "handle-sail", work: "clew-up", sails: "spanker" },
    "brail up the boom mainsail": { kind: "handle-sail", work: "clew-up", sails: "spanker" },
    "take a reef in the boom mainsail": { kind: "handle-sail", work: "reef", sails: "spanker" },
    "haul down the jib": { kind: "handle-sail", work: "clew-up", sails: "jib" },
    "clew up the fore topsail": { kind: "handle-sail", work: "clew-up", sails: "fore topsail" },
    "clew up everything": { kind: "handle-sail", work: "clew-up", sails: "everything" },
    "clew up the royals": { kind: "handle-sail", work: "clew-up", sails: "royals" },
  });
});

describe("furl, hand: stowed", () => {
  reads({
    "furl the topgallants": { kind: "handle-sail", work: "furl", sails: "topgallants" },
    "hand the topgallants": { kind: "handle-sail", work: "furl", sails: "topgallants" },
    "furl the courses": { kind: "handle-sail", work: "furl", sails: "courses" },
    "hand the royals": { kind: "handle-sail", work: "furl", sails: "royals" },
    "furl the main topgallant sail": { kind: "handle-sail", work: "furl", sails: "main topgallant" },
    "stow the jib": { kind: "handle-sail", work: "furl", sails: "jib" },
  });
});

describe("set, sheet home: drawing again", () => {
  reads({
    "set the courses": { kind: "handle-sail", work: "set", sails: "courses" },
    "sheet home the topsails": { kind: "handle-sail", work: "set", sails: "topsails" },
    "set the topgallants": { kind: "handle-sail", work: "set", sails: "topgallants" },
    "set the mainsail": { kind: "handle-sail", work: "set", sails: "main course" },
    "set the fore topgallant": { kind: "handle-sail", work: "set", sails: "fore topgallant" },
  });
});

describe("let fly: the sheets let go", () => {
  reads({
    "let fly the topgallant sheets": { kind: "handle-sail", work: "let-fly", sails: "topgallants" },
    "let fly the topgallants": { kind: "handle-sail", work: "let-fly", sails: "topgallants" },
    "let fly everything": { kind: "handle-sail", work: "let-fly", sails: "everything" },
    "let go the topsail halyards": { kind: "handle-sail", work: "let-fly", sails: "topsails" },
    "let fly the fore topsail sheets": { kind: "handle-sail", work: "let-fly", sails: "fore topsail" },
  });
});

describe("reef one sail", () => {
  reads({
    "reef the fore topsail": { kind: "handle-sail", work: "reef", sails: "fore topsail" },
    "take a reef in the main topsail": { kind: "handle-sail", work: "reef", sails: "main topsail" },
    "reef the spanker": { kind: "handle-sail", work: "reef", sails: "spanker" },
  });
});

describe("spill the sails and set a plan: the plan, every taking-in begins with a spill", () => {
  reads({
    "spill the sails and set topsails": { kind: "make-sail", preset: "topsails" },
    "spill everything but the topsails": { kind: "make-sail", preset: "topsails" },
    "spill the sails and set topsails only": { kind: "make-sail", preset: "topsails" },
    "spill everything and set storm staysails": { kind: "make-sail", preset: "storm staysails" },
  });
});

describe("what they must not take from the orders already read", () => {
  reads({
    "set topsails": { kind: "make-sail", preset: "topsails" },
    "set the topsails": { kind: "make-sail", preset: "topsails" },
    "reef the topsails": { kind: "make-sail", preset: "reefed topsails" },
    "take a reef in the topsails": { kind: "make-sail", preset: "reefed topsails" },
    "take another reef": { kind: "shift-sail", by: "reef" },
    "set studding sails": { kind: "make-sail", preset: "all sail" },
    "take in all sail": { kind: "make-sail", preset: "bare poles" },
    "take in sail": { kind: "shift-sail", by: "less" },
  });
});
