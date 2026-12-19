/**
 * The officers at anchor and aground (anchoring.md, "The officers' part"; A9a).
 *
 * - **The master's anchor watch.** Riding hard: the mean strain on a cable that holds is past a share of what its
 *   anchor will hold (`RIDING_HARD`). Driving: an anchor has slid `DRIVING_M` since it last held, and the lead
 *   over the side shows her moving. For each he advises: veer to the long service if she rides short of it with
 *   cable to give, else let go another anchor ready at the bow, else he says it and has nothing to offer.
 * - **The first lieutenant aground.** Fast aground with the stream anchor (or the kedge) bent and ready, he offers
 *   to carry it out the way she came on: astern if she touched with her forefoot or amidships, ahead if with her heel.
 *
 * The master's own work (coming to, `v.comingTo`) and an anchor laid out or being worked are not watched: they
 * drag by design. The thresholds are ESTIMATES, measured on the frigate riding in sand (anchoring.md, "Decided here").
 */
import { FATHOM, anchorName, type AnchorId } from "../ship/ground-tackle.ts";
import { bottomAt, chartSays, depthAt } from "../coast/coast.ts";
import { batteryBears, canServe } from "./battery.ts";
import { enemiesInSight } from "./quarters.ts";
import { bears } from "./firing.ts";
import { spokenName } from "./known.ts";
import { seaRisk } from "./boat-officer.ts";
import { toKnots } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { LONG_SCOPE, holdingOf, tackleOf, type AnchorState } from "./anchors.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/**
 * Riding hard: the cable's strain over minutes (`AnchorState.watch`) past this share of what the anchor will hold.
 * Measured on the frigate in sand at five times the depth: about 0.28 in force 5, 0.54 in force 6, 0.85 at seven
 * times the depth in force 7; past about 1 she drives. Once he has seen it, it stands until the strain falls below
 * `EASED` of that share: the strain wanders about the mark, and he does not see it come and go.
 */
export const RIDING_HARD = 0.45, EASED = 0.8;
/** Driving: an anchor slid this far since it last held (m). */
export const DRIVING_M = 20;
/** Fast aground this long (s) before the first lieutenant offers the stream anchor. */
export const AGROUND_OFFER_S = 60;

/** Whether she lies at anchor or aground: her sailing is nothing for the officers to remark on. */
export function lyingFast(v: Vessel): boolean {
  return !!v.ship.aground || tackleOf(v).some((a) => a.where === "down" && !a.lead);
}

/** What the master would do for an anchor riding hard or driving: veer to the long service, else let go another. */
function advice(world: World, v: Vessel, a: AnchorState): { proposal: OrderSpec | null; facts: Record<string, string> } {
  // The scope as the deck's veer reckons it: cable out for each unit of depth where the anchor lies.
  const depth = Math.max(1, depthAt(world, a.at!));
  const length = (v.cls.groundTackle?.anchors.find((s) => s.id === a.id)?.cable.length ?? 0) - (a.cableLost ?? 0);
  const scope = (a.out ?? 0) / depth;
  if (scope < LONG_SCOPE - 0.5 && (a.out ?? 0) < length - depth) {
    return { proposal: { kind: "anchor", deck: { kind: "anchor", what: "veer", scope: "long" } }, facts: { scope: numberWords(Math.max(1, Math.round(scope))) } };
  }
  const next = tackleOf(v).find((b) => b !== a && b.bent && b.where === "cock-billed" && !b.work);
  if (next) return { proposal: { kind: "anchor", deck: { kind: "anchor", what: "let-go", anchor: next.id } }, facts: { next: anchorName(next.id) } };
  return { proposal: null, facts: { long: "yes" } };
}

/** The master's anchor watch: each anchor down, riding hard or driving. */
function watchChecks(world: World, v: Vessel): Seen[] {
  if (v.comingTo) return [];
  const watched = tackleOf(v).filter((a) => a.where === "down" && !a.lead && !a.work && a.at);
  const driving = watched.find((a) => a.dragging && (a.slid ?? 0) > DRIVING_M);
  if (driving) {
    const { proposal, facts } = advice(world, v, driving);
    return [noticed("anchor-driving", { due: world.t, facts: { anchor: anchorName(driving.id), ...facts }, matter: driving.id, proposal })];
  }
  // An anchor being let go, veered or hove at: the hands are at it, and he waits to see how she rides after.
  if (tackleOf(v).some((a) => a.work && (a.where === "down" || a.where === "cock-billed"))) return [];
  // A second anchor let go under foot, its cable slack until she drives back onto it: that is all he can give her.
  if (watched.some((a) => !a.bitten)) return [];
  // Riding hard on all her anchors together: the strain they bear against what they hold between them.
  const holding = watched.filter((a) => a.bitten && !a.dragging);
  if (!holding.length) return [];
  const seen = world.officers.findings.some((f) => f.kind === "riding-hard");
  const bar = RIDING_HARD * (seen ? EASED : 1);
  const strain = holding.reduce((n, a) => n + (a.watch ?? 0), 0), hold = holding.reduce((n, a) => n + holdingOf(world, v, a), 0);
  if (strain <= bar * hold) return [];
  const hard = holding.reduce((p, a) => ((a.watch ?? 0) / Math.max(1, holdingOf(world, v, a)) > (p.watch ?? 0) / Math.max(1, holdingOf(world, v, p)) ? a : p));
  const { proposal, facts } = advice(world, v, hard);
  return [noticed("riding-hard", { due: world.t, facts: { anchor: anchorName(hard.id), ...facts, ...(holding.length > 1 ? { both: "yes" } : {}) }, matter: hard.id, proposal })];
}

