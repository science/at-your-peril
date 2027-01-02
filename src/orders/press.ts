/**
 * The escorts press a beaten or slack sloop (docs/design/the-convoy-orders.md, 8).
 *
 * - **Beaten:** ruled beaten by the umpires; in real damage, disabled (six feet in the well, or unmanageable,
 *   as `strikesWhy` judges any ship) or three in five of her men down.
 * - **Slack:** her guns silent SLACK_S and not closing the escort by a cable in that time, with an escort that
 *   knows her within her own guns' reach and has fired on her in that time: a sloop that does not answer fire
 *   is taken for beaten.
 * - **Pressing:** an escort that knows her, not beaten, means to close whatever his odds (`Captain.pressing`,
 *   read by captain-rules.ts `rangeFor` and `strategyOn`). The first lieutenant warns once, for each escort.
 * - **Taken:** the sloop beaten and an escort not beaten within TAKEN_WITHIN of her for TAKEN_S: the French
 *   board, and she is taken; the day ends (`ConvoyEnded`, how "taken"). Two or three times as long if her people
 *   were mustered to repel boarders (repel.ts, T82).
 * Only with a convoy: the coded captain's rules in the sham fight do not change. No chance is drawn.
 *
 * With nerve on (--nerve; the-ships-company-plan.md, K4): a sloop whose people have mostly gone below is beaten
 * ("nerve": her guns silent, her deck emptying); an escort's boarders called away shake her own people (`boardOrdered`,
 * nerve.ts, a shock rolled on her own dice); and boarders whose people have mostly gone below do not cross, so she does
 * not take the sloop until they rally.
 *
 * Two names: `Captain.pressing` (here) is "he presses his enemy"; `pressing(world, v)` in pressing.ts is
 * "an enemy presses her". A captain pressing a beaten enemy does not haul off to refit (captain.ts).
 */
import { CABLE } from "../core/units.ts";
import { rangeTo } from "../core/relative.ts";
import { captainOf } from "./captain.ts";
import { reachOf } from "./tactics.ts";
import type { GameEvent } from "./types.ts";
import { BRACED } from "./rulings.ts";
import { takenAfter } from "./repel.ts";
import { BOARD_REFUSED_AT, boardedShock, boardOrdered, brokenShare } from "./nerve.ts";
import { MOST_MEN } from "./strike.ts";
import { DISABLED_FEET, wellFeet } from "./water.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Her guns silent this long (s) with an escort in her reach: she is slack (ESTIMATE). */
export const SLACK_S = 300;
/** Within this of a beaten sloop (m) for this long (s), the escort's people board her (ESTIMATES). */
export const TAKEN_WITHIN = CABLE, TAKEN_S = 60;

/** From her boarders mustering, as the first lieutenant warns, to their boarding (s; T83, Q8: two to three minutes, ESTIMATE). */
export const MUSTER_S = 150;

/** A careful captain waits this long (s) after she is beaten, to see she is done, before he lays her aboard (ESTIMATE). */
export const BOARD_CAREFUL_S = 300;

/** Whether the sloop is beaten, and how: the umpires' ruling, or in real damage her water, her helm or her men. */
export function sloopBeaten(w: World, v: Vessel = ours(w)): "ruled" | "water" | "unmanageable" | "men" | "nerve" | null {
  const r = v.rulings;
  if (r?.beaten) return "ruled";
  if (v.ship.water && wellFeet(v) >= DISABLED_FEET) return "water";
  if (!r) return null;
  if (r.wheel && new Set(r.cut.map((c) => c.group).filter((g) => BRACED.has(g))).size >= 2) return "unmanageable";
  if ((r.killed ?? 0) + (r.wounded ?? 0) >= MOST_MEN * v.cls.complement) return "men";
  if (goneBelow(w, v)) return "nerve";
  return null;
}

/**
 * With nerve on, most of her people at quarters gone below (K4; `BOARD_REFUSED_AT` of them, at which boarders ordered
 * away do not stir): a sloop so is beaten, and an escort so does not board.
 */
export function goneBelow(w: World, v: Vessel): boolean {
  return !!w.nerve && !!v.nerve && brokenShare(v) >= BOARD_REFUSED_AT;
}

/**
 * Our guns fired this step: noted every step, for the escorts' rule of slack (ticket T30: noted only on the convoy's
 * look, one step in twenty, it said "our guns have been silent" while they fired).
 */
export function noteOurShots(w: World, events: readonly GameEvent[]): void {
  const c = w.convoy, us = ours(w);
  if (c && events.some((e) => e.type === "ShotsFired" && (e.data?.by ?? us.id) === us.id)) c.lastShot = w.t;
}

