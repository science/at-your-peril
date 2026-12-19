/**
 * Playtest (2026-12-11, seeds 1 and 2; the user's own journal): the master asked whether to turn away from being
 * raked, was told no, and asked again a minute later with the words changed from "she'll cross our bow" to "she's
 * raking us", and again from bow to stern. One matter for the one ship, whichever end and whether now or coming:
 * after a no he waits as for any danger told no, five minutes and more.
 */
import { describe, expect, it } from "vitest";
import { answerQuestion, closeInquiry } from "../../src/orders/officers.ts";
import { ours, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { engaged, sail } from "./support.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { KNOT } from "../../src/core/units.ts";

const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;

const asked = (events: GameEvent[]) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === "rake-coming");

describe("the raking question, told no", () => {
  it("is not asked again within five minutes, though she comes to rake us now, or across the other end", () => {
    const w = engaged({ east: -400, south: -120 });
    closeInquiry(w);
    const her = target(w).ship;
    her.heading = 180;
    her.u = 3;
    expect(asked(sail(w, 20))).toHaveLength(1);
    answerQuestion(w, false);
    // Now she lies across our stern, her broadside on it: raking us, not coming to.
    const me = ours(w).ship;
    her.x = me.x - 300 * Math.sin((me.heading * Math.PI) / 180);
    her.y = me.y - 300 * Math.cos((me.heading * Math.PI) / 180);
    her.heading = me.heading + 90;
    her.u = 0;
    expect(asked(sail(w, 290))).toEqual([]);
  });

  it("our own rake in hand: he does not offer to turn away from hers (the coordinator's default 6, 2026-12-19)", () => {
    const w = engaged({ east: -400, south: -120 });
    closeInquiry(w);
    const her = target(w).ship;
    her.heading = 180;
    her.u = 3;
    issueOrder(w, { kind: "chase", target: "target", name: her.name, how: "rake" });
    expect(asked(sail(w, 20))).toEqual([]);
  });

  it("'bear up and rake her' with too little way on her to make the turn is refused, with the reason (the coordinator's default 6, 2026-12-19)", () => {
    const w = engaged({ east: -400, south: -120 });
    closeInquiry(w);
    Object.assign(ours(w).ship, { u: 1.5 * KNOT, v: 0 });
    const c = compileDirective(w, { intent: { kind: "rake", target: "target" } } as never) as { specs?: unknown[]; error?: string };
    expect(c.specs).toBeUndefined();
    expect(c.error).toMatch(/^We've only one and a half knots of way on her, sir: too little to turn across her stern\. Let her gather way first\.$/);
  });
});