/** The first lieutenant, she fast aground: the stream anchor (else the kedge) carried out the way she came on. */
function agroundChecks(world: World, v: Vessel): Seen[] {
  const g = v.ship.aground;
  if (!g) return [];
  const tackle = tackleOf(v);
  if (tackle.some((a) => a.where === "laying-out" || (a.where === "down" && a.lead))) return [];
  const ready = (id: AnchorId) => tackle.find((a) => a.id === id && a.bent && (a.where === "stowed" || a.where === "cock-billed") && !a.work);
  const a = ready("stream") ?? ready("kedge");
  if (!a) {
    // None bent (T89, 17): he offers to bend the stream's cable first, to carry it out once it is.
    const unbent = tackle.find((x) => (x.id === "stream" || x.id === "kedge") && !x.bent && !x.work && x.where === "stowed");
    if (!unbent || tackle.some((x) => (x.id === "stream" || x.id === "kedge") && x.work)) return [];
    return [noticed("stream-offered", { due: g.since + AGROUND_OFFER_S, facts: { anchor: anchorName(unbent.id), unbent: "yes" }, matter: `bend:${unbent.id}`, proposal: { kind: "anchor", deck: { kind: "anchor", what: "bend", anchor: unbent.id } } })];
  }
  const ahead = g.at === "heel";
  const deck = { kind: "anchor" as const, what: "kedge" as const, anchor: a.id, ...(ahead ? { ahead: true as const } : { astern: true as const }) };
  return [noticed("stream-offered", { due: g.since + AGROUND_OFFER_S, facts: { anchor: anchorName(a.id), way: ahead ? "ahead" : "astern" }, matter: a.id, proposal: { kind: "anchor", deck } })];
}

/** In soundings: charted depth under this (m, 20 fathoms), the master would have the cables bent. ESTIMATE. */
export const SOUNDINGS = 20 * FATHOM;
/** A battery this near (m) and bearing on her at anchor, the first lieutenant offers a spring. ESTIMATE. */
export const BATTERY_REACH = 2500;

/** An enemy at anchor this near (m, gun-shot for a sloop's guns), and no broadside bearing, the first lieutenant offers a spring. ESTIMATE. */
export const VESSEL_REACH = 1000;

/** The master, under way in soundings with no bower's cable bent: he would have them bent, ready to let go. */
function cablesChecks(world: World, v: Vessel): Seen[] {
  if (!world.coast || v.ship.aground) return [];
  const bowers = tackleOf(v).filter((a) => a.id === "best-bower" || a.id === "small-bower");
  if (!bowers.length || bowers.some((a) => a.bent || a.work)) return [];
  const depth = chartSays(world, v.ship);
  if (!(depth > 0 && depth < SOUNDINGS)) return [];
  return [noticed("cables-unbent", { due: world.t, facts: {}, proposal: { kind: "anchor", deck: { kind: "anchor", what: "bend" } } })];
}

/** The mean wind (kn) from which he no longer offers to slip for an enemy: force 7. */
const SLIP_WIND_KN = 28;

