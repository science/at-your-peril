/**
 * The ruse at seed 1 in the first command, as the demo scripts play it since T114 (first-command-demo.test.ts):
 * on the Marie-Jeanne's beam our own colours go up, and she gives the alarm and strikes under our guns. Her master is
 * stubborn at seed 1 and nobody else comes within hail, so nothing else gives us away first. Played from the order to
 * keep station on her beam a cable off.
 *
 * T141: our colours go up when the master is on station or she is close aboard (50 m), whichever comes first. The sloop
 * as recalibrated comes up with the Marie-Jeanne as the wind freshens to force 3 and the chasse-marée all but stops,
 * slower than the master can hold her without a reef (T177), so he may never settle on station. Further off than that,
 * the Vigilante reads our colours a moment before the Marie-Jeanne does and signals her convoy, and the Marie-Jeanne
 * strikes to the signal with no alarm of her own (measured at 92 and 173 m).
 */
import { execute, type Session } from "../../src/cli/session.ts";

/** What each line is said through: the test's own, to keep its log. */
type Say = (s: Session, line: string) => unknown;

const said = (s: Session, line: string) => execute(s, line);
const struck = (s: Session) => s.clock.world.convoy?.vessels.find((x) => x.id === "marie-jeanne")?.state === "struck";

/** Close aboard (m): near enough that her people read our colours before the Vigilante's do. */
const CLOSE_ABOARD = 50;

/** The Marie-Jeanne close aboard. */
export function closeAboard(s: Session): boolean {
  const w = s.clock.world, a = w.ships[0]!.ship, b = w.ships.find((v) => v.id === "marie-jeanne")?.ship;
  return !!b && Math.hypot(a.x - b.x, a.y - b.y) < CLOSE_ABOARD;
}

/** The order the ruse's scripts give on closing her. */
export const KEEP_ON_HER_BEAM = "keep station on the Marie-Jeanne's larboard beam, a cable off";

/**
 * Waits for the master on station on her beam or for her close aboard, hoists our colours, and waits for her to
 * strike. Throws if either never comes.
 */
export function hoistOnHerBeam(s: Session, say: Say = said): void {
  let on = false;
  for (let i = 0; i < 60 && !on; i++) {
    const out = say(s, "wait 1");
    on = (Array.isArray(out) ? out.join("\n") : String(out)).includes("On station, sir: a cable on Marie-Jeanne's larboard beam.") || closeAboard(s);
  }
  if (!on) throw new Error("the master never came on station on the Marie-Jeanne's beam, nor close aboard her");
  say(s, "hoist our colours");
  for (let i = 0; i < 30 && !struck(s); i++) say(s, "wait 1");
  if (!struck(s)) throw new Error("the Marie-Jeanne never struck");
}
