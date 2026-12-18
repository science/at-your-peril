/**
 * A captain who cannot be learned by rote (captain-by-the-labels.md, V2 to V5): his character drawn
 * for each game, the coded rules' choice taken about three times in four, his plan held on a routine
 * review, and what he learns of the player within the fight. Par's Apollo has no character: she takes
 * the rules' choice plainly.
 */
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { CABLE } from "../../src/core/units.ts";
import {
  answerFor, captainOf, CHARACTER_BOUNDS, commandShip, drawCharacter, FORESEE_MAX, foreseeOf, lookOf, RAKED_MEMORY, THINK_REVIEW, type Character,
} from "../../src/orders/captain.ts";
import { bestRange, DOCTRINE, rulesAnswer, ruleFactsOf } from "../../src/orders/captain-rules.ts";
import { FORESEE_S } from "../../src/orders/tactics.ts";
import { envOf, ours } from "../../src/orders/world.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { engageOrders } from "../../src/exercise/par.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { shamFight } from "./support.ts";

const STEADY: Character = { doctrine: DOCTRINE, range: 1, alarm: 60, think: 1, hold: 1 };

describe("each captain his own man (V4)", () => {
  it("draws his character within its bounds, differently from game to game", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const ch = drawCharacter(new Rng(seed));
      expect(ch.doctrine).toBe(DOCTRINE);
      for (const k of ["range", "alarm", "think", "hold"] as const) {
        expect(ch[k], k).toBeGreaterThanOrEqual(CHARACTER_BOUNDS[k][0]);
        expect(ch[k], k).toBeLessThanOrEqual(CHARACTER_BOUNDS[k][1]);
      }
      seen.add(JSON.stringify(ch));
    }
    expect(seen.size).toBe(20);
  });

  it("the sham fight's Circe has a character drawn by the seed; the same seed, the same man", () => {
    const a = captainOf(createTrial("sham-fight", 3, { par: false }).ships.find((v) => v.id === "circe"))!;
    const b = captainOf(createTrial("sham-fight", 3, { par: false }).ships.find((v) => v.id === "circe"))!;
    const c = captainOf(createTrial("sham-fight", 4, { par: false }).ships.find((v) => v.id === "circe"))!;
    expect(a.character).toBeDefined();
    expect(a.character).toEqual(b.character);
    expect(a.character).not.toEqual(c.character);
  });

  it("fights at the range he likes: the rules' range by his figure", () => {
    const { w, circe, captain } = shamFight({ captain: { character: { ...STEADY, range: 0.8 } } });
    const l = lookOf(w, circe, captain)!;
    const plain = bestRange({ ...l, c: { ...captain, character: undefined } });
    expect(bestRange(l)).toBeCloseTo(0.8 * plain);
  });

  it("thinks as long as his figure says", () => {
    const { w, circe, captain } = shamFight({ captain: { character: { ...STEADY, think: 1.4 } } });
    commandShip(w, circe, envOf(w));
    const d = captain.pending!;
    expect(d.about).toBe("strategy");
    expect(d.due - d.raised).toBeCloseTo(1.4 * THINK_REVIEW);
  });

  it("takes alarm at a ship standing to cross him as far ahead as his figure says; a plain captain at the minute", () => {
    const { captain } = shamFight({ captain: { character: { ...STEADY, alarm: 45 } } });
    expect(foreseeOf(captain, 0)).toBe(45);
    expect(foreseeOf({ ...captain, character: undefined }, 0)).toBe(FORESEE_S);
  });
});

