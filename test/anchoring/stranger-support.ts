/**
 * The anchorage's stranger, for her tests (anchoring.md, Decided here 19): the Pelican brought up as the demo does it,
 * and the game run on.
 */
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import type { Vessel } from "../../src/orders/world.ts";

export const HOUR = 3600;
export const her = (s: Session): Vessel => s.clock.world.ships.find((v) => v.id === "stranger")!;
export const me = (s: Session): Vessel => s.clock.world.ships[0]!;
export const apart = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);
export const down = (v: Vessel) => tackleOf(v).filter((a) => a.where === "down").map((a) => a.id);

/** The Pelican brought up in nine fathoms in the cove, as the demo does it, with the colours named hoisted. */
export function anchored(colours?: string): { s: Session; log: string[] } {
  const s = createSession(anchorageLevel(1), { scenario: "anchorage", seed: 1, autoPause: "off" });
  const log: string[] = [];
  for (let i = 0; i < 5 && !log.some((l) => /Shall I have them bent\?/.test(l)); i++) log.push(...execute(s, "wait 1"));
  log.push(...execute(s, "yes"), ...execute(s, "anchor in nine fathoms"), ...execute(s, "wait 30"));
  // Riding out the gale as the demo does: veered to the long service, and the small bower let go.
  log.push(...execute(s, "veer to the long service"), ...execute(s, "wait 10"), ...execute(s, "let go the small bower"), ...execute(s, "wait 10"));
  if (down(me(s)).length !== 2) throw new Error(`not anchored:\n${log.slice(-20).join("\n")}`);
  if (colours) log.push(...execute(s, colours));
  return { s, log };
}

/** Run the game on to the clock time (s since 08:00), a quarter hour at a time, until `done` or the level is over. */
export function until(s: Session, log: string[], t: number, done: () => boolean = () => false): void {
  while (s.clock.world.t < t && !done()) {
    const was = s.clock.world.t;
    log.push(...execute(s, "wait 15"));
    if (s.clock.world.t === was) return; // the level is over: the clock stands
  }
}

