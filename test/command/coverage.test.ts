/**
 * Every order goes through the parser (command-system.md, "Every order goes through the parser";
 * every-order-understood.md, O3): each kind of order the game carries out has fixture lines the
 * lexicon must read. The list below is checked by the type checker against `IntentKind`, so a new
 * kind of order cannot be added without being listed here.
 */
import { describe, expect, it } from "vitest";
import type { IntentKind } from "../../src/orders/directive.ts";
import { loadCorpus } from "./corpus.ts";

const KINDS: Record<IntentKind, true> = {
  steer: true, "full-and-by": true, tack: true, wear: true, "heave-to": true, "make-sail": true, "carry-sail": true, "shift-sail": true,
  "handle-sail": true, "beat-to": true, "sail-course": true, round: true, "make-for": true, "bring-to": true, "lay-aboard": true,
  "keep-station": true, "keep-speed": true, "match-course": true, belay: true, ask: true,
  quarters: true, guns: true, load: true, fire: true, aim: true, "cease-fire": true, grapple: true, "cast-off": true, boarders: true,
  hoist: true, boat: true, signal: true, "make-of": true, "trim-sail": true,
};

const corpus = loadCorpus();

describe("every kind of order is in the parser", () => {
  for (const kind of Object.keys(KINDS) as IntentKind[]) {
    it(`${kind}: the fixture has lexicon lines for it`, () => {
      const groups = corpus.groups.filter((g) => g.status === "active" && g.expect.kind === "directive" && g.expect.intent.kind === kind);
      expect(groups.flatMap((g) => g.lexicon).length, kind).toBeGreaterThan(0);
    });
  }
});