/** One step of the escorts against the sloop: who presses her, and whether she is taken. */
export function stepPress(w: World): GameEvent[] {
  const c = w.convoy;
  if (!c) return [];
  const us = ours(w), out: GameEvent[] = [];
  const beaten = sloopBeaten(w);
  if (beaten) c.beatenSince ??= w.t; else delete c.beatenSince;
  // Who boards (ticket T22): the nearest escort able to, so the other keeps to his merchants; a careful captain
  // only once she has lain beaten BOARD_CAREFUL_S.
  const able = c.vessels.filter((cv) => cv.role === "escort" && cv.believes === "enemy" && cv.state !== "struck" && cv.state !== "taken")
    .map((cv) => w.ships.find((x) => x.id === cv.id)).filter((v): v is Vessel => !!v && !!captainOf(v) && !v.rulings?.beaten);
  const boarder = beaten ? able.sort((a, b) => rangeTo(us.ship, a.ship) - rangeTo(us.ship, b.ship))[0] : undefined;
  for (const cv of c.vessels) {
    const ship = w.ships.find((x) => x.id === cv.id), captain = captainOf(ship);
    // What he has made up his own mind to in an open-sea fight is his to give up, and not this rule's (laying-on.ts): it is for a sloop that is beaten.
    if (captain && ship !== boarder && !(w.handToHand?.open && w.handToHand.enemy === cv.id && captain.mind?.comes !== undefined)) { delete captain.boarding; delete cv.mustered; }
  }
  if (boarder) {
    const cap = captainOf(boarder)!;
    if (!cap.boarding && (cap.temperament === "eager" || w.t - c.beatenSince! >= BOARD_CAREFUL_S)) {
      cap.boarding = true;
      const bv = c.vessels.find((x) => x.id === boarder.id);
      if (bv) bv.mustered = w.t;
      // Her boarders called away: a shock to her own people (K4; nothing with nerve off).
      if (w.nerve) boardOrdered(w, boarder);
      out.push({ t: w.t, type: "EscortBoarding", significance: 3, data: { vessel: boarder.id, name: boarder.ship.name } });
    }
  }
  for (const cv of c.vessels) {
    if (cv.role !== "escort" || cv.believes !== "enemy" || cv.state === "struck" || cv.state === "taken") continue;
    const v = w.ships.find((x) => x.id === cv.id), cap = captainOf(v);
    if (!v || !cap || v.rulings?.beaten) continue;
    const range = rangeTo(us.ship, v.ship);
    // Slack: our guns silent, and not closing her, since she knew us (or since our last shot, or our last cable gained), with her in our reach.
    const ref = (cv.active ??= { t: w.t, range });
    if (range < ref.range - CABLE || (c.lastShot ?? -Infinity) > ref.t) { ref.t = Math.max(w.t, c.lastShot ?? -Infinity); ref.range = range; }
    // Her own guns' shots, counted by the shot in flight's numbering (shot.ts `loose`).
    const shots = w.gunnery?.next[v.id] ?? 1;
    if (cv.shots !== undefined && shots !== cv.shots) cv.firedAt = w.t;
    cv.shots = shots;
    const firedOn = cv.firedAt !== undefined && w.t - cv.firedAt <= SLACK_S;
    // Under the commodore's orders (T71) the raker keeps her station against a sloop that is only slack: she is there
    // to rake, and the holder judges; she presses a beaten one. So with the weatherly escort to windward (T171): she
    // keeps out of our reach, where our guns may well be silent.
    const slack = range <= reachOf(us.cls).long && w.t - ref.t >= SLACK_S && firedOn && cap.consort?.role !== "rake" && !cap.windward;
    if ((beaten || slack) && !cap.pressing) {
      cap.pressing = true;
      // Our guns laid on her under an order to fire, and silent: none has borne (T83, career-peer-1: "our guns have been
      // silent" with "fire as they bear at the Vigilante" standing and no gun bearing).
      const g = us.guns, laid = !beaten && g?.target === v.id && !!g.fire;
      out.push({ t: w.t, type: "EscortPressing", significance: 2, data: { vessel: v.id, name: v.ship.name, why: beaten ? "beaten" : "slack", ...(laid ? { laid: true } : {}) } });
    }
    // Taken: she lies beaten with this escort close aboard a minute.
    if (beaten && range <= TAKEN_WITHIN) {
      cv.alongsideSince ??= w.t;
      // Only her boarders, mustered MUSTER_S since (T83, item 9: mustered and boarded within the minute); and her
      // people mustered to repel boarders hold them off longer (T82, repel.ts).
      // Laid aboard by her, her boarders mustered at the rail: a shock to our people (T111, K2; nothing with nerve off).
      // Raised as she comes alongside, not as they cross, so that people breaking cut short the time a muster to repel
      // buys (repel.ts), which runs from her coming alongside.
      if (cv.mustered !== undefined) boardedShock(w, us, v.id);
      // Her boarders do not cross while most of her people are below (K4).
      if (w.t - cv.alongsideSince >= takenAfter(us, TAKEN_S, cv.alongsideSince) && cv.mustered !== undefined && w.t - cv.mustered >= MUSTER_S && !goneBelow(w, v) && !c.ended) {
        c.ended = "taken";
        c.takenBy = v.ship.name;
      }
    } else delete cv.alongsideSince;
  }
  return out;
}
