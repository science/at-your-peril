/**
 * "What would you advise?" with an aim in hand, or aground (T91, from T90's fault 2): the master names the next step,
 * when the officers' findings have nothing to offer and he is not getting her under way.
 * - Aground: "She's fast on the sand, sir: we'll lay out the kedge and heave her off on the flood, at about two."
 * - The raid, nothing sent yet: by day, "Stand off out of their reach and wait for dark, sir."
 * - The anchorage, not yet brought up, by its written orders (T93): "Bring her to in about nine fathoms on the sand, sir:
 *   the anchorage bears south, about a mile." Without them, the nearest ground of five or six fathoms by the chart.
 */
import * as Maths from "../core/maths.ts";
import { fighting } from "../orders/boarding.ts";
import { cliffStep } from "../orders/cliff-aims.ts";
import { boatInAdvice } from "./cliff-words.ts";
import { berthCosts, choosingBerth, nightFacts } from "../orders/patrol-counsel.ts";
import { berthsWords, boatAwayAdvice } from "./patrol-words.ts";
import { boatsHome } from "../orders/patrol-watch.ts";
import { errandBoat } from "../orders/landing.ts";
import { answerReminder, lastSeenLantern } from "../orders/lanterns.ts";
import { boardingAdvice, gunsAdvice } from "./boarding-words.ts";
import { sortieAdvice } from "./sortie-words.ts";
import { prizeAnswer } from "./prize-answer.ts";
import { picketAdvice } from "./picket-words.ts";
import { counselUnanswered, surfNow } from "../orders/surf-counsel.ts";
import { doubtOf, reckonedOf } from "../orders/dead-reckoning.ts";
import { numberWords, withinWords } from "../core/words.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { masterTides } from "../orders/pilotage.ts";
import { aboutTimeWords, eveningHour } from "../core/clock.ts";
import { rocky, bottomAt, chartedDepth } from "../coast/coast.ts";
import { tackleOf } from "../orders/anchors.ts";
import { FATHOM } from "../orders/lead.ts";
import { bearingWords } from "../orders/bearing-words.ts";
import { floatsAt, groundWords } from "../orders/master-asks.ts";
import { onSand } from "../orders/channel-sand.ts";
import { firstLieutenantOf } from "./speaker.ts";
import { nextDark } from "../orders/raid-council.ts";
import { knownOf } from "../orders/known.ts";
import { rigWord } from "../orders/stages.ts";
import { crippled, WEATHERLIER } from "../orders/windward-fight.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";

/** The ground he looks for to anchor in: this depth below datum (fathoms), not rock, within this reach (m), at this step. */
const BERTH_FM = { from: 5, to: 6 }, BERTH_REACH = 4000, BERTH_STEP = 100;

/** The morning tide is to come yet. */
const tidesLeft = (world: World): boolean => { const n = world.channel?.night; return !n || world.t <= n.low; };
/** Aground: how he means to get her off. Null afloat. */
export function groundAdvice(world: World): string | null {
  const v = ours(world), a = v.ship.aground;
  if (!a) return null;
  const on = `She's fast on the ${groundWords(a.bottom)}, sir`;
  // On the pilot's sand he goes by what the pilot has made of the tide, and by nothing of his own (T284).
  const sand = onSand(world), t = sand ? sand.at ?? null : floatsAt(world, v);
  if (sand && !sand.lifts) return `${on}, and there's not the rise left in this tide to lift her.${tidesLeft(world) ? ` We'll have her off with the morning's: ${firstLieutenantOf(world)} ${world.channel?.night?.readied ? "has it in hand" : "will see to her for it"}.` : ""}`;
  if (sand?.near) return `${on}, and it'll be a near thing: she may lift at the top of the tide, at about ${aboutTimeWords(sand.at!)}, and I'd not promise it.`;
  if (sand && !sand.lee && t !== null) return `${on}: she'll lift at about ${aboutTimeWords(t)}, and the wind will take her clear of it.`;
  if (sand && t === null) return `${on}, with the tide making. I'll tell you when she'll lift once she has done running up it.`;
  if (t === null) return `${on}, and the flood won't lift her: we must lighten her and lay out the kedge.`;
  // Within the quarter that the hour is said to, it was the hour that it is now ("at about three", at three).
  const soon = Math.round((t - world.t) / 60);
  const out = tackleOf(v).filter((x) => x.where === "down" || x.where === "laying-out"), laid = out.length > 0;
  return `${on}: ${laid ? `with ${out.length > 1 ? "the anchors" : out[0]!.id === "kedge" ? "the kedge" : "the anchor"} laid out, we'll` : "we'll lay out the kedge and"} heave her off on the flood, ${soon <= 12 ? `in ${soon <= 1 ? "a minute" : `${numberWords(soon)} minutes`} or so` : `at about ${aboutTimeWords(t)}`}.`;
}

