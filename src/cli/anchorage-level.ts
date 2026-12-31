/**
 * The anchorage (anchoring.md, A12): the level that tries the anchors, on the fixture bay (src/coast/fixture-bay.ts),
 * a cove with a sandy floor between rocky points and a tide of ten metres at springs.
 *
 * The brig-sloop Pelican stands in from seaward under topsails, three kilometres off the cove's head, her cables not
 * bent, in a moderate westerly. The master will ask to bend them as she comes into soundings. An hour in, the wind
 * begins to rise, to a gale two hours later, and the sea builds behind it: riding to a single bower at the common
 * scope she will ride hard, and may drive. In the afternoon it falls away again. A French chasse-marée stands in from
 * the north all the while, too far off to be seen until the gale is at its height, running for shelter: taking the
 * brig for French she anchors in the cove near her, and weighs in the evening once the sea is down; under English
 * colours she looks in and bears away. Once she is made out an enemy, the first lieutenant will offer to slip.
 *
 * The times and strengths are the level's choice, for the demo (test/cli/anchoring-demo.test.ts), not a forecast.
 */
import * as Maths from "../core/maths.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { CHASSE_MAREE } from "../ship/classes/chasse-maree.ts";
import { addVessel, createWorld, ours, seedFor, type World } from "../orders/world.ts";
import { bearingWords, type LevelOrders } from "../orders/level-orders.ts";
import { createConvoy } from "../orders/convoy.ts";
import { spokenName } from "../orders/known.ts";
import { drawMaster } from "../orders/merchant-master.ts";
import { Rng } from "../core/rng.ts";
import { estimateWeatherliness } from "../orders/orders.ts";
import { makeCoaster } from "../orders/coaster.ts";
import { FIXTURE_ORIGIN, fixtureBay } from "../coast/fixture-bay.ts";
import { scheduleWindChange } from "../weather/wind.ts";
import { NAUTICAL_MILE, knots } from "../core/units.ts";
import { tackleOf } from "../orders/anchors.ts";
import { dayEpoch } from "../exercise/week.ts";

const WIND_KN = 10;
/** The ship's clock at the start: 08:00. */
export const ANCHORAGE_START = 0;
/** The day's end, midnight (s from 08:00): whatever the stranger has done by then, the level is over. */
export const ANCHORAGE_ENDS = 16 * 3600;
/** The gale: rising from an hour in, at its height two hours later, falling away from the sixth hour. */
export const GALE = { from: 3600, over: 7200, kn: 36, easesAt: 6 * 3600, easesOver: 2 * 3600, after: 8 };
/**
 * The chasse-marée, a French coaster running for shelter (anchoring.md, Decided here 19; her master, orders/coaster.ts):
 * her start this far north of the cove (m), and this far west of it, under double-reefed lugs (in the gale a full lug
 * knocks her round and she lies stalled). She stands in by a mark to windward of the cove's mouth (`via`), then runs
 * down to her berth, where she lies about three cables off the Pelican's bow as the demo brings her up, her broadside
 * not bearing without a spring. Under English colours read she bears away for the offing instead.
 */
export const STRANGER = { x: -5000, y: 72_000, kn: 8, berth: { x: -600, y: 500 }, via: { x: -1200, y: 2200 }, offing: { x: -1500, y: 6000 } };

/** The level's end in words (anchoring.md, Decided here 20): the stranger taken, got away, the gale over, or the day done. */
export function strangerEndWords(w: World): string {
  const cv = w.convoy?.vessels[0], name = cv ? spokenName(w, cv.id) ?? "the stranger" : "the stranger";
  return cv?.state === "taken" ? `${name} is taken` : cv?.state === "escaped" ? `${name} has got away`
    : w.convoy?.ended === "blown-over" ? "the gale has blown itself out" : "the day is done";
}

/**
 * The gale blown out (J6): the master says so, and the first lieutenant how she came through it, by the day's
 * result (the week reads the same, `anchorageResult`).
 */
export function blownOverWords(w: World): string[] {
  const r = anchorageResult(w);
  const lost = r.cablesLost === 1 ? "an anchor and its cable" : `${r.cablesLost} anchors and their cables`;
  const how = r.outcome === "rode-it-out" ? "She rode it out at her anchors, sir: nothing lost."
    : r.outcome === "dragged" ? "She dragged in the worst of it, sir, but her anchors hold her now."
    : r.outcome === "lost-anchor" ? `She rode it out, sir, but we've lost ${lost}.`
    : r.outcome === "put-to-sea" ? "We're clear of the land, sir, and the worst of it is past."
    : "She's on the ground, sir.";
  return ["Master: The gale has blown itself out, sir.", `First lieutenant: ${how}`];
}

/**
 * The level played as a day of mission 2's week (ce's joined mission 2): the blow's direction and its height (kn) from
 * the week's draw, its times as GALE's; and the stranger left out (the week's own sails are its chance meetings).
 */
export interface AnchorageOptions {
  blow?: { from: number; kn: number };
  stranger?: boolean;
  /** The career's ship's name and the week's day, whose date it is (J6: the career's day, as the raid's). */
  ship?: string;
  day?: number;
  /** The week's first morning, in November (T170); absent, the 30th. */
  first?: number;
  /** The Jersey pilot aboard (T219). */
  pilot?: true;
}
/** The options that make the level the career's day, kept in a command log's header (`anchorage`). */
export type AnchorageDay = Pick<AnchorageOptions, "ship" | "day" | "first" | "pilot">;

