/**
 * Real damage, step 7 (docs/design/real-damage.md): the first command's demo script played in real damage, at seed
 * 1. The ruse takes the Marie-Jeanne as in the umpires' game (our colours hoisted on her beam, T114); then the escorts are fought, and each captain strikes
 * by his own decision from what his officers have told him (strike.ts), so par is met; our loss is told by the
 * surgeon and in the letter, and the letter names each escort once.
 */
import { untilSheStandsToUs } from "./ruse.ts";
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
    const r = startLevel("first-command", { seed: 4, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, log: string[] = [];
    s.clock.world.damage = "real";

    say(s, "hoist French colours", log);
    say(s, "beat to quarters", log);
    say(s, "close the nearest strange sail", log); // the Marie-Jeanne, a stranger yet (T144)
    // Seed 4 since T189, as first-command-demo.test.ts: of seeds 1 to 8 it holds at 3 and 4; without T189 at 2, 3, 4, 6 and 7.
    untilSheStandsToUs((line) => say(s, line, log));
    say(s, "run out the guns", log);
    say(s, "keep station on her larboard beam, half a cable off", log);
    // On her beam, our own colours shown: she gives the alarm and strikes under our guns (T114: no one else comes within
    // hail to see through us, as the Deux Frères did; first-command-demo.test.ts).
    until(s, () => /On station, sir: half a cable on [^.]*'s larboard beam\./.test(log.join("\n")), log, 60);
    say(s, "hoist our colours", log);
    until(s, (w) => state(w, "marie-jeanne") === "struck", log, 30);
    say(s, "send the cutter to take possession of the Marie-Jeanne", log);
    expect(until(s, (w) => state(w, "marie-jeanne") === "taken", log, 30)).toContain("Marie-Jeanne is ours, sir");
    // Two minutes to see the prize crew settled, then the lugger first, and the gun-brig after (T171;
    // first-command-demo.test.ts). At seed 1 every wait from 0 to 8 minutes makes par but 3 and 6; so two, as there.
    say(s, "wait 2", log);

    say(s, "close the Furet", log);
    // Closed to three cables before taking her beam: from her bow at four kilometres the station on it lies astern of us (the-first-command.md, S6 step 2).
    until(s, (w) => range(w, "furet") < 600, log, 90);
    say(s, "run out the starboard guns", log);
    say(s, "run out the larboard guns", log);
    say(s, "fire at the Furet as they bear", log);
    say(s, "keep station on the Furet's larboard beam, a cable off", log);
    until(s, (w) => !!beaten(w, "furet"), log, 150);
    expect(beaten(s.clock.world, "furet")?.why).toBeDefined();

    say(s, "close the Vigilante", log);
    until(s, (w) => range(w, "vigilante") < 600, log, 90);
    say(s, "fire at the Vigilante as they bear", log);
    say(s, "keep station on the Vigilante's larboard beam, half a cable off", log);
    until(s, (w) => !!beaten(w, "vigilante"), log, 150);
    expect(beaten(s.clock.world, "vigilante")?.why).toBeDefined();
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