/** The first lieutenant at anchor: an enemy in sight and made out (T90), he offers to slip; a battery bearing on her, or an enemy at anchor her broadside does not bear on, a spring, in a sea a boat can work in. */
function threatChecks(world: World, v: Vessel): Seen[] {
  const down = tackleOf(v).find((a) => a.where === "down" && !a.lead && !a.work);
  if (!down) return [];
  const out: Seen[] = [];
  // Not in a blow of force 7 or more (anchoring.md, Decided here 25): no seaman slips to go out to an enemy on a lee
  // shore in a gale. The matter is the enemy: declined, he does not ask again because another anchor is the one down.
  const enemy = toKnots(world.wind.meanSpeed) < SLIP_WIND_KN ? enemiesInSight(world, v, { madeOut: true })[0] : undefined;
  if (enemy) out.push(noticed("slip-offered", { due: world.t, facts: {}, matter: enemy.id, proposal: { kind: "anchor", deck: { kind: "anchor", what: "slip", anchor: down.id } } }));
  const b = down.spring || seaRisk(toKnots(world.wind.meanSpeed)) ? undefined : (world.batteries ?? []).find((x) => canServe(x) && Math.hypot(x.x - v.ship.x, x.y - v.ship.y) <= BATTERY_REACH && batteryBears(x, v.ship));
  if (b) out.push(noticed("spring-offered", { due: world.t, facts: { name: b.name }, matter: b.id, proposal: { kind: "anchor", deck: { kind: "anchor", what: "spring", how: "rig" } } }));
  // An enemy made out, herself at anchor within gun-shot, and no gun of ours bearing on her (Decided here 21).
  const guns = v.cls.armament ?? [];
  const foe = b || down.spring || !guns.length || seaRisk(toKnots(world.wind.meanSpeed)) ? undefined
    : enemiesInSight(world, v, { madeOut: true }).find((x) => x.crew.moored && Math.hypot(x.ship.x - v.ship.x, x.ship.y - v.ship.y) <= VESSEL_REACH
      && !guns.some((g) => bears(v, g, x.ship)));
  if (foe) out.push(noticed("spring-offered", { due: world.t, facts: { name: spokenName(world, foe.id) ?? foe.ship.name, vessel: "yes" }, matter: foe.id, proposal: { kind: "anchor", deck: { kind: "anchor", what: "spring", how: "rig" } } }));
  return out;
}

/** The officers' findings at anchor and aground, and of the cables nearing land, for our own ship. */
export function anchorChecks(world: World): Seen[] {
  const v = ours(world);
  return [...watchChecks(world, v), ...agroundChecks(world, v), ...cablesChecks(world, v), ...threatChecks(world, v), ...leadChecks(v)];
}

/**
 * Brought up with the captain's own leadsman still calling (the agent's UAT, 2026-12-19: every five minutes for hours at
 * anchor, until the captain belayed it): the master offers to take him out of the chains, once for each anchoring. His
 * own man he takes out unasked (lead.ts); the captain's stays till stopped.
 */
function leadChecks(v: Vessel): Seen[] {
  const lead = v.lead;
  if (!v.crew.moored || v.ship.aground || !lead?.on || lead.by !== "captain" || lead.once) return [];
  const a = tackleOf(v).find((x) => x.where === "down" && !x.lead && x.bitten && !x.dragging && x.at);
  if (!a || a.leadAsked) return [];
  return [noticed("leadsman-at-anchor", { facts: {}, matter: `${a.id}@${Math.round(a.at!.x)},${Math.round(a.at!.y)}`, proposal: { kind: "leadsman-out" } })];
}

/** The master's offer of the leadsman out of the chains is answered: not asked again while she rides to these anchors. */
export function leadAskedAt(v: Vessel): void {
  for (const a of tackleOf(v)) if (a.where === "down") a.leadAsked = true;
}

const fathomsIn = (m: number): string => { const n = Math.max(1, Math.round(m / FATHOM)); return `${numberWords(n)} fathom${n === 1 ? "" : "s"}`; };

/**
 * "How is she riding?" (A10b): the anchor she rides to, the depth and ground where it lies, the cable veered, and
 * how it holds, as the master judges it (his anchor watch's measures). Not at anchor, he says so.
 */
export function ridingAnswer(world: World, v: Vessel): string {
  const tackle = tackleOf(v);
  const a = tackle.find((x) => x.where === "down" && !x.lead && x.at);
  if (!a) {
    const laid = tackle.find((x) => x.where === "laying-out" || (x.where === "down" && x.lead));
    return laid ? `We're not at anchor, sir: ${anchorName(laid.id)} is laid out ${laid.lead === "bow" ? "ahead" : "astern"}.` : "We're not at anchor, sir.";
  }
  const bottom = bottomAt(world, a.at!);
  const where = `${anchorName(a.id).replace(/^t/, "T")} is down in ${fathomsIn(Math.max(0, depthAt(world, a.at!)))}${bottom === "unknown" ? "" : `, ${bottom}`}, with ${fathomsIn(a.out ?? 0)} veered.`;
  const how = a.dragging && (a.slid ?? 0) > DRIVING_M ? "She's driving, sir: the lead shows it."
    : !a.bitten && a.upTold ? "She lies quiet to it, sir: there's no strain on the cable."
    : !a.bitten ? "It has not bitten yet, sir."
    : (a.watch ?? 0) > RIDING_HARD * holdingOf(world, v, a) ? "She's riding hard, sir."
    : "She holds, sir.";
  const others = tackle.filter((x) => x !== a && x.where === "down" && !x.lead);
  return `${where}${others.length ? ` ${others.map((x) => anchorName(x.id)).join(" and ").replace(/^t/, "T")} ${others.length === 1 ? "is" : "are"} down too.` : ""} ${how}`;
}
