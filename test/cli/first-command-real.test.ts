/**
 * Real damage, step 7 (docs/design/real-damage.md): the first command's demo script played in real damage, at seed
 * 1. The ruse takes the Marie-Jeanne as in the umpires' game (our colours hoisted on her beam, T114); then the escorts are fought, and each captain strikes
 * by his own decision from what his officers have told him (strike.ts), so par is met; our loss is told by the
 * surgeon and in the letter, and the letter names each escort once.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { parMet } from "../../src/orders/convoy.ts";
import type { World } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out.join("\n");
};
/** "wait 1" until `done`, up to `limit` minutes. It stops when the clock does (the level over): see first-command-demo.test.ts. */
const until = (s: Session, done: (w: World) => boolean, log: string[], limit: number) => {
  const from = log.length, end = s.clock.world.t + limit * 60;
  while (!done(s.clock.world) && s.clock.world.t < end) {
    const t = s.clock.world.t;
    say(s, "wait 1", log);
    if (s.clock.world.t === t) break;
  }
  return log.slice(from).join("\n");
};
const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
const beaten = (w: World, id: string) => w.ships.find((v) => v.id === id)?.rulings?.beaten;
const range = (w: World, id: string) => {
  const a = w.ships[0]!.ship, b = w.ships.find((v) => v.id === id)!.ship;
  return Math.hypot(a.x - b.x, a.y - b.y);
};

describe("the first command's demo script in real damage", () => {
  it("plays through to par: the escorts strike by their captains' decision, and our loss is told", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [];
    s.clock.world.damage = "real";

    say(s, "hoist French colours", log);
    say(s, "beat to quarters", log);
    say(s, "close the nearest strange sail", log); // the Marie-Jeanne, a stranger yet (T144)
    say(s, "next 20", log);
    say(s, "run out the guns", log);
    say(s, "keep station on her larboard beam, half a cable off", log);
    // On her beam, our own colours shown: she gives the alarm and strikes under our guns (T114: no one else comes within
    // hail to see through us, as the Deux Frères did; first-command-demo.test.ts).
    until(s, () => /On station, sir: half a cable on [^.]*'s larboard beam\./.test(log.join("\n")), log, 60);
    say(s, "hoist our colours", log);
    until(s, (w) => state(w, "marie-jeanne") === "struck", log, 30);
    say(s, "send the cutter to take possession of the Marie-Jeanne", log);
    expect(until(s, (w) => state(w, "marie-jeanne") === "taken", log, 30)).toContain("Marie-Jeanne is ours, sir");
    // Two minutes to see the prize crew settled before going down on the gun-brig. A fixed script at a fixed seed, and
    // the fight with the Vigilante is won or lost on the dice by when it begins: since the pilot wears where a wear is
    // the shorter turn (T46), closing her 0, 3, 4, 5 or 6 minutes after the prize is taken wins it, 1 or 2 does not
    // (with T47 alone, 1 to 5 won and 0 did not). Any change to the timeline before it may move this again: with the
    // rudder's drag (T50) as well, 0, 1, 4, 5 or 6 minutes wins and 2 or 3 does not, so five, between two that win. With
    // T67 (a captain winning the exchange goes in: the Furet joins the gun-brig once the sloop is hurt), 0, 1, 2, 3 and 6
    // win both escorts and 4 and 5 do not, so two, between two that win. With the close on a vessel making no headway
    // held on the true bearing (2026-12-18), 0, 1 and 3 win and 2 does not, so one, beside 0. With the escorts fighting
    // under topsails, their courses hauled up within a mile (2026-12-19, T125), every wait from 0 to 8 passes the whole
    // script but 1; so three, in the middle of them. With T164 (a French captain bringing his broadside to bear wears for
    // it rather than stand on, 2026-12-20), every wait from 0 to 8 passes but 3; so five.
    say(s, "wait 5", log);

    say(s, "close the Vigilante", log);
    // Closed to three cables before taking her beam: from her bow at four kilometres the station on it lies astern of us (the-first-command.md, S6 step 2).
    until(s, (w) => range(w, "vigilante") < 600, log, 90);
    say(s, "run out the starboard guns", log);
    say(s, "run out the larboard guns", log);
    say(s, "fire at the Vigilante as they bear", log);
    say(s, "keep station on the Vigilante's larboard beam, half a cable off", log);
    until(s, (w) => !!beaten(w, "vigilante"), log, 150);
    expect(beaten(s.clock.world, "vigilante")?.why).toBeDefined();

    say(s, "fire at the Furet as they bear", log);
    say(s, "keep station on the Furet's larboard beam, half a cable off", log);
    until(s, (w) => !!beaten(w, "furet"), log, 150);
    expect(beaten(s.clock.world, "furet")?.why).toBeDefined();
    const struckAt = s.clock.world.t;
    expect(parMet(s.clock.world)).toBe(true);

    until(s, (w) => !!w.convoy!.ended, log, 360);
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