export function anchorageLevel(seed = 1, opts: AnchorageOptions = {}): World {
  const from = opts.blow?.from ?? 270, galeKn = opts.blow?.kn ?? GALE.kn;
  const world = createWorld({
    cls: ALBATROSS, name: opts.ship ?? "Pelican", preset: "topsails", heading: 180, speedKn: 4,
    wind: { from, kn: WIND_KN }, seed, waveHeight: 0.5,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND_KN),
    origin: FIXTURE_ORIGIN, coast: fixtureBay(), t: ANCHORAGE_START,
    ...(opts.day !== undefined ? { epoch: dayEpoch(opts.day, opts.first) } : {}),
  });
  const me = world.ships[0]!;
  me.ship.x = 0;
  me.ship.y = 3000;
  scheduleWindChange(world.wind, { at: GALE.from, over: GALE.over, toSpeed: knots(galeKn) });
  scheduleWindChange(world.wind, { at: GALE.easesAt, over: GALE.easesOver, toSpeed: knots(GALE.after) });
  world.aims = ["Bring the ship to an anchor in the cove", "Keep her safe at her anchors"];
  world.levelOrders = anchorageOrders(world);
  if (opts.pilot) shipPilot(world);
  if (opts.stranger === false) {
    // No stranger: the day ends at midnight all the same, by the convoy's clock with no vessel in it.
    world.convoy = { ...createConvoy([], STRANGER.offing, ANCHORAGE_ENDS), stranger: true };
    return world;
  }
  const stranger = addVessel(world, {
    id: "stranger", cls: CHASSE_MAREE, name: "Espérance", preset: "double-reefed lugs", heading: 180, speedKn: STRANGER.kn,
    x: STRANGER.x, y: STRANGER.y, weatherliness: estimateWeatherliness(CHASSE_MAREE, "plain sail", WIND_KN),
  });
  stranger.nation = "french";
  stranger.colours = "french";
  makeCoaster(stranger, { watch: me.id, berth: STRANGER.berth, via: STRANGER.via, offing: STRANGER.offing });
  // The convoy's one merchant (Decided here 20): fired on she weighs striking as its merchants do, and is taken by boat.
  const master = drawMaster(new Rng(seedFor(world.rng, "stranger:master")));
  world.convoy = { ...createConvoy([{ id: stranger.id, role: "merchant", believes: "friend", state: "sheltering", master }], STRANGER.offing, ANCHORAGE_ENDS), stranger: true };
  return world;
}

/** How the day went, for the week (ce's joined mission 2), read when the level ends (ConvoyEnded). */
export interface AnchorageResult {
  outcome: "rode-it-out" | "dragged" | "lost-anchor" | "wrecked" | "put-to-sea";
  killed: number;
  /** Anchors gone with their cables, or what is left of them: slipped and not recovered, cut, or parted. */
  cablesLost: number;
}

/** Further than this from the anchorage (m), with no anchor down, she has put to sea. */
const OUT_OF_THE_COVE = NAUTICAL_MILE;

/**
 * The day's result, worst first: wrecked (bilged on the rock, or on the ground at the end), put to sea (no anchor
 * down and out of the cove), an anchor lost, dragged (told she drove), else rode it out. Pure.
 */
export function anchorageResult(world: World): AnchorageResult {
  const me = ours(world), tackle = tackleOf(me);
  const cablesLost = tackle.filter((a) => a.where === "lost" || a.where === "slipped").length;
  const killed = me.rulings?.killed ?? 0;
  const bilged = !!me.rulings?.holes?.some((h) => h.unreachable);
  const out = !tackle.some((a) => a.where === "down") && Maths.hypot(me.ship.x - ANCHORAGE.x, me.ship.y - ANCHORAGE.y) > OUT_OF_THE_COVE;
  const outcome: AnchorageResult["outcome"] = bilged || me.ship.aground ? "wrecked" : out ? "put-to-sea" : cablesLost ? "lost-anchor"
    : tackle.some((a) => (a.drags ?? 0) > 0) ? "dragged" : "rode-it-out";
  return { outcome, killed, cablesLost };
}

/** The anchorage: on the sand between the cove's points, where the lead gives about nine fathoms at the start (m). */
export const ANCHORAGE = { id: "anchorage", name: "the anchorage", x: 0, y: 550 };

/**
 * The anchorage's written orders (tickets.md T93, item 1; the user's UAT found the goals unclear): from Captain
 * d'Auvergne at Jersey, as the landing's, the anchorage's bearing worked out from where she starts. The aim, the place,
 * what is expected and what ends the day; the aims of the moment are src/orders/anchorage-aims.ts.
 */
function anchorageOrders(world: World): LevelOrders {
  const where = bearingWords(world, reckonedOf(world), ANCHORAGE);
  return {
    id: "anchorage",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The cove", "The gale that is looked for", "The enemy's coasters", "The day's end"],
    lines: [
      `You are to stand in with His Majesty's sloop under your command to the cove on the coast of Brittany that now bears ${where} of you, and there come to an anchor in about nine fathoms, on the sand between the two rocky points. Your cables are to be bent before you come into soundings.`,
      "The glass is falling, and a westerly gale is looked for before noon. You will ride it out at your anchors, veering to the long service and letting go a second anchor as need be, and keep your ship off the rocks. You are not to put to sea while it blows.",
      "The enemy's coasters run into these coves for shelter. Any such that comes in you may take, or let be, as you judge best, without hazarding the ship.",
      "The day's work ends at midnight. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    places: [{ ...ANCHORAGE, anchor: true }],
    galeLooked: true,
  };
}
