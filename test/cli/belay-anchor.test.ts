/** The weighing belayed (the user's game, 2026-12-27; T245): the anchor ordered up too soon could not be stopped, "belay" finding nothing in hand with the capstan turning. */
import { describe, expect, it } from "vitest";
import { rideFor, riding } from "../anchoring/support.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";

function weighing(first = "weigh anchor") {
  const { w, v } = riding({ windKn: 12, scope: 5 }); rideFor(w, 5);
  const s = createSession(w, { autoPause: "off" }), say = (l: string) => execute(s, l).join("\n");
  say(first); say("wait 1");
  return { w, v, say, anchor: () => tackleOf(v)[0]! };
}

describe("the weighing belayed", () => {
  it("stops at the capstan by any of these words, the cable held as it is and the anchor still down", () => {
    for (const line of ["belay", "belay that", "belay weighing", "stop weighing the anchor", "avast heaving", "avast heaving in"]) {
      const p = weighing(), out = p.anchor().out;
      expect(p.say(line), line).toMatch(/^First lieutenant: Belay weighing the best bower, aye aye, sir\. We'll ride to \S+(?: \S+)* fathoms, as she is\./);
      expect(p.anchor().work, line).toBeUndefined();
      p.say("wait 10");
      expect(p.anchor().where).toBe("down"); expect(p.anchor().out).toBeCloseTo(out!, 0);
    }
  });
  it("and the orders waiting for the anchor go with it", () => {
    const p = weighing("get her under way");
    expect(p.v.afterWeigh).toBeDefined();
    p.say("belay weighing"); expect(p.v.afterWeigh ?? undefined).toBeUndefined();
  });
  it("off the bottom it is too late, and he says so", () => {
    const p = weighing(); for (let i = 0; i < 90 && p.anchor().where === "down"; i++) p.say("wait 1");
    expect(p.say("belay weighing")).toMatch(/off the bottom.*let go/s);
  });
  it("with nothing coming in he says that", () => {
    const p = weighing(); p.say("belay"); expect(p.say("belay weighing")).toMatch(/There's no cable coming in, sir\./);
  });
});
