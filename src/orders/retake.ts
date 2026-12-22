/**
 * Escorts retake prizes (docs/design/the-convoy-orders.md, 10).
 *
 * - **Who:** an escort that knows the sloop an enemy, fighting, not beaten, not struck, and not pressing her
 *   (pressing a beaten or slack sloop comes first: press.ts).
 * - **When:** a prize of ours (taken, with a prize master aboard) lies much nearer her than the sloop does
 *   (RETAKE_NEARER), the sloop is out of her long guns' reach, and the prize is out of the sloop's (ticket T24:
 *   a prize under our guns is not tried for). She gives it up when the sloop comes within RETAKE_GIVE_UP of
 *   her reach, or of the prize by the sloop's own reach, or the prize is no longer ours.
 * - **How:** her captain chases the prize (captain.ts, `retaking`); the lookout tells it once.
 * - **Retaken:** under her guns, within RETAKE_WITHIN for RETAKE_S, the prize crew yield: the vessel is French
 *   again, her prize crew prisoners, and her master runs as he would from the sloop.
 * No chance is drawn.
 */
import { CABLE } from "../core/units.ts";
import { rangeTo } from "../core/relative.ts";
import { captainOf } from "./captain.ts";
import { showColours } from "./colours.ts";
import { flee, type Convoy, type ConvoyVessel } from "./convoy.ts";
import { reachOf } from "./tactics.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Under her guns this close (m) for this long (s), the prize crew (three or five, boats.ts `prizeCrewFor`) yield: they cannot fight her (ESTIMATES). */
export const RETAKE_WITHIN = 2 * CABLE, RETAKE_S = 120;
/** The prize nearer her than this share of the sloop's range (ESTIMATE). */
export const RETAKE_NEARER = 0.5;
/** She gives the prize up when the sloop comes within this share of her long reach (ESTIMATE). */
export const RETAKE_GIVE_UP = 0.75;

const shipOf = (w: World, id: string) => w.ships.find((v) => v.id === id);

/** One step of the escorts against our prizes, after the press (press.ts). */
export function stepRetake(w: World, c: Convoy): GameEvent[] {
  const us = ours(w), out: GameEvent[] = [];
  const prizes = c.vessels.filter((x) => x.state === "taken" && shipOf(w, x.id)?.prize);
  for (const cv of c.vessels) {
    if (cv.role !== "escort" || cv.believes !== "enemy" || cv.state === "struck" || cv.state === "taken") continue;
    const v = shipOf(w, cv.id), cap = captainOf(v);
    if (!v || !cap || !cap.fighting || v.rulings?.beaten) continue;
    const dS = rangeTo(v.ship, us.ship), reach = reachOf(v.cls).long, ourReach = reachOf(us.cls).long;
    const underOurGuns = (p: Vessel, share = 1) => rangeTo(us.ship, p.ship) <= share * ourReach;
    if (cap.retaking) {
      const prize = c.vessels.find((x) => x.id === cap.retaking);
      const p = prize && shipOf(w, prize.id);
      if (!p || prize!.state !== "taken" || !p.prize || cap.pressing || dS < RETAKE_GIVE_UP * reach || underOurGuns(p, RETAKE_GIVE_UP)) { giveUp(cap); continue; }
      if (rangeTo(v.ship, p.ship) <= RETAKE_WITHIN) {
        prize!.under ??= w.t;
        if (w.t - prize!.under >= RETAKE_S) out.push(...retaken(w, prize!, p, v));
      } else delete prize!.under;
      continue;
    }
    if (cap.pressing || cap.windward?.how === "flee" || dS <= reach) continue; // fleeing to windward (T171), she tries for nothing
    const near = prizes
      .map((x) => ({ x, d: rangeTo(v.ship, shipOf(w, x.id)!.ship) }))
      .filter((o) => o.d < RETAKE_NEARER * dS && !underOurGuns(shipOf(w, o.x.id)!))
      .sort((a, b) => a.d - b.d)[0];
    if (!near) continue;
    cap.retaking = near.x.id;
    const p = shipOf(w, near.x.id)!;
    out.push({ t: w.t, type: "EscortRetaking", significance: 2, data: { vessel: v.id, name: v.ship.name, prize: p.id, prizeName: p.ship.name } });
  }
  return out;
}

function giveUp(cap: NonNullable<ReturnType<typeof captainOf>>): void {
  delete cap.retaking;
  cap.retakeDone = true;
}

/** The prize crew yield: she is French again, they are prisoners, and her master runs. */
function retaken(w: World, cv: ConvoyVessel, p: Vessel, by: Vessel): GameEvent[] {
  const cap = captainOf(by)!;
  delete cap.retaking;
  cap.retakeDone = true;
  delete p.prize;
  delete cv.under;
  showColours(p, "french");
  cv.retakenBy = by.ship.name;
  cv.state = "lying-to";
  const out: GameEvent[] = [{ t: w.t, type: "PrizeRetaken", significance: 3, data: { vessel: p.id, name: p.ship.name, by: by.ship.name, escort: by.id } }];
  flee(w, cv, p, "retaken", out);
  return out;
}
