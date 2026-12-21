/**
 * Disguise under false colours (T120, the user, 2026-12-19; docs/design/the-merchant-masters.md, "Disguise"). The
 * period's commonest giveaway was a man-of-war's crowded deck: a sloop's hundred and twenty men where a merchantman
 * carries fifteen. Four orders, each slowing a merchant master's doubt of her (`seesThrough`'s DOUBT_PER_MINUTE, and
 * PLAIN_RANGE's certainty) while it lasts, each at a cost:
 *
 * - **Wave and cheer:** the people line the rail, wave their hats and cheer as a friend would. Seen within WAVE_SEEN:
 *   the doubt at WAVE_HELPS of its rate for WAVE_FOR, then, kept up, WAVE_ODD times it. Not again within WAVE_AGAIN of
 *   the last. It brings the people up from below.
 *   A cheer he sees (within WAVE_SEEN, before it has gone on WAVE_FOR, under French colours) sets his doubt back once
 *   (T134, the user, 2026-12-20): CHEER_UNDOES of his watching is taken back, as if he had seen her that much less,
 *   CHEER_AGAIN as much at each cheer after in the same approach, never more than he has watched (`cheerSeen`).
 * - **The people below:** all but BELOW_KEEP hands below, so she looks thinly manned. The doubt at BELOW_HELPS of its
 *   rate wherever she can make out our people. The cost: the sail worked at BELOW_HANDS of her hands, and no gun.
 *   "Up the people", or beating to quarters, brings them up.
 * - **A hail in French:** within hail, an officer who speaks it hails the merchants there. One who speaks it like a
 *   Frenchman (Mr Lisle) holds PLAIN_RANGE's certainty off for HAIL_FOR and halves the doubt (HAIL_HELPS); one with
 *   poor French gives us away one time in POOR_GIVES_AWAY. With none aboard, none is hailed.
 * - **A slack ship,** the master's standing order: no topgallants or studding sails, the trim let go. The doubt at
 *   SLACK_HELPS of its rate wherever it runs short of hail; about a tenth off her speed (SLACK_EFFICIENCY, measured).
 *   Making sail with topgallants or studding sails, or carrying sail, ends it.
 *
 * The escorts are not touched (the user, 2026-12-19: merchants only): they keep SEEN_THROUGH and the private signal.
 * The figures are the coordinator's defaults (ESTIMATE).
 */
