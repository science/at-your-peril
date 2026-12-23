/**
 * "What would you advise?" on the landing and the pickup (21's pickup at seed 3, played, 2026-12-18): four hours before
 * the rendezvous, two miles off, the master said "She's doing very well as she is, sir." He advises on the plan: when
 * to stand in, how close to lie, being seen before dark, the tide at the hour of the light.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { nextDark } from "../../src/orders/raid-council.ts";

const advise = (s: ReturnType<typeof createSession>) => execute(s, "what would you advise?").join(" ");

describe("the master's advice on the landing and the pickup", () => {
  for (const [name, make, hour] of [["the landing", landingLevel, "half past five"], ["the pickup", pickupLevel, "eight"]] as const) {
    it(`${name}, by day: keep the offing until dark, then stand in; and the tide at the hour of their light`, () => {
      const w = make(3), s = createSession(w, { autoPause: "off" });
      const said = advise(s);
      expect(said).not.toMatch(/doing very well/);
      expect(said).toMatch(/^Master: .*until dark, about [a-z ]+, sir\b/);
      expect(said).toMatch(/the cove bears [a-z -]+, about [a-z -]+ by my reckoning/);
      expect(said).toMatch(new RegExp(`At ${hour} the tide will be (making|ebbing)`));
    });

    it(`${name}, after dark: stand in for the cove darkened with the lead going, and lie off in about ten fathoms`, () => {
      const w = make(3), s = createSession(w, { autoPause: "off" });
      execute(s, "darken ship");
      const dark = nextDark(w)!;
      execute(s, `wait ${Math.ceil((dark - w.t) / 60) + 1}`);
      const said = advise(s);
      expect(said).toMatch(/stand in for the cove now, sir, darkened, with the lead going/);
      expect(said).toMatch(/lie off in about ten fathoms/);
    });
  }
});
