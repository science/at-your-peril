/**
 * The ruse at seed 1 in the first command, as the demo scripts play it since T114 (first-command-demo.test.ts):
 * on the Marie-Jeanne's beam our own colours go up, and she gives the alarm and strikes under our guns. Her master is
 * stubborn at seed 1 and nobody else comes within hail, so nothing else gives us away first. Played from the order to
 * keep station on her beam half a cable off.
 *
 * Our colours go up when the master is on station. In T141 they went up on station or close aboard, whichever came first:
 * the wind freshens to force 3 as the sloop comes up, and the master could not hold her slow enough to settle. T177
 * mended that (he heaves to by a vessel nearly stopped, and a merchant come to us holds a course the sloop can lie, and
 * no longer steers by us as we steer by her), and the Marie-Jeanne now reads our ensign close aboard though it streams nearly edge-on to her.
 */
import { execute, type Session } from "../../src/cli/session.ts";

/** What each line is said through: the test's own, to keep its log. */
type Say = (s: Session, line: string) => unknown;

const said = (s: Session, line: string) => execute(s, line);
const struck = (s: Session) => s.clock.world.convoy?.vessels.find((x) => x.id === "marie-jeanne")?.state === "struck";

/** The order the ruse's scripts give on closing her. */
export const KEEP_ON_HER_BEAM = "keep station on the Marie-Jeanne's larboard beam, half a cable off";

/** Waits for the master on station on her beam, hoists our colours, and waits for her to strike. Throws if either never comes. */
export function hoistOnHerBeam(s: Session, say: Say = said): void {
  let on = false;
  for (let i = 0; i < 60 && !on; i++) {
    const out = say(s, "wait 1");
    on = (Array.isArray(out) ? out.join("\n") : String(out)).includes("On station, sir: half a cable on Marie-Jeanne's larboard beam.");
  }
  if (!on) throw new Error("the master never came on station on the Marie-Jeanne's beam");
  say(s, "hoist our colours");
  for (let i = 0; i < 30 && !struck(s); i++) say(s, "wait 1");
  if (!struck(s)) throw new Error("the Marie-Jeanne never struck");
}

/**
 * The master closing the Marie-Jeanne, a minute at a time until she takes us for a friend and stands towards us, as a
 * captain would wait, up to `limit` minutes. She comes when her master reads our French colours, which she cannot while
 * they stream edge-on to her; closing her nearly before the wind that may take over 20 minutes (T189).
 */
export function untilSheStandsToUs(say: (line: string) => string | string[], limit = 40): string {
  let said = "";
  for (let i = 0; i < limit && !/standing towards us/.test(said); i++) said += [say("wait 1")].flat().join("\n") + "\n";
  return said;
}
