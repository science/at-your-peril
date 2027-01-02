/**
 * Every order goes through the parser (command-system.md, "Every order goes through the parser";
 * every-order-understood.md, O3): each kind of order the game carries out has fixture lines the
 * lexicon must read. The list below is checked by the type checker against `IntentKind`, so a new
 * kind of order cannot be added without being listed here.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { IntentKind } from "../../src/orders/directive.ts";
import { loadCorpus } from "./corpus.ts";
import { VERB_KIND } from "../../src/command/decide.ts";
import { MODEL_INTENT_KINDS } from "../../src/command/model.ts";

/** Kinds with no verb of their own in Jev. */
const NO_JEV_VERB = new Set<IntentKind>(["shift-sail" /* named make_sail: the step is read from the words */, "keep-on" /* named steady: the distance or the time is read from the words */]);
/**
 * Kinds read by the lexicon whose Jev verb waits in docs/review/rerecord-queue.md for the paid re-record: a new
 * verb changes the key of every recorded answer, so they are added together just before the run. Each must be
 * in the queue; empty the set as the run is made.
 */
const WAITING_FOR_RERECORD = new Set<IntentKind>(["night-signal", "draw-off", "deck-fight", "word", "take-his-men", "go-aloft"]);

const KINDS: Record<IntentKind, true> = {
  "draw-off": true, "turn-away": true, "meet-outside": true, "rock-light": true, "sound-first": true, "take-his-men": true, word: true, "round-up": true, measure: true, guide: true, lighten: true, "lay-off": true, waypoint: true, steer: true, "keep-on": true, "full-and-by": true, tack: true, wear: true, "heave-to": true, "make-sail": true, "carry-sail": true, "shift-sail": true,
  "handle-sail": true, "beat-to": true, "sail-course": true, round: true, "make-for": true, "bring-to": true, "lay-aboard": true,
  "keep-station": true, "keep-speed": true, "match-course": true, belay: true, ask: true, "under-way": true,
  quarters: true, guns: true, load: true, fire: true, aim: true, "cease-fire": true, grapple: true, "cast-off": true, lash: true, "cut-clear": true, boarders: true,
  gauge: true, rake: true, hoist: true, boat: true, signal: true, "make-of": true, "trim-sail": true, colours: true, pumps: true, "signal-vessel": true, bend: true, intercept: true, chasers: true, tow: true, gun: true, refit: true, repair: true, wreck: true, "hail-boat": true, lead: true, lights: true, "show-light": true, "night-signal": true, "repel-boarders": true, departure: true,
  anchor: true, land: true, embark: true, "boat-gun": true, "deck-fight": true, "take-off": true, storm: true, withdraw: true, discretion: true, rally: true, disguise: true,
  "man-guns": true, sweeps: true, yaw: true, "make-port": true, "another-night": true, "stand-out": true, "stand-in": true, "wait-for": true, "glass-aloft": true, "go-aloft": true, "wet-sails": true,
};

const corpus = loadCorpus();

/** Waiting too: the ropes between two ships, behind --boarding (holds.ts). */
for (const k of ["lash", "cut-clear"] as const) WAITING_FOR_RERECORD.add(k);

describe("every kind of order is in the parser", () => {
  for (const kind of Object.keys(KINDS) as IntentKind[]) {
    it(`${kind}: the fixture has lexicon lines for it`, () => {
      const groups = corpus.groups.filter((g) => g.status === "active" && g.expect.kind === "directive" && g.expect.intent.kind === kind);
      expect(groups.flatMap((g) => g.lexicon).length, kind).toBeGreaterThan(0);
    });
    if (WAITING_FOR_RERECORD.has(kind)) {
      it(`${kind}: its Jev verb is queued for the paid re-record`, () => {
        expect(readFileSync("docs/review/rerecord-queue.md", "utf8")).toContain(`Intent \`{ kind: "${kind}"`);
      });
      continue;
    }
    if (!NO_JEV_VERB.has(kind)) it(`${kind}: Jev has a verb for it`, () => expect(Object.values(VERB_KIND)).toContain(kind));
  }
});

/**
 * The model tier is frozen behind --model (jev-only-orders.md, T148, the user's decision 2026-12-20): a new order gets
 * no model kind and no model lines, and the model's recordings are left as they are. It keeps the kinds it had.
 */
describe("the model tier, frozen", () => {
  it("gains no kind of order", () => {
    expect(MODEL_INTENT_KINDS.size).toBe(66);
    for (const k of MODEL_INTENT_KINDS) expect(Object.keys(KINDS), k).toContain(k);
  });
});
