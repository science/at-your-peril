/**
 * The enemy's nerve as our deck sees it (the-ships-company-plan.md, K4): with nerve on, the first lieutenant marks her
 * people leaving her guns when a group of hers breaks, and her deck emptying when most have gone below. Never a number,
 * and only near enough for a glass to show men on her deck (HOLES_SEEN_RANGE). With nerve off nothing is told.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { NERVE_KINDS, type NerveStateName } from "../../src/crew/company.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { rulingsOf, stepRulings } from "../../src/orders/rulings.ts";
import { HOLES_SEEN_RANGE } from "../../src/orders/seen.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const brig = (w: World) => w.ships.find((v) => v.id === "vigilante")!;

/** Her groups at quarters, the first `n` of them (by the bill's order) in `state`, the rest holding. */
function nerveOf(w: World, v: Vessel, n: number, state: NerveStateName): void {
  v.nerve = { groups: {}, shocks: [] };
  billFor(v.cls).groups.filter((g) => NERVE_KINDS.includes(g.kind)).forEach((g, i) => {
    v.nerve!.groups[g.id] = { nerve: i < n ? 0 : 1, state: i < n ? state : "holding", since: w.t };
  });
}

function at(range: number, nerve = true): World {
  const w = createFirstCommand(1), us = ours(w), her = brig(w);
  w.damage = "real";
  w.briefing!.strangers = w.briefing!.strangers.filter((id) => id !== "vigilante"); // known to us by name already
  if (nerve) w.nerve = true;
  her.ship.x = us.ship.x + range;
  her.ship.y = us.ship.y;
  rulingsOf(her);
  return w;
}

function seen(w: World, s: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s * 2; i++) {
    w.t += 0.5;
    for (const e of stepRulings(w, []).ours) { const said = describeEvent(e, w); if (said) out.push(said); }
  }
  return out;
}

describe("her people, as our deck sees them (K4)", () => {
  it("a group of hers breaking: the first lieutenant sees men leaving her guns, once", () => {
    const w = at(2 * CABLE);
    nerveOf(w, brig(w), 1, "breaking");
    expect(seen(w, 10)).toContainEqual("First lieutenant: The Vigilante's people are leaving their guns, sir: I can see men running below.");
    expect(seen(w, 10)).toEqual([]);
  });

  it("most of them gone below: her deck emptying, after the first", () => {
    const w = at(2 * CABLE), her = brig(w);
    nerveOf(w, her, 1, "breaking");
    seen(w, 10);
    nerveOf(w, her, 99, "broken");
    expect(seen(w, 10)).toContainEqual("First lieutenant: The Vigilante's deck is emptying, sir: most of her people have gone below. She'll not stand much more.");
  });

  it("too far for a glass to show her deck: nothing, until she is near", () => {
    const w = at(HOLES_SEEN_RANGE + 2 * CABLE), her = brig(w), us = ours(w);
    nerveOf(w, her, 1, "breaking");
    expect(seen(w, 10).join("\n")).not.toContain("running below");
    her.ship.x = us.ship.x + 2 * CABLE;
    expect(seen(w, 10).join("\n")).toContain("running below");
  });

  it("with nerve off nothing of her people is told", () => {
    const w = at(2 * CABLE, false);
    nerveOf(w, brig(w), 99, "broken");
    expect(seen(w, 10).join("\n")).not.toMatch(/running below|emptying/);
  });
});
