/**
 * The ruse at seed 1 in the first command, as the demo scripts play it since T114 (first-command-demo.test.ts):
 * on the Marie-Jeanne's beam our own colours go up, and she gives the alarm and strikes under our guns. Her master is
 * stubborn at seed 1 and nobody else comes within hail, so nothing else gives us away first. Played from the order to
 * keep station on her beam.
 */
import { execute, type Session } from "../../src/cli/session.ts";

/** What each line is said through: the test's own, to keep its log. */
type Say = (s: Session, line: string) => unknown;

const said = (s: Session, line: string) => execute(s, line);
const struck = (s: Session) => s.clock.world.convoy?.vessels.find((x) => x.id === "marie-jeanne")?.state === "struck";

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