/** The nearest anchoring ground of five or six fathoms, not rock, within reach: its bottom, or null. */
function berthBottom(world: World): string | null {
  if (!world.coast) return null;
  const me = ours(world).ship;
  let best: { d: number; bottom: string } | null = null;
  for (let dx = -BERTH_REACH; dx <= BERTH_REACH; dx += BERTH_STEP) {
    for (let dy = -BERTH_REACH; dy <= BERTH_REACH; dy += BERTH_STEP) {
      const d = Maths.hypot(dx, dy);
      if (d > BERTH_REACH || (best && d >= best.d)) continue;
      const pt = { x: me.x + dx, y: me.y + dy }, fm = chartedDepth(world, pt) / FATHOM;
      if (fm < BERTH_FM.from || fm > BERTH_FM.to) continue;
      const b = bottomAt(world, pt);
      if (rocky(b)) continue;
      best = { d, bottom: groundWords(b) };
    }
  }
  return best?.bottom ?? null;
}

/** Within this of the cove by his reckoning (m), she is lying off it. */
const LYING_OFF_NEAR = 1.5 * NAUTICAL_MILE;

/** Whether the tide will be making at `t`, by his reckoning of the next high and low water; null with no tide. */
function makingAt(world: World, t: number): boolean | null {
  const his = masterTides(world);
  if (!his) return null;
  const now = his.high < his.low, first = Math.min(his.high, his.low), second = Math.max(his.high, his.low);
  return t < first || t >= second ? now : !now;
}

/**
 * The landing and the pickup, their light not yet answered (21's pickup at seed 3, played, 2026-12-18): by day, keep
 * the offing until dark, for they would see her topsails from the heights; after dark, stand in darkened with the
 * lead going and lie off in about ten fathoms; lying off already, watch for the light; with the tide at its hour.
 */
function coveAdvice(world: World): string | null {
  const cove = world.shorePlaces?.find((p) => p.id === "cove"), lantern = world.lanterns?.[0];
  if (!cove || !lantern || world.service?.ended) return null;
  // The night with the lugger, and the boat away: where the boat will look for the ship is what matters.
  const home = world.patrol && errandBoat(world) ? boatsHome(world) : null;
  if (home) return boatAwayAdvice(home);
  if (lantern.answered !== undefined || errandBoat(world)) return null;
  // Their light seen: there is nothing to stand in for.
  if (lastSeenLantern(world)) return answerReminder(world);
  const v = ours(world), r = reckonedOf(world), off = Maths.hypot(cove.x - r.x, cove.y - r.y);
  const where = `the cove bears ${bearingWords(world, r, cove)} by my reckoning`;
  const hour = eveningHour(lantern.from).hour, making = lantern.from > world.t ? makingAt(world, lantern.from) : null; // an hour gone by is no use to him
  const surf = surfNow(world), beach = !surf ? "" : surf === "too far" ? " I can't tell the surf from here." : surf.rough ? "" : " There's some surf on the beach, but the boat can be run in.";
  const tide = making === null ? "" : ` At ${hour} the tide will be ${making ? "making" : "ebbing"}.`;
  const dark = nextDark(world), after = dark === null || dark <= world.t;
  const darken = v.lights === "darkened" ? "" : after ? " We should darken ship." : " We should darken ship before dusk.";
  // Too much surf for the boat, and he has said so (T178 part 2): his advice is the first lieutenant's.
  if (counselUnanswered(world)) return "I'd not send the boat in through that surf, sir: come back tomorrow, when the sea's gone down.";
  if (dark !== null && dark > world.t) {
    return `I'd keep the offing until dark, about ${aboutTimeWords(dark)}, sir, and then stand in: ${where}, and from the heights they'd see our topsails by daylight.${tide}${darken}${beach}`;
  }
  if (off <= LYING_OFF_NEAR) return `We're near enough, sir: lie off in about ten fathoms and keep a sharp lookout for their light; ${where}.${tide}${darken}${beach}`;
  return `I'd stand in for the cove now, sir, darkened, with the lead going, and lie off in about ten fathoms until we have their light: ${where}, and I'd not swear to her within ${withinWords(doubtOf(world))}.${tide}${darken}${beach}`;
}