describe("the rules' choice about three times in four (V2)", () => {
  it("a captain with a character answers with weights, the rules' choice the heaviest; without one, plainly", () => {
    const { w, circe, captain } = shamFight({ captain: { character: STEADY } });
    const l = lookOf(w, circe, captain)!;
    const d = { id: 1, about: "plan" as const, why: "start" as const, raised: 0, due: 0, options: ["close", "engage-abeam", "stand-off", "weather-gauge", "haul-off"], facts: l.f };
    const weighed = answerFor(l, d);
    const plain = rulesAnswer(ruleFactsOf(l, d));
    const chosen = Object.entries(plain.probs).find(([, p]) => p === 1)![0];
    expect(weighed.probs[chosen]).toBeCloseTo(DOCTRINE);
    expect(answerFor({ ...l, c: { ...captain, character: undefined } }, d)).toEqual(plain);
  });

  it("a live answer, when one came, is taken as it is", () => {
    const { w, circe, captain } = shamFight({ captain: { character: STEADY } });
    const l = lookOf(w, circe, captain)!;
    const answer = { probs: { close: 0.2, "stand-off": 0.8 }, by: "jev" as const };
    expect(answerFor(l, { id: 1, about: "plan", why: "start", raised: 0, due: 0, options: ["close", "stand-off"], facts: l.f, answer })).toBe(answer);
  });
});

describe("he learns the player within the fight (V5)", () => {
  it("each time she stands to cross his bow or stern he watches for it sooner, up to a limit", () => {
    const { captain } = shamFight({ captain: { character: { ...STEADY, alarm: 45 } } });
    captain.learnt.crossings = 2;
    expect(foreseeOf(captain, 0)).toBeGreaterThan(45);
    captain.learnt.crossings = 50;
    expect(foreseeOf(captain, 0)).toBe(FORESEE_MAX);
  });

  it("raked lately, he watches as far ahead as he can, and forgets it after a while", () => {
    const { captain } = shamFight({ captain: { character: { ...STEADY, alarm: 45 } } });
    captain.learnt.raked.stern = 100;
    expect(foreseeOf(captain, 200)).toBe(FORESEE_MAX);
    expect(foreseeOf(captain, 100 + RAKED_MEMORY + 1)).toBe(45);
  });

  it("counts her standing to cross him once each time it comes on, and the end she rakes", () => {
    // The Circe two cables north of the Apollo, heading north: the Apollo, heading east, lies across her stern and rakes it.
    const { w, circe, captain } = shamFight({ x: 0, y: 2 * CABLE, heading: 0, speedKn: 0.5, captain: { character: STEADY } });
    const me = ours(w).ship;
    me.x = 0; me.y = 0; me.heading = 90;
    commandShip(w, circe, envOf(w));
    const l = lookOf(w, circe, captain)!;
    expect(l.f.sheRakes ?? l.f.sheWillRake).toBeTruthy();
    expect(captain.learnt.crossings).toBe(1);
    w.t += 5;
    captain.nextLook = 0;
    commandShip(w, circe, envOf(w));
    expect(captain.learnt.crossings).toBe(1);
    expect(l.f.sheRakes).toBe("stern");
    expect(captain.learnt.raked.stern).toBeGreaterThanOrEqual(0);
  });
});

describe("the same day, another man (captain-by-the-labels.md, V2 and V4)", () => {
  /** The Circe's plans over the first half hour of the coded match at seed 1, with her character as given. */
  function plans(character: Character | undefined): string[] {
    const w = createTrial("sham-fight", 1, { par: false });
    w.officers.enabled = false; // nobody hears them, and the fight goes the same (a match, src/cli/match.ts)
    const c = captainOf(w.ships.find((v) => v.id === "circe"))!;
    if (character) c.character = character; else delete c.character;
    engageOrders(w);
    while (w.t < 30 * 60 && !w.exercise?.result) { stepWorld(w); engageOrders(w); }
    return c.decided.filter((d) => d.about === "plan").map((d) => `${Math.round(d.due / 10)}:${d.chosen}`);
  }

  it("in the same wind and from the same start, two characters fight differently; with none, as the rules say every time", () => {
    const a = plans({ doctrine: DOCTRINE, range: 0.8, alarm: 45, think: 0.6, hold: 2 });
    const b = plans({ doctrine: DOCTRINE, range: 1.2, alarm: 85, think: 1.4, hold: 4 });
    expect(a).not.toEqual(b);
    expect(plans(undefined)).toEqual(plans(undefined));
  }, 600_000);
});
