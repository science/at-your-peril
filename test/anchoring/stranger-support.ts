/**
 * The anchorage's stranger, for her tests (anchoring.md, Decided here 19): the Pelican brought up as the demo does it,
 * and the game run on.
 */
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { keepSession, restoreSession } from "../../src/cli/keep.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import type { Vessel } from "../../src/orders/world.ts";
import { keptGame } from "../support/kept.ts";

export const HOUR = 3600;

/**
 * The anchorage's seed for the stranger's tests. Seed 4 since T141 (the sloop recalibrated, coming to with her yards
 * aback and the scope by the breeze). With T179 (her lugs lowered before she rounds to) every promise holds at seeds 1
 * to 10 but 7, where she cuts and runs, goes about, and splits her fore lug in stays (T181). She rides to both bowers
 * at 9 of 10.
 */
export const SEED = 4;
export const her = (s: Session): Vessel => s.clock.world.ships.find((v) => v.id === "stranger")!;
export const me = (s: Session): Vessel => s.clock.world.ships[0]!;
export const apart = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);
export const down = (v: Vessel) => tackleOf(v).filter((a) => a.where === "down").map((a) => a.id);

/** The Pelican brought up in nine fathoms in the cove, as the demo does it, with the colours named hoisted. */
export function anchored(colours?: string): { s: Session; log: string[] } {
  const s = atEight(), log = bringUp(s);
  if (colours) log.push(...execute(s, colours));
  return { s, log };
}

/** `anchored`, the bringing up played once and each call given its own copy: made in the test file that shares it. */
export function anchoredOnce(): typeof anchored {
  const kept = keptGame(atEight, bringUp);
  return (colours) => {
    const { s, played } = kept(), log = [...played];
    if (colours) log.push(...execute(s, colours));
    return { s, log };
  };
}

const atEight = (): Session => createSession(anchorageLevel(SEED), { scenario: "anchorage", seed: SEED, autoPause: "off" });

function bringUp(s: Session): string[] {
  const log: string[] = [];
  for (let i = 0; i < 5 && !log.some((l) => /Shall I have them bent\?/.test(l)); i++) log.push(...execute(s, "wait 1"));
  log.push(...execute(s, "yes"), ...execute(s, "anchor in nine fathoms"), ...execute(s, "wait 30"));
  // Riding out the gale as the demo does: veered to the long service, and the small bower let go.
  log.push(...execute(s, "veer to the long service"), ...execute(s, "wait 10"), ...execute(s, "let go the small bower"), ...execute(s, "wait 10"));
  if (down(me(s)).length !== 2) throw new Error(`not anchored:\n${log.slice(-20).join("\n")}`);
  return log;
}

/** Run the game on to the clock time (s since 08:00), a quarter hour at a time, until `done` or the level is over. */
export function until(s: Session, log: string[], t: number, done: () => boolean = () => false): void {
  while (s.clock.world.t < t && !done()) {
    const was = s.clock.world.t;
    log.push(...execute(s, "wait 15"));
    if (s.clock.world.t === was) return; // the level is over: the clock stands
  }
}


/** She lies at anchor and has stopped. */
export const atRest = (s: Session): boolean => down(her(s)).length > 0 && Math.hypot(her(s).ship.u, her(s).ship.v) < 0.5;

/** The game as it stands, kept to be gone on from by several tests (src/cli/keep.ts). */
export function keptAt(s: Session): Buffer {
  const kept = keepSession(s);
  if (!kept) throw new Error("the anchorage could not be kept");
  return kept;
}

/** A fresh session of the anchorage, set to a kept game. */
export function fromKept(kept: Buffer): Session {
  const s = atEight();
  restoreSession(s, kept);
  return s;
}
