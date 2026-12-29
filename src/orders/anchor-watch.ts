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
import { onSand } from "./channel-sand.ts";
import { PRESSING_FIRST, pressChecks, windOnBank } from "./on-the-ground.ts";
import { FATHOM, anchorName, type AnchorId } from "../ship/ground-tackle.ts";
import { bottomAt, chartBottom, chartSays, depthAt, rocky } from "../coast/coast.ts";
import { believedDepth, openToTheSea } from "./pilotage.ts";
import { batteryBears, canServe } from "./battery.ts";
import { enemiesInSight } from "./quarters.ts";
import { bears } from "./firing.ts";
import { spokenName } from "./known.ts";
import { boatOfficerOf, seaRisk } from "./boat-officer.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { YARD } from "../core/units.ts";
import { LONG_SCOPE, comingUp, holdingOf, launchNow, plannedScope, swingFoul, tackleOf, type AnchorState } from "./anchors.ts";
import { bitesIn } from "./lay-back.ts";
import { landInSight } from "./land-watch.ts";
import { noticed } from "./findings.ts";
import { aimAbout, ANCHORS } from "./kept.ts";
import { reckonedOf } from "./dead-reckoning.ts";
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
  if (v.comingTo || v.layingBack) return [];
  const watched = tackleOf(v).filter((a) => a.where === "down" && !a.lead && !a.work && a.at);
  const driving = watched.find((a) => a.dragging && (a.slid ?? 0) > DRIVING_M);
  if (driving) {
    const best = advice(world, v, driving);
    // No more cable and no other anchor to give her, and the cable buoyed for it (T178 part 3): he would slip.
    const slips = !best.proposal && driving.buoyed;
    const proposal: OrderSpec | null = slips ? { kind: "anchor", deck: { kind: "anchor", what: "slip", anchor: driving.id } } : best.proposal;
    const facts = { ...best.facts, ...(slips ? { buoyed: "yes" } : {}) };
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

/**
 * She floats, and the anchor laid out to haul her off is out yet: it holds her where she is, and nobody said so. Her sweeps pulled against it for forty minutes, till the bar
 * shut on her (played as told, 2026-12-28). Riding to a bower, or among the pilot's sands, he would slip it, for to weigh it hauls her to it; with nothing else down, weigh it.
 */
function hauledChecks(v: Vessel): Seen[] {
  // The hands heaving on it yet are doing her no good either: she lay two hours and a half to one that came home as fast as it was hove in (a newcomer's play, 2026-12-28).
  const tackle = tackleOf(v), a = tackle.find((x) => x.hauls && x.where === "down" && (!x.work || (x.work.kind === "heave" && !x.work.weigh && v.clearSince === undefined)));
  if (!a) return [];
  const slip = tackle.some((x) => x.where === "down" && !x.lead);
  return [noticed("stream-offered", { grace: 0, facts: { anchor: anchorName(a.id), holds: slip ? "slip" : "weigh" }, matter: `holds:${a.id}`, proposal: { kind: "anchor", deck: { kind: "anchor", what: slip ? "slip" : "weigh", anchor: a.id } } })];
}

/** The first lieutenant, she fast aground: the stream anchor (else the kedge) carried out the way she came on. */
function agroundChecks(world: World, v: Vessel): Seen[] {
  const g = v.ship.aground;
  if (!g) return hauledChecks(v);
  // In the pilot's channel it goes across to the deep water, and is offered only where it can serve (channel-sand.ts).
  const sand = onSand(world);
  if (sand && !(sand.lee && sand.lifts)) return [];
  // Pressed off with sail first, where the wind serves for it: an anchor takes the boat half an hour.
  if (windOnBank(world, v) === "off" && world.t < g.since + PRESSING_FIRST) return [];
  const tackle = tackleOf(v);
  if (tackle.some((a) => a.where === "laying-out" || (a.where === "down" && a.lead))) return [];
  // Ordered, and waiting for the launch: he sees it done, and asks no more (kept.ts).
  if (aimAbout(world, ANCHORS)?.want === "lay-out") return [];
  const ready = (id: AnchorId) => tackle.find((a) => a.id === id && a.bent && (a.where === "stowed" || a.where === "cock-billed") && !a.work);
  const a = ready("stream") ?? ready("kedge");
  if (!a) {
    // None bent (T89, 17): he offers to bend the stream's cable first, to carry it out once it is.
    const unbent = tackle.find((x) => (x.id === "stream" || x.id === "kedge") && !x.bent && !x.work && x.where === "stowed");
    if (!unbent || tackle.some((x) => (x.id === "stream" || x.id === "kedge") && x.work)) return [];
    return [noticed("stream-offered", { due: g.since + AGROUND_OFFER_S, facts: { anchor: anchorName(unbent.id), unbent: "yes" }, matter: `bend:${unbent.id}`, proposal: { kind: "anchor", deck: { kind: "anchor", what: "bend", anchor: unbent.id } } })];
  }
  // An offer that cannot be carried out now is not made (2026-12-28): with the launch away he asked every minute, and answered each yes with why not.
  const launch = launchNow(world, v);
  if (launch !== null && launch !== "free" && launch !== "boat astern") return [];
  const ahead = g.at === "heel";
  const deck = { kind: "anchor" as const, what: "kedge" as const, anchor: a.id, ...(sand ? { toward: sand.clear } : ahead ? { ahead: true as const } : { astern: true as const }) };
  return [noticed("stream-offered", { due: g.since + AGROUND_OFFER_S, facts: { anchor: anchorName(a.id), way: sand ? (sand.side === "east" ? "to the westward" : "to the eastward") : ahead ? "ahead" : "astern" }, matter: a.id, proposal: { kind: "anchor", deck } })];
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
  // By the chart where he has her, which is what the slate shows (T220), and not where she truly is.
  const depth = chartSays(world, reckonedOf(world));
  if (!(depth > 0 && depth < SOUNDINGS)) return [];
  return [noticed("cables-unbent", { due: world.t, facts: {}, proposal: { kind: "anchor", deck: { kind: "anchor", what: "bend" } } })];
}

/** The mean wind (kn) from which he no longer offers to slip for an enemy: force 7. */
const SLIP_WIND_KN = 28;
/** The same with the land under her lee (kn): force 6, in which a ship under close-reefed topsails makes little or nothing to windward. The land counts so near (m, two miles). ESTIMATES. */
const SLIP_LEE_KN = 22, LEE_LAND = 2 * NAUTICAL_MILE;

/** Whether the chart gives land within two miles of her down the wind. */
function landUnderLee(world: World): boolean {
  if (!world.coast) return false;
  const a = ((world.wind.meanDir + 180) * Math.PI) / 180, r = reckonedOf(world);
  for (let d = CABLE; d <= LEE_LAND; d += CABLE) if (chartSays(world, { x: r.x + d * Math.sin(a), y: r.y + d * Math.cos(a) }) <= 0) return true;
  return false;
}

/** The first lieutenant at anchor: an enemy in sight and made out (T90), he offers to slip; a battery bearing on her, or an enemy at anchor her broadside does not bear on, a spring, in a sea a boat can work in. */
function threatChecks(world: World, v: Vessel): Seen[] {
  const down = tackleOf(v).find((a) => a.where === "down" && !a.lead && !a.work);
  if (!down) return [];
  const out: Seen[] = [];
  // Not in a blow of force 7 or more (anchoring.md, Decided here 25): no seaman slips to go out to an enemy on a lee
  // shore in a gale. The matter is the enemy: declined, he does not ask again because another anchor is the one down.
  // With the patrol lugger about, lying quiet is as good a choice: the watch on her speaks of it (patrol-watch.ts).
  if (world.patrol) return out;
  // With the land under her lee he waits for it to go down below force 6 (scripts/yes-man.ts, 2026-12-28: offered the moment
  // it fell from force 7, for an unarmed coaster, she was on the sand twenty-six minutes after the yes).
  // One lying at anchor herself within gun-shot is going nowhere, and the guns and the boats can come at her from here: a spring, below, and no slipping.
  const kn = toKnots(world.wind.meanSpeed), near = kn < SLIP_WIND_KN ? enemiesInSight(world, v, { madeOut: true }).find((x) => !(x.crew.moored && Math.hypot(x.ship.x - v.ship.x, x.ship.y - v.ship.y) <= VESSEL_REACH)) : undefined;
  const enemy = near && kn >= SLIP_LEE_KN && landUnderLee(world) ? undefined : near;
  if (enemy) out.push(noticed("slip-offered", { due: world.t, facts: {}, matter: enemy.id, proposal: { kind: "anchor", deck: { kind: "anchor", what: "slip", ...(tackleOf(v).filter((a) => a.where === "down" && !a.lead && !a.work).length > 1 ? {} : { anchor: down.id }) } } }));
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
  return [...watchChecks(world, v), ...pressChecks(world, v), ...agroundChecks(world, v), ...cablesChecks(world, v), ...threatChecks(world, v), ...leadChecks(v), ...waitChecks(world, v)];
}

/** How near the coast (m) he offers to anchor her, "within a few miles", and in how much water (m) at most: deeper, the cable is long to veer and longer to weigh. ESTIMATES. */
const NEAR_COAST = 4 * NAUTICAL_MILE, MOST_WATER = 25 * FATHOM;

/** How often (s) he looks over the chart about her: it changes slowly, and the look is the costly part. */
const WAIT_LOOK = 30;

/** A boat of ours away, or a party still to be landed, fetched or taken off by one: she must wait hereabouts. */
function boatToWaitFor(world: World): boolean {
  const sv = world.service;
  // Not on a night too rough for the boat till the captain has said to risk her (T178 part 2): he may be going home.
  if (sv && !sv.ended) return sv.capsize === undefined || !!sv.risked;
  return (!!world.raidLevel && !world.raidLevel.ended) || world.ships.slice(1).some((x) => !!boatOfficerOf(x)) || (world.landingsDue?.length ?? 0) > 0;
}

/** So long (s) she has lain to by order before he speaks of an anchor: the captain heaves to for a boat to be got out, and the hands have that to do first (T275). ESTIMATE. */
export const LAIN_TO = 300;

/** So long after he has said that she gains nothing against the stream (s, ESTIMATE), he offers to anchor for it. */
const TIDE_OFFER = 900;

/**
 * Waiting for a boat off the coast (T178 part 3; the user, 2026-12-21). Hove to by order, in water his cable serves, on
 * ground that holds, clear to swing and out of the reach of a battery and of an enemy, the master offers to anchor. At
 * anchor in the open, the first lieutenant offers to buoy the cable; with the master's offer he only says he would.
 */
function waitChecks(world: World, v: Vessel): Seen[] {
  const o = world.officers;
  if (!world.coast || v.ship.aground || v.comingTo || v.anchorThere) return [];
  if (v.deepSea) return []; // hove to for the deep-sea lead, and to stand on after it
  const m = v.crew.manoeuvre;
  if (m?.kind !== "heave-to") delete o.hoveByOrder;
  if (m?.kind !== "heave-to" || !m.done) delete o.layToAt; else o.layToAt ??= world.t;
  if (!boatToWaitFor(world)) return [];
  const down = tackleOf(v).filter((a) => a.where === "down" && !a.lead);
  // Or beating to a place and gaining nothing against the stream (tide-set.ts): to wait for the turn of it.
  const tide = world.t - (world.tideSet?.stemAt ?? -Infinity) < TIDE_OFFER && (!!world.keepOff?.board || (v.order?.status === "active" && v.order.spec.kind === "make-for"));
  if (!down.length && !tide && !(o.hoveByOrder && o.layToAt !== undefined && world.t - o.layToAt >= LAIN_TO)) return [];
  if (!o.waitLook || world.t - o.waitLook.t >= WAIT_LOOK) o.waitLook = { t: world.t, near: coastNear(world, v), open: openToTheSea(world, v) };
  const { near, open } = o.waitLook;
  if (down.length) {
    const a = down[0]!;
    if (!(a.bitten || a.upTold) || (a.slid ?? 0) > DRIVING_M || a.work || a.buoyed || a.buoying !== undefined || !open) return [];
    return [noticed("buoy-offered", { due: world.t, facts: {}, matter: "the cable buoyed", proposal: { kind: "anchor", deck: { kind: "anchor", what: "buoy", anchor: a.id } } })];
  }
  if (!near || v.quarters || enemiesInSight(world, v, { madeOut: true }).length) return [];
  if ((world.batteries ?? []).some((b) => canServe(b) && Math.hypot(b.x - v.ship.x, b.y - v.ship.y) <= BATTERY_REACH)) return [];
  const bower = tackleOf(v).find((a) => (a.id === "best-bower" || a.id === "small-bower") && (a.where === "stowed" || a.where === "cock-billed"));
  if (!bower) return [];
  const { depth, by, noBottom } = believedDepth(world, v, v.ship), scope = plannedScope(world);
  const cable = v.cls.groundTackle?.anchors.find((s) => s.id === bower.id)?.cable.length ?? 0;
  if (!(depth > 0) || depth > MOST_WATER || depth * scope > cable) return [];
  const ground = chartBottom(world, v.ship);
  if (rocky(ground) || swingFoul(world, v, v.ship, scope)) return [];
  const facts = { fathoms: String(Math.round(depth / FATHOM)), ground, ...(by === "chart" || noBottom ? { chart: "yes" } : {}), ...(open ? { open: "yes" } : {}), ...(tide ? { tide: "yes" } : {}) };
  return [noticed("anchor-to-wait", { due: world.t, facts, matter: "an anchorage to wait in", proposal: { kind: "anchor", deck: { kind: "anchor", what: "come-to" } } })];
}

/** Whether his chart shows land within NEAR_COAST of her. */
function coastNear(world: World, v: Vessel): boolean {
  for (let deg = 0; deg < 360; deg += 15) {
    const ex = Math.sin((deg * Math.PI) / 180), ny = Math.cos((deg * Math.PI) / 180);
    for (let d = CABLE; d <= NEAR_COAST; d += CABLE) if (chartSays(world, { x: v.ship.x + d * ex, y: v.ship.y + d * ny }) <= 0) return true;
  }
  return false;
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
 * Why the anchor has not bitten, how long he thinks it will be, and how he will know (T223): by the strain on the cable and
 * by bearings of the shore; with no land to be seen, by the lead left on the ground, whose line grows ahead if she drives
 * (the drift lead, Steel p. 291; docs/references/anchors.md, 2.2).
 */
function notBitten(world: World, v: Vessel, a: AnchorState): string {
  const why = "It has not bitten yet, sir: the cable's slack, and it bites only when she has drifted back and drawn it taut.";
  const min = bitesIn(world, v, a) / 60;
  const when = v.layingBack ? "I'm laying her back on it now." : min === Infinity ? "There's no wind or stream to take her back, so I can't say when."
    : min > 45 ? "That may be an hour or more." : min < 5 ? "That should be a few minutes." : `That should be about ${numberWords(Math.round(min / 5) * 5)} minutes.`;
  const tell = `I'll know by the strain on the cable, and by ${landInSight(world) ? "bearings of the shore" : "a lead on the ground, for there's no land to be seen to take a bearing of"}.`;
  return `${why} ${when} ${tell}${v.layingBack || v.comingTo ? "" : " (lay her back on her cable, to have it sooner)"}`;
}

/** What eases a ship that snubs at her cable (T223): more of it, for its weight gives before it comes taut (Steel p. 299). */
export function snubbingAnswer(world: World, v: Vessel): string {
  const a = tackleOf(v).find((x) => x.where === "down" && !x.lead && x.at);
  if (!a) return "We're not at anchor, sir.";
  if (!a.bitten) return "It's slack yet, sir. Checked as it runs, it will come taut without a jerk. (lay her back on her cable)";
  const scope = (a.out ?? 0) / Math.max(1, depthAt(world, a.at!));
  return `More cable, sir: its weight hangs in a curve, and gives as she pitches before it comes taut. We have ${numberWords(Math.max(1, Math.round(scope)))} times the depth out. (veer more cable${scope < LONG_SCOPE - 0.5 ? ", or veer to the long service" : ""})`;
}

/**
 * "How is she riding?" (A10b): the anchor she rides to, the depth and ground where it lies, the cable veered, and
 * how it holds, as the master judges it (his anchor watch's measures). Not at anchor, he says so.
 */
export function ridingAnswer(world: World, v: Vessel): string {
  const tackle = tackleOf(v);
  const a = tackle.find((x) => x.where === "down" && !x.lead && x.at);
  const up = comingUp(world, v);
  if (up && (!a || a.id === up.id)) {
    const it = anchorName(up.id), min = Math.max(1, Math.round(up.seconds / 60)), left = `${numberWords(min)} minute${min === 1 ? "" : "s"}`;
    return up.stage === "hove in" ? `We're weighing, sir: ${it}'s cable is being hove in, with ${fathomsIn(a!.out ?? 0)} to come, and she rides to it yet. It'll be up and secured in about ${left}.`
      : up.stage === "a-weigh" ? `We're not at anchor, sir: ${it} is off the bottom and coming up, and she's free. It'll be secured in about ${left}.`
      : `We're not at anchor, sir: ${it} is up at the bow, being catted and fished. It'll be secured in about ${left}.`;
  }
  if (!a) {
    const laid = tackle.find((x) => x.where === "laying-out" || (x.where === "down" && x.lead));
    return laid ? `We're not at anchor, sir: ${anchorName(laid.id)} is laid out ${laid.lead === "bow" ? "ahead" : "astern"}.` : "We're not at anchor, sir.";
  }
  const bottom = bottomAt(world, a.at!);
  const where = `${anchorName(a.id).replace(/^t/, "T")} is down in ${fathomsIn(Math.max(0, depthAt(world, a.at!)))}${bottom === "unknown" ? "" : `, ${bottom}`}, with ${fathomsIn(a.out ?? 0)} veered.`;
  const how = a.dragging && (a.toldDrag || (a.slid ?? 0) > DRIVING_M) ? `She's dragging, sir: ${anchorName(a.id)} isn't holding, and has slid ${numberWords(Math.max(1, Math.round((a.slid ?? 0) / YARD / 5) * 5))} yards so far. (veer more cable)`
    : !a.bitten && a.upTold ? "She lies quiet to it, sir: there's no strain on the cable."
    : !a.bitten && (a.work?.kind === "heave" || a.work?.kind === "slip") ? `It never bit, sir, and we're ${a.work.kind === "slip" ? "slipping the cable" : a.work.weigh ? "weighing it" : "heaving in"} now.`
    : !a.bitten ? notBitten(world, v, a)
    : (a.watch ?? 0) > RIDING_HARD * holdingOf(world, v, a) ? "She's riding hard, sir."
    : "She holds, sir.";
  const others = tackle.filter((x) => x !== a && x.where === "down" && !x.lead);
  const buoyed = a.buoyed ? " The cable's buoyed, ready to slip." : "";
  return `${where}${others.length ? ` ${others.map((x) => anchorName(x.id)).join(" and ").replace(/^t/, "T")} ${others.length === 1 ? "is" : "are"} down too.` : ""} ${how}${buoyed}`;
}