/** With the level's aim in hand: the raid not yet sent, or the anchorage not yet reached. Null with none. */
function aimAdvice(world: World): string | null {
  const v = ours(world);
  // The night with the patrol lugger: what each berth costs, while the choice of one is before him.
  if (choosingBerth(world)) return berthsWords(berthCosts(world), nightFacts(world));
  // Vessels come out to look at us: what might be done with them now.
  if (world.sortie) return sortieAdvice(world);
  if (fighting(world)) return boardingAdvice(world);
  if (world.picket) { const at = prizeAnswer(world) ?? picketAdvice(world); if (at) return at; }
  if (world.handToHand?.open) { const at = gunsAdvice(world); if (at) return at; }
  // The boat in, on a night with people on the cliff: whether to leave her or call her off, by what the deck can see.
  if (world.cliff && !world.service?.ended && errandBoat(world)) return boatInAdvice(world);
  // The night of the cliff path: what the first lieutenant would do next is the advice, once the light is due.
  const next = world.cliff && !world.service?.ended && world.t >= (world.lanterns?.[0]?.from ?? 0) ? cliffStep(world)?.remind : undefined;
  if (next) return next;
  const cove = coveAdvice(world);
  if (cove) return cove;
  const raid = world.raidLevel;
  if (raid && !raid.ended && !world.council && !world.raid) {
    if (world.raidDue) return `Stand off out of their reach until the party goes, sir: about ${aboutTimeWords(world.raidDue.at)}.`;
    return null; // the first lieutenant's next step, by day as by night: the master would have waited for dark on the day that was chosen, or sent the party from four miles off
  }
  if (world.aims?.some((a) => /\ban anchor\b/i.test(a)) && !v.crew.moored) {
    const place = world.levelOrders?.id === "anchorage" ? world.levelOrders.places?.[0] : undefined;
    if (place && world.coast) return `Bring her to in about nine fathoms on the ${groundWords(bottomAt(world, place))}, sir: the anchorage bears ${bearingWords(world, reckonedOf(world), place)}.`;
    const bottom = berthBottom(world);
    if (bottom) return `Bring her to in five or six fathoms on the ${bottom}, sir.`;
  }
  return null;
}

/** The convoy's escorts in sight, made out for what they are, and not struck. */
function escortsToFight(world: World): Vessel[] {
  const us = ours(world);
  return (world.convoy?.vessels ?? []).filter((x) => x.role === "escort").flatMap((x) => {
    const v = world.ships.find((s) => s.id === x.id), k = knownOf(us, x.id);
    if (!v || v.rulings?.beaten || x.state === "struck" || x.state === "taken") return [];
    return k && k.lostAt === undefined && (k.deck || k.masthead) && (k.named || k.supposed === x.id) ? [v] : [];
  });
}

/**
 * The seaman's view of two escorts to fight (T171, the coordinator, 2026-12-22), when he is asked and only then: the one
 * that lies closer to the wind than we do, the other not, will be off if she is left till last. Null with no such pair.
 */
export function weatherlyAdvice(world: World): string | null {
  const foes = escortsToFight(world), mine = ours(world).crew.weatherliness.closeHauledTwa;
  if (foes.length < 2) return null;
  const closer = foes.filter((v) => mine - v.crew.weatherliness.closeHauledTwa >= WEATHERLIER && !crippled(v));
  if (closer.length !== 1) return null;
  return `The ${rigWord(closer[0]!.cls)}'s the weatherly one, sir. Leave her till last and she'll be off to windward, and we'll not see her again.`;
}

/** Neither escort made out yet among the sails in sight (docs/review/mission-1-newcomer.md: asked at the first sight of five sails, he saw no two to choose between). */
function escortsUnmade(world: World): boolean {
  const list = Object.values(ours(world).known?.list ?? {}), ids = (world.convoy?.vessels ?? []).filter((x) => x.role === "escort").map((x) => x.id);
  return !!world.briefing?.escorts?.length && !list.some((k) => ids.includes(k.id) && (k.named || k.supposed)) && (!list.length || list.some((k) => k.kind === "vessel" && !k.named && k.lostAt === undefined));
}

/** "Which should we go for first?" */
export const firstAnswer = (world: World): string => weatherlyAdvice(world)
  ?? (escortsUnmade(world) ? "I can't tell yet which of these sails are the warships, sir. We must stand nearer to them first." : escortsToFight(world).length < 2 ? "I don't see two of them to choose between, sir." : "There's little to choose between them, sir, that I can see.");

/** What the master advises with an aim in hand or aground, or null for the advice as before. */
export function nextStepAdvice(world: World): string | null {
  return groundAdvice(world) ?? aimAdvice(world);
}
