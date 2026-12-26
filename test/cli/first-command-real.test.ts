/**
 * Real damage, step 7 (docs/design/real-damage.md): the first command's demo script played in real damage, at seed
 * 1 (seed 4 until T222, 2026-12-25: why the day was changed is told in first-command-demo.test.ts). The ruse takes the Marie-Jeanne as in the umpires' game (our colours hoisted on her beam, T114); then the escorts are fought, and each captain strikes
 * by his own decision from what his officers have told him (strike.ts), so par is met; our loss is told by the
 * surgeon and in the letter, and the letter names each escort once.
 */
import { engage, takeTheMarieJeanne, waitFor } from "./ruse.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { parMet } from "../../src/orders/convoy.ts";
import type { World } from "../../src/orders/world.ts";

const beaten = (w: World, id: string) => w.ships.find((v) => v.id === id)?.rulings?.beaten;

describe("the first command's demo script in real damage", () => {
  it("plays through to par: the escorts strike by their captains' decision, and our loss is told", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [];
    s.clock.world.damage = "real";

    // The demo's play (ruse.ts): the Marie-Jeanne taken by the ruse, then the lugger first, and the gun-brig after (T171).
    const g = { s, log };
    takeTheMarieJeanne(g);
    expect(log.join("\n")).toContain("Marie-Jeanne is ours, sir");
    engage(g, "Furet", "a cable");
    expect(beaten(s.clock.world, "furet")?.why).toBeDefined();
    engage(g, "Vigilante", "half a cable");
    expect(beaten(s.clock.world, "vigilante")?.why).toBeDefined();
    const struckAt = s.clock.world.t;
    expect(parMet(s.clock.world)).toBe(true);

    waitFor(g, (w) => !!w.convoy!.ended, 360);
    const end = log.join("\n"); // the letter, whenever the day ended
    expect(end).toContain("After an action, Vigilante and Furet struck to the sloop");
    expect(end).not.toMatch(/Vigilante[^.]*could not be boarded/);
    expect(end).toMatch(/Our loss is [\w -]+ killed and [\w -]+ wounded\./);
    expect(end).toContain("with great satisfaction");
    // The surgeon counts once the action is over: a quiet spell with no armed enemy in reach (T30). Since T72 the Furet,
    // sound and under the commodore's orders, is within reach until she strikes, and with the merchants gone into the fog
    // the day ended in that minute (handoff.md, T72); since T79 it waits for the struck escorts to be taken, an hour at most.
    if (s.clock.world.t - struckAt > 120) {
      expect(log.join("\n")).toMatch(/(?:Mr Alexander Rennie, surgeon|Mr Rennie \(Surgeon\)): [^\n]*killed/);
    }
  });
});