import { CABLE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { canMakeOut } from "./stages.ts";
import { DOUBT_RANGE, PLAIN_RANGE, type Doubt, type Master, type MasterKind } from "./merchant-master.ts";
import { officerAway, boatOfficerName } from "./boats.ts";
import { issueOrder } from "./orders.ts";
import { showySail } from "./judgement.ts";
import { colours, nationOf } from "./colours.ts";
import type { DeckIntent } from "./directive.ts";
import { ours, seedFor, type GameEvent, type Vessel, type World } from "./world.ts";
import type { OrderSpec } from "./types.ts";

export const WAVE_SEEN = 3 * CABLE;
export const WAVE_FOR = 300;
export const WAVE_HELPS = 0.5;
export const WAVE_ODD = 2;
export const WAVE_AGAIN = 900;
/** Seconds of a master's watching a cheer takes back, by his character (T134, the coordinator's default: 5 to 10 minutes). */
export const CHEER_UNDOES: Record<MasterKind, number> = { timid: 300, ordinary: 600, stubborn: 0 };
/** Each cheer after the first in the same approach takes back this share of the one before (T134, ESTIMATE). */
export const CHEER_AGAIN = 0.5;
export const BELOW_HELPS = 0.4;
export const BELOW_KEEP = 12;
export const BELOW_HANDS = 1 / 3;
export const HAIL_FOR = 600;
export const HAIL_HELPS = 0.5;
export const POOR_GIVES_AWAY = 3;
export const SLACK_HELPS = 0.7;
/** Careless trim: the sails' force and the trim's error, kept with the sailing (measured with the topgallants in). */
export { SLACK_EFFICIENCY, SLACK_TRIM } from "../sailing/modifiers.ts";

export interface Disguise {
  /** The people waving and cheering at the rail, since when (s). */
  wave?: { since: number };
  /** When they were last set to it (s): not again within WAVE_AGAIN. */
  waved?: number;
  /** The people below, since when (s). */
  below?: { since: number };
  /** Each merchant hailed in French by an officer who speaks it well, and when (s). */
  hailed?: Record<string, number>;
  /** The merchants a poor hail gave us away to, not yet told the convoy (convoy.ts reads and clears it). */
  gaveAway?: string[];
  /** The master's standing order for a slack ship, since when (s). */
  slack?: { since: number };
  /** The first lieutenant has said the cheering has gone on long enough to look odd. */
  oddTold?: true;
  /** The slack ship ended by sail made, not yet said by the master. */
  slackEnded?: true;
}

type DisguiseOrder = Extract<DeckIntent, { kind: "disguise" }>;

const NONE: Doubt = { rate: 1, plain: true };

/** How a merchant master's doubt of us runs at this range, by what he sees of our disguise. */
export function doubtOf(w: World, v: Vessel, range: number): Doubt {
  const us = ours(w), d = us.disguise;
  if (!d) return NONE;
  let rate = 1, plain = true;
  if (d.wave && range <= WAVE_SEEN) rate *= w.t - d.wave.since < WAVE_FOR ? WAVE_HELPS : WAVE_ODD;
  if (d.below && (["deck", "masthead"] as const).some((p) => canMakeOut(w, v, p, us, "rig"))) rate *= BELOW_HELPS;
  const hailed = d.hailed?.[v.id];
  if (hailed !== undefined && w.t < hailed + HAIL_FOR) { rate *= HAIL_HELPS; plain = false; }
  if (d.slack && range > PLAIN_RANGE) rate *= SLACK_HELPS;
  return { rate, plain };
}

/**
 * A merchant master's sight of our cheer at this range (T134): the first look at a cheer he can see, before it has
 * gone on long enough to look odd and while we fly French colours, takes back some of his watching (`Master.undone`,
 * which `seesThrough` runs out before any doubt can come). Each cheer once; less at each after in the same approach,
 * which ends when he is beyond DOUBT_RANGE. Returns the seconds taken back.
 */
export function cheerSeen(w: World, m: Master, range: number): number {
  if (range > DOUBT_RANGE) { delete m.cheers; return 0; }
  const us = ours(w), wave = us.disguise?.wave, flying = colours(us);
  if (!wave || range > WAVE_SEEN || w.t - wave.since >= WAVE_FOR || flying === null || flying === nationOf(us)) return 0;
  if (m.cheered === wave.since) return 0;
  const n = m.cheers ?? 0;
  m.cheered = wave.since;
  m.cheers = n + 1;
  const back = Math.min(CHEER_UNDOES[m.kind] * CHEER_AGAIN ** n, m.watched ?? 0);
  m.watched = (m.watched ?? 0) - back;
  m.undone = (m.undone ?? 0) + back;
  return back;
}

const disguiseOf = (v: Vessel): Disguise => (v.disguise ??= {});

/** Whether a hail in poor French gave us away to this vessel: told once (convoy.ts). */
export function gaveAway(us: Vessel, id: string): boolean {
  const list = us.disguise?.gaveAway, i = list?.indexOf(id) ?? -1;
  if (i < 0) return false;
  list!.splice(i, 1);
  return true;
}

/** Whether the people are below for the disguise: the sails short-handed and no gun worked (rulings.ts, guns.ts). */
export const peopleBelow = (v: Vessel): boolean => !!v.disguise?.below;

/** The people come up from below: by order, a cheer or quarters. */
export function upThePeople(v: Vessel): boolean {
  if (!v.disguise?.below) return false;
  delete v.disguise.below;
  return true;
}

/**
 * A sail order of ours ends the slack ship when it makes topgallants or studding sails, or carries sail (orders.ts):
 * the master says so at the next step.
 */
export function sailEndsSlack(v: Vessel, spec: OrderSpec): void {
  const d = v.disguise;
  if (!d?.slack) return;
  const showy = spec.kind === "carry-sail" || (spec.kind === "make-sail" && (v.cls.presets[spec.preset] ?? []).some((e) => isShowy(v, e.sail)))
    || (spec.kind === "handle-sail" && spec.work === "set" && spec.sails.some((id) => isShowy(v, id)));
  if (!showy) return;
  delete d.slack;
  delete v.ship.crew.slack;
  d.slackEnded = true;
}

/** What the disguise has to say each step: the cheering gone on too long, the slack ship ended. */
export function stepDisguise(w: World): GameEvent[] {
  const me = ours(w), d = me.disguise, out: GameEvent[] = [];
  if (!d) return out;
  if (d.wave && !d.oddTold && w.t >= d.wave.since + WAVE_FOR) {
    d.oddTold = true;
    out.push({ t: w.t, type: "CheeringOdd", significance: 1, data: {} });
  }
  if (d.slackEnded) {
    delete d.slackEnded;
    out.push({ t: w.t, type: "SlackEnded", significance: 1, data: {} });
  }
  return out;
}

/** The sails a slack ship does not show: topgallants, royals and studding sails. */
const isShowy = (v: Vessel, id: string) => showySail(v.cls, id);
const showy = (v: Vessel) => v.cls.sails.filter((s) => isShowy(v, s.id)).map((s) => s.id);

/** The merchants within hail of us and still taking us for a friend. */
function withinHail(w: World): Vessel[] {
  const us = ours(w).ship;
  return (w.convoy?.vessels ?? [])
    .filter((x) => x.role === "merchant" && x.believes === "friend" && x.state !== "struck" && x.state !== "taken" && x.state !== "escaped")
    .map((x) => w.ships.find((v) => v.id === x.id)!)
    .filter((v) => !!v && Math.hypot(v.ship.x - us.x, v.ship.y - us.y) <= PLAIN_RANGE);
}

/** The officers aboard who could hail in French, best first: his short name and how well he speaks it. */
function speaker(w: World): { short: string; french: "fluent" | "poor" } | null {
  const me = ours(w), away = new Set((me.cls.boats ?? []).filter((b) => officerAway(w, b.id)).map((b) => boatOfficerName(me.cls, b.id)));
  const aboard = (w.people ?? []).filter((p) => p.french && !away.has(p.short));
  const p = aboard.find((x) => x.french === "fluent") ?? aboard.find((x) => x.french === "poor");
  return p ? { short: p.short, french: p.french! } : null;
}

/** Carry out a disguise order and answer it (the first lieutenant; the master the slack ship). */
export function orderDisguise(w: World, order: DisguiseOrder): string {
  const me = ours(w), d = disguiseOf(me);
  switch (order.how) {
    case "wave": {
      // A cheer as to a friend is for French colours (T127, the agent's UAT: carried out under our own).
      const flying = colours(me);
      if (flying === nationOf(me)) return "Wave and cheer them, sir? They can see our own colours.";
      if (flying === null) return "Wave and cheer them, sir? We show no colours.";
      if (d.wave) return "They're at it now, sir.";
      if (d.waved !== undefined && w.t < d.waved + WAVE_AGAIN) return "They cheered her not a quarter of an hour since, sir: again so soon, and it'll look put on.";
      const fromBelow = upThePeople(me);
      d.wave = { since: w.t };
      d.waved = w.t;
      delete d.oddTold;
      return `Aye aye, sir.${fromBelow ? " Up from below, lads!" : ""} Line the rail, wave your hats and give 'em a cheer, as to a friend!`;
    }
    case "below": {
      if (d.below) return "They're below now, sir.";
      delete d.wave;
      d.below = { since: w.t };
      const guns = me.quarters ? " The guns will be silent while they're down there." : " No gun can be worked, sir, till they come up.";
      return `Aye aye, sir: all below but a dozen hands. She'll show no more men than a merchantman. The sails will be slow with so few.${guns}`;
    }
    case "up":
      if (d.wave) { delete d.wave; return "Aye aye, sir: that'll do, lads. Back to your stations."; }
      return upThePeople(me) ? "Aye aye, sir: up the people!" : "They're on deck, sir.";
    case "end": {
      const had = !!(d.wave || d.below || d.slack);
      delete d.wave;
      upThePeople(me);
      if (d.slack) { delete d.slack; delete me.ship.crew.slack; }
      return had ? "Aye aye, sir: the people to their stations, and she'll be handled like a King's ship again." : "We're showing nothing, sir.";
    }
    case "hail-french": {
      const who = speaker(w);
      if (!who) return "None of us has the French for it, sir.";
      const near = withinHail(w);
      if (!near.length) return "There's none of them within hail, sir.";
      const names = near.map((v) => v.ship.name).join(" and ");
      if (who.french === "fluent") {
        for (const v of near) (d.hailed ??= {})[v.id] = w.t;
        return `Aye aye, sir. ${who.short} hails ${names} in French, as one of their own: where bound, and has she seen an English cruiser?`;
      }
      const dice = new Rng(seedFor(w.rng, `disguise:hail:${Math.round(w.t)}`));
      for (const v of near) {
        if (dice.next() < 1 / POOR_GIVES_AWAY) (d.gaveAway ??= []).push(v.id);
        else (d.hailed ??= {})[v.id] = w.t;
      }
      return `Aye aye, sir. ${who.short} hails ${names}, in such French as he has.`;
    }
    case "slack": {
      if (d.slack) return "She's as slack as a coaster now, sir.";
      d.slack = { since: w.t };
      me.ship.crew.slack = true;
      const set = showy(me).filter((id) => me.ship.sails[id]?.stage === "set" || me.ship.sails[id]?.stage === "flying");
      if (set.length) issueOrder(w, { kind: "handle-sail", work: "furl", sails: set, name: "the topgallants and studding sails", byOfficer: true }, me);
      return `Aye aye, sir: a coaster's rig and a coaster's trim.${set.length ? " In topgallants and studding sails." : ""} She'll lose a little way by it.`;
    }
  }
}
