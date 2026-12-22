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
import { compassName } from "../../src/core/angles.ts";
import { knownByName, likeliestFor } from "../../src/orders/known.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** What each line is said through: the test's own, to keep its log. */
type Say = (s: Session, line: string) => unknown;

const said = (s: Session, line: string) => execute(s, line);
const struck = (s: Session) => s.clock.world.convoy?.vessels.find((x) => x.id === "marie-jeanne")?.state === "struck";

/** The order the ruse's scripts give on closing her. */
export const KEEP_ON_HER_BEAM = "keep station on the Marie-Jeanne's larboard beam, half a cable off";

/**
 * Waits for the master on station on her beam, hoists our colours, and waits for her to strike. She may see through us
 * and strike before he is on station: our colours go up then, as the first lieutenant asks. And he may never quite settle
 * on station: after an hour of it our colours go up where we are. Throws if she never strikes.
 */
export function hoistOnHerBeam(s: Session, say: Say = said): void {
  let on = false;
  for (let i = 0; i < 60 && !on && !struck(s); i++) {
    const out = say(s, "wait 1");
    on = /On station, sir: half a cable on [^.]*'s larboard beam\./.test(Array.isArray(out) ? out.join("\n") : String(out));
  }
  say(s, "hoist our colours");
  for (let i = 0; i < 45 && !struck(s); i++) say(s, "wait 1");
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

/** A game played as a captain plays it: each order given when what was said shows that its time has come (T192). */
export interface Played { s: Session; log: string[] }

/** Gives an order, keeps what is printed in the log, and returns it. */
export function order(g: Played, line: string): string {
  const out = execute(g.s, line);
  g.log.push(`> ${line}`, ...out);
  return out.join("\n");
}

/**
 * "wait 1" until `done`; what was printed meanwhile. `limit` (minutes) is a guard, not a plan. It stops when the clock does
 * (the level over, the sloop taken): waiting on, the log grew without end and the test ran out of memory, not into a failure.
 */
export function waitFor(g: Played, done: (w: World) => boolean, limit: number): string {
  const w = g.s.clock.world, from = g.log.length, end = w.t + limit * 60;
  while (!done(w) && w.t < end) {
    const t = w.t;
    order(g, "wait 1");
    if (w.t === t) break;
  }
  return g.log.slice(from).join("\n");
}

const vessel = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
export const convoyState = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;
export const isBeaten = (w: World, id: string) => !!vessel(w, id).rulings?.beaten;
export const rangeTo = (w: World, id: string) => Math.hypot(ours(w).ship.x - vessel(w, id).ship.x, ours(w).ship.y - vessel(w, id).ship.y);

/**
 * The demo's opening: French colours, down to the nearest sail until she stands towards us, laid on her beam with our guns
 * run out, our own colours shown, the Marie-Jeanne struck and taken by the cutter.
 */
export function takeTheMarieJeanne(g: Played): void {
  for (const line of ["hoist French colours", "beat to quarters", "close the nearest strange sail"]) order(g, line);
  untilSheStandsToUs((line) => order(g, line));
  for (const line of ["run out the guns", "keep station on her larboard beam, half a cable off"]) order(g, line);
  hoistOnHerBeam(g.s, (_, line) => order(g, line));
  order(g, "send the cutter to take possession of the Marie-Jeanne");
  waitFor(g, (w) => convoyState(w, "marie-jeanne") === "taken", 60);
}

/**
 * An escort fought till she strikes: stood towards, by the bearing the lookout gives, until our officers have made her out
 * (T144); closed, the guns run out and firing as they bear; and within three cables of her, kept on her larboard beam.
 */
export function engage(g: Played, name: string, gap: string): void {
  const w = g.s.clock.world, id = name.toLowerCase(), me = ours(w);
  if (isBeaten(w, id)) return;
  const madeOut = () => knownByName(w, me, id) || Object.values(me.known?.list ?? {}).some((k) => k.supposed === id) || !!likeliestFor(w, me, id);
  for (let i = 0; i < 24 && !madeOut(); i++) {
    const a = me.ship, b = vessel(w, id).ship;
    order(g, `steer ${compassName((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI)}`);
    waitFor(g, madeOut, 5);
  }
  for (const line of [`close the ${name}`, "run out the guns", `fire at the ${name} as they bear`]) order(g, line);
  // The sail taken for her proves another: the officer of the watch asks whether to go for her (T184).
  const asked = () => w.officers.inquiry?.kind === "wrong-ship", near = () => rangeTo(w, id) < 600 || isBeaten(w, id);
  waitFor(g, () => near() || asked(), 120);
  if (asked()) { order(g, "yes"); waitFor(g, near, 120); }
  order(g, `keep station on the ${name}'s larboard beam, ${gap} off`);
  // Her boarders mustering, the first lieutenant asks whether to call away ours: yes.
  const boarders = () => w.officers.inquiry?.kind === "repel-offered", end = w.t + 150 * 60;
  while (!isBeaten(w, id) && w.t < end) {
    const t = w.t;
    waitFor(g, () => isBeaten(w, id) || boarders(), (end - w.t) / 60);
    if (boarders()) { order(g, "yes"); order(g, "wait 1"); }
    else if (!isBeaten(w, id) || w.t === t) break;
  }
}
