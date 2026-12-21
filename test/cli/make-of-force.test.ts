/**
 * "What do you make of her?" gives her force as she closes (the user's UAT of the first command, 2026-12-17): the
 * master's bearing, range, course and speed first, then one sentence of what he can make out of her.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** Put the vessel named `miles` to the east of our sloop, lying north-south so her side is to us. */
function bring(s: Session, id: string, miles: number): void {
  const w = s.clock.world, me = ours(w).ship, v = w.ships.find((x) => x.id === id)!;
  v.ship.x = me.x + miles * NAUTICAL_MILE;
  v.ship.y = me.y;
  v.ship.heading = 0;
}

describe("what the master makes of her force (the first command's UAT)", () => {
  it("at the start, far off: her bearing and range only", () => {
    const s = play();
    expect(say(s, "what do you make of the Vigilante?")).not.toMatch(/rigged|ports a side/);
  });

  it("within a mile: her bearing and range, then her rig, her ports, what she looks to be and a guess at her guns", () => {
    const s = play();
    bring(s, "vigilante", 0.8);
    const said = say(s, "what do you make of the Vigilante?");
    expect(said).toMatch(/^[^:]*master: Vigilante bears E, .* off, sir\..* She's brig-rigged, with six ports a side: a man-of-war, by her ports and the crowd on her deck\. I'd guess sixes or eights, long guns\.$/s);
  });
});
