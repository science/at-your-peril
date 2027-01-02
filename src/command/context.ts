/**
 * What the parser may refer to: the sail plans the ship's class has, and the marks the captain
 * can see. Built from the captain's perceived situation, never from the truth.
 */
import { stationOf, upTheShrouds } from "../orders/cabin.ts";
import { refusedAll } from "../orders/kergoat-leave.ts";
import * as Maths from "../core/maths.ts";
import { manyBerths } from "../orders/berths.ts";
import { atWork } from "../orders/boat-errand.ts";
import { waypointName } from "../orders/waypoints.ts";
import { quarterOf, relativeBearing } from "../core/angles.ts";
import { alikeOf, baseNameOf, knownByName, knownOf, likeliestFor, madeWords, nameOf, tagShown, type Known } from "../orders/known.ts";
import { vesselToBoard } from "../orders/quarters.ts";
import type { Vessel, World } from "../orders/world.ts";
import { underSweeps } from "../orders/sweeps.ts";
import { kindWord, rigWord } from "../orders/stages.ts";
import { perceive } from "../present/view.ts";
import { exerciseObjects } from "../exercise/exercise.ts";
import { nameKey } from "../objects/objects.ts";
import { isOurs, ours } from "../orders/world.ts";
import { trackedVessel, vesselNames } from "../orders/tracked.ts";
import { gunTarget } from "../orders/firing.ts";
import { nationOf } from "../orders/colours.ts";
import { isOurBoat } from "../orders/boats.ts";
import { rangeWords } from "../core/distance.ts";
import { countWords } from "../core/words.ts";
import type { OfKind } from "./kinds.ts";
import { ferryLeft, LAUNCH, soldiersOf, wantedForAnchor } from "../orders/ferry.ts";
import { wouldSend } from "../orders/trips.ts";
import { standsOffFor, standsOffSand } from "../orders/channel-way.ts";
import { guideAway } from "../orders/channel.ts";
import { mayLeaveRaid } from "../orders/raid-ashore.ts";
import { errandBoat } from "../orders/landing.ts";
import { fighting, ourDeckIsTheirs } from "../orders/boarding.ts";
import { inSight, pickBy, SUPERLATIVES, theChase } from "../orders/superlatives.ts";

export interface MarkRef {
  id: string;
  name: string;
  aliases: string[];
  /** A sail whose name nobody aboard knows: her id is no name she answers to (the-captains-view.md, model 3). */
  unnamed?: true;
  /** A place ashore the level's orders name (T93): made for and asked after ("where is the cove?"), never a vessel. */
  place?: true;
  /** The way the sea lies from a place on the shore (deg true): "a mile off the cove" is a mile that way. */
  seaward?: number;
}

export interface ParseContext {
  /** An enemy is fast alongside and fighting (boarding.ts): the orders of that are read first (boarding-orders.ts). */
  fast?: true;
  /** An enemy who may be laid aboard while she fights, and is not fast yet (laying-on.ts): "board her on the quarter" is an order to the master. */
  foe?: string;
  /** Soldiers of ours are aboard and no part of her company (orders/soldiers.ts): "the soldiers" are they, and not the marines. */
  troops?: true;
  /** Soldiers of ours are aboard, and there is no fight: they may be asked after. */
  troopsAboard?: true;
  /** And it is she who boards us: "to the quarterdeck" is ours. */
  repels?: true;
  /** A party to be landed or taken off by the orders in hand, done or not (T218): "take them in" is the boat's, "home" is out to sea. */
  service?: "land" | "take-off";
  /** Soldiers to be brought off by our boats (ferry.ts), down on the beach yet or not: a boat may be sent in to wait for them. */
  soldiers?: true;
  /** The master has offered the jolly boat to go out by in the dark, and she has not been sent (channel-lead.ts): "send her after all". */
  guideRefused?: true;
  /** A battery to be taken from the land side: the party not yet sent, or away (raid-ashore.ts). "Send the men in" is theirs, and "fall back" their recall. */
  raid?: "ahead" | "ashore";
  /** A night when lights shown to the boat have meanings of their own (the cliff path, the patrol lugger): one calls her off. */
  boatLights?: true;
  /** The ship lies outside the sands, and the boat goes in by the channel (boat-channel.ts). */
  boatChannel?: true;
  /** Off the pilot's entry before there is water on the bar, or setting down on a bank: the tack that stands her off, which is what "lie off" and "stand off" mean there. */
  lieOff?: "larboard" | "starboard";
  /** In the pilot's channel with the passengers landed: her way is out, and "follow the jolly boat" is no order to stand in. */
  outward?: true;
  /** The captain is at the crosstrees, or on his way: "come down" is his own coming down (T312). */
  aloft?: true;
  /** Moved by her sweeps alone (T271): "turn her around" and "stop her" are orders to the men at them. */
  rowed?: true;
  presets: string[];
  marks: MarkRef[];
  /** The vessel to be laid aboard, when a boarding is in hand: "lay her aboard" means her. */
  quarry?: string;
  /** The marks in sight that are vessels (a hoy, a cutter): the ones a station can be kept on. */
  vessels?: string[];
  /** The vessel the master keeps station on, if he does: after the quarry, "her" means her. */
  kept?: string;
  /** The sail most lately sighted and not lost: "what do you make of her?" after "Sail ho!" (playtest 2026-12-11). */
  sighted?: string;
  /** What the guns are laid on (the cask, the ship engaged): "fire at her" means it. */
  gunTarget?: string;
  /** The vessel the captain named last, within NAMED_S and in sight: "close with her" just after "what do you make of the Vigilante?". */
  named?: string;
  /**
   * The vessels the watch knows by name, in sight or not (her name without "the", lower case, to her
   * id), and the vessel "her" means in a question about one: the vessel in hand, else the only one.
   * Absent: the vessels in sight.
   */
  watch?: { names: Record<string, string>; her?: string };
  /** Our own boats away, and the prizes we have taken: an order addressed to one of them is answered as such (addressee.ts). */
  ours?: { boats: string[]; prizes: string[] };
  /** The boats she carries that can be used, by their ids: "all the boats". */
  carries?: string[];
  /** The launch is in the water or at the work, he has not said no to her, and she is not wanted for the anchor: she goes with "the boats" (trips.ts, `wouldSend`). */
  launchReady?: true;
  /** The ship rides to her anchor: her boats lie and load on both sides of her, two on a side (berths.ts). */
  berths?: true;
  /** Every boat of ours in the water is at the ship, and none is away on an errand: there is nobody to be called back. */
  boatsIn?: true;
  /** The jolly boat is away for the soldiers (ferry.ts), or down the channel with her light: no vessel by herself, and not among `ours`. */
  jollyOut?: true;
  /** Vessels struck to us with no prize crew of ours yet (T174, item 3): a signal to one is the signal midshipman's to answer. */
  struck?: string[];
  /** Our guns held for the captain's word (T130, 3): a bare "fire" is the word, a broadside now. Else it is asked which. */
  heldForWord?: true;
  /**
   * Briefed names no sail has been put to (T144): `likely`, the one sail of her rig in sight that an order naming her
   * takes as likeliest (her id, and the briefed name lower case); `unmade`, the rest, asked about.
   */
  briefed?: { likely: { id: string; name: string; briefed: string }[]; unmade: string[] };
  /** The strangers' letters (T150), lower case, to her id: each mark carries "sail b" too, which `tagsRead` puts for "b". */
  tags?: Record<string, string>;
  /** The sails in sight by kind word, named or not (T150 item 5): "chasse maree" to each; `kindRead` reads the word. */
  kinds?: Record<string, OfKind[]>;
  /**
   * The period's words for one of several (T150): "headmost", "headmost chasse maree", "chase" to the name the parser
   * reads her by; `pickRead` puts it for "the headmost chasse-marée", "the leewardmost of them", "the chase".
   */
  picks?: Record<string, string>;
}

/**
 * The context for the captain's orders now: from what he can see, never the truth. The marks of
 * the trial in hand come first, then the rest nearest first. A name two marks share ("the mark
 * boat" on the working-up board) goes to the first; the others keep only the names that are
 * theirs alone ("narrows mark boat"), so every name in the context means one mark.
 */
/** A vessel our people have seen or been told of: one hidden in the fog from the start is not "that ship", nor to be named (misread-orders.md). */
const metWith = (world: World, id: string): boolean => !!knownOf(ours(world), id) || !!world.exercise || !!world.briefing || isOurBoat(world, id);

export function contextFor(world: World): ParseContext {
  // A sea object's other names; another ship answers to her bare name too ("the cutter", "cutter").
  // A sail whose name the ship does not know answers to "the sail" and "the stranger", never to her name (the-captains-view.md, model 3).
  const me = ours(world), book = me.known;
  const strange = (id: string) => !knownByName(world, me, id) && world.ships.some((v) => v.id === id);
  const briefed = briefedNames(world, me);
  const likely = (id: string) => briefed?.likely.filter((l) => l.id === id).flatMap((l) => [l.briefed, `the ${l.briefed}`]) ?? [];
  const nearest = nearestStrangers(world, me, strange);
  const made = (id: string) => { const k = knownOf(me, id); return [...likely(id), ...(nearest.get(id) ?? []), ...(k ? madeWords(world, k) : [])]; };
  const kinds = kindNames(world, me);
  // Her letter (T150), named or not: "sail b", which tagsRead puts for "b" in a tag's place.
  const lettered = (id: string) => { const t = knownOf(me, id)?.tag; return t ? [`sail ${t.toLowerCase()}`] : []; };
  const aliases = (id: string) => strange(id) ? ["sail", "strange sail", "stranger", ...made(id), ...lettered(id)]
    : world.objects.find((o) => o.id === id)?.aliases ?? world.batteries?.find((b) => b.id === id)?.aliases ?? world.ships.slice(1).filter((v) => v.id === id).flatMap((v) => [v.ship.name, ...(kinds.get(v.id) ?? []), ...lettered(v.id)]);
  const ex = world.exercise;
  const inHand = new Set(ex && !ex.result ? exerciseObjects(ex) : []);
  const seen = perceive(world).marks;
  const ordered = [...seen.filter((m) => inHand.has(m.id)), ...seen.filter((m) => !inHand.has(m.id))];
  const claimed = new Set<string>();
  const marks: MarkRef[] = ordered.map((m) => {
    const names = [m.name, ...aliases(m.id)];
    const own = names.filter((n) => !claimed.has(nameKey(n)));
    for (const n of names) claimed.add(nameKey(n));
    const [name, ...rest] = own.length ? own : names;
    return { id: m.id, name: name!, aliases: rest, ...(strange(m.id) ? { unnamed: true as const } : {}) };
  });
  // What the ship knows and the deck cannot see now (the masthead's reports, what was lost in fog) can be named too, so
  // that an order about it is answered with what is known of it (the-captains-view.md, model 3).
  for (const k of Object.values(book?.list ?? {})) {
    // A vessel out of sight is named however she was lost (T27: dropped below the horizon, not only into fog).
    if (k.deck || marks.some((m) => m.id === k.id) || (k.lostAt === undefined && !k.masthead && k.kind !== "vessel")) continue;
    const names = [nameOf(world, k), ...aliases(k.id)].filter((n) => !claimed.has(nameKey(n)));
    for (const n of names) claimed.add(nameKey(n));
    if (names.length) marks.push({ id: k.id, name: names[0]!, aliases: names.slice(1), ...(strange(k.id) ? { unnamed: true as const } : {}) });
  }
  // Working up: the rendezvous is in the captain's orders, so it can be named out of sight.
  const rv = world.board && !marks.some((m) => m.id === "rendezvous") ? world.objects.find((o) => o.id === "rendezvous") : undefined;
  if (rv) {
    const names = [rv.name, ...rv.aliases].filter((n) => !claimed.has(nameKey(n)));
    if (names.length) marks.push({ id: rv.id, name: names[0]!, aliases: names.slice(1) });
  }
  // The pilotage trial's berth is in the captain's orders too (the-coast.md, CS12).
  const berth = ex?.kind === "pilotage" && !ex.result ? ex.pilotage.berth : null;
  if (berth) {
    const names = [berth.name, ...berth.aliases].filter((n) => !claimed.has(nameKey(n)));
    for (const n of names) claimed.add(nameKey(n));
    if (names.length) marks.push({ id: berth.id, name: names[0]!, aliases: names.slice(1) });
  }
  // The places a level's written orders name (T93; 75's find): "make for the cove".
  for (const p of world.levelOrders?.places ?? []) {
    if (marks.some((m) => m.id === p.id) || claimed.has(nameKey(p.name))) continue;
    claimed.add(nameKey(p.name));
    const seaward = world.shorePlaces?.find((s) => s.id === p.id)?.seaward;
    marks.push({ id: p.id, name: p.name, aliases: [], place: true, ...(seaward !== undefined ? { seaward } : {}) });
  }
  // The captain's own waypoints (waypoints.ts): "waypoint P", "mark P", and P alone, but not A alone, which is a word, nor a letter that a sail has.
  for (const [i, w] of (world.waypoints ?? []).entries()) {
    const name = waypointName(w), letter = w.name.length === 1 ? w.name : null;
    if (claimed.has(nameKey(name))) continue;
    claimed.add(nameKey(name));
    // "The waypoint" is the one that he marked last.
    const last = i === world.waypoints!.length - 1 ? ["waypoint", "way point"] : [];
    marks.push({ id: w.id, name, aliases: letter ? [...last, `mark ${letter}`, `point ${letter}`, ...(letter === "A" || Object.values(book?.list ?? {}).some((k) => k.tag === letter) ? [] : [letter])] : [...last, `waypoint ${name.replace(/^(?:the|a) /, "")}`], place: true });
  }
  // The pilot's entry is named in his directions before it is on any chart (channel-entry.ts).
  if (world.channel && !marks.some((m) => m.id === "entry")) marks.push({ id: "entry", name: "the entry", aliases: [], place: true });
  const toBoard = ex?.result ? null : vesselToBoard(world), quarry = toBoard && marks.some((m) => m.id === toBoard) ? toBoard : undefined;
  const ctx: ParseContext = { presets: Object.keys(ours(world).cls.presets), marks };
  // The passengers ashore, the boat's work is the men to be brought off (ferry.ts).
  if (world.service) ctx.service = ferryLeft(world) > 0 && soldiersOf(world)!.place && !world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ship") ? "take-off" : world.service.how ?? "land";
  if (world.handToHand?.open && !world.handToHand.ended && !ctx.fast && !fighting(world) && marks.some((m) => m.id === world.handToHand!.enemy)) ctx.foe = ctx.quarry = world.handToHand.enemy;
  if (fighting(world)) { ctx.fast = true; if (world.handToHand!.repels || ourDeckIsTheirs(world)) ctx.repels = true; }
  if (ours(world).soldiers && world.handToHand && !world.handToHand.ended) ctx.troops = true;
  else if (ours(world).soldiers && !soldiersOf(world)) ctx.troopsAboard = true;
  if (soldiersOf(world) && (ferryLeft(world) > 0 || refusedAll(world))) ctx.soldiers = true;
  const guide = world.channel?.guide;
  if (world.channel && (!guide || guide.stage === "alongside") && Object.values(world.officers.memory).some((r) => r.kind === "jolly-offered")) ctx.guideRefused = true;
  if (world.service?.water) ctx.boatChannel = true;
  if (underSweeps(ours(world))) ctx.rowed = true;
  if (stationOf(world).at === "aloft" || upTheShrouds(world) > 0) ctx.aloft = true;
  if (world.raidDue || (world.raid && world.raid.stage !== "over")) ctx.raid = "ashore";
  else if (mayLeaveRaid(world)) ctx.raid = "ahead";
  if (world.cliff || world.patrol) ctx.boatLights = true;
  if (world.channel && world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore")) ctx.outward = true;
  const lieOff = standsOffFor(world) ?? standsOffSand(world);
  if (lieOff) ctx.lieOff = lieOff;
  if (briefed && (briefed.likely.length || briefed.unmade.length)) ctx.briefed = briefed;
  if (quarry) ctx.quarry = quarry;
  const vessels = marks.filter((m) => trackedVessel(world, m.id)).map((m) => m.id);
  if (vessels.length) ctx.vessels = vessels;
  const kept = ours(world).crew.station?.vessel;
  if (kept && marks.some((m) => m.id === kept)) ctx.kept = kept;
  const laid = gunTarget(world);
  if (laid) ctx.gunTarget = laid.id;
  const named = world.named;
  if (named && world.t - named.t <= NAMED_S && vessels.includes(named.id)) ctx.named = named.id;
  // Only the names our people know her by: a stranger's true name is no name of hers to them (T144).
  const names = Object.fromEntries(Object.entries(vesselNames(world)).flatMap(([n, id]) => {
    if (!strange(id) || !world.briefing?.strangers.includes(id)) return [[n, id]];
    const k = knownOf(me, id), as = k ? nameOf(world, k).toLowerCase().replace(/^the /, "") : null;
    return as ? [[as, id]] : [];
  })), ids = [...new Set(Object.values(names))], st = ours(world).crew;
  // A vessel named after her kind, the only one of it (T82: "make for the gun-brig").
  for (const [id, words] of kinds) for (const word of words) if (ids.includes(id)) names[word.toLowerCase()] ??= id;
  const her = st.station?.vessel ?? st.herCourse?.vessel ?? (st.task?.kind === "alongside" ? st.task.vessel : null) ?? (ids.length === 1 && (vessels.includes(ids[0]!) || metWith(world, ids[0]!)) ? ids[0]! : null);
  if (ids.length) ctx.watch = her ? { names, her } : { names };
  const latest = Object.values(book?.list ?? {}).filter((k) => k.lostAt === undefined && world.ships.some((v) => v.id === k.id && !isOurs(world, v))).sort((a, b) => b.first.t - a.first.t)[0];
  // Nothing in the book yet (the game's first moment): the nearest vessel in sight.
  const near = vessels.map((id) => world.ships.find((v) => v.id === id)).filter((v) => !!v).sort((a, b) => Maths.hypot(a!.ship.x - me.ship.x, a!.ship.y - me.ship.y) - Maths.hypot(b!.ship.x - me.ship.x, b!.ship.y - me.ship.y))[0];
  if (latest) ctx.sighted = latest.id;
  else if (near) ctx.sighted = near.id;
  // Our boats and our prizes: an order addressed to one is answered as such (addressee.ts).
  // Our boats afloat (T155: this asked isOurs, true only of our own ship, so the list was always empty and a boat
  // signalled was answered "not ours to order").
  const boats = world.ships.filter((v) => v !== me && isOurBoat(world, v.id)).map((v) => v.id);
  const prizes = world.convoy?.vessels.filter((x) => x.state === "taken").map((x) => x.id) ?? [];
  const carries = (ours(world).cls.boats ?? []).filter((b) => b.vessel).map((b) => b.id);
  if (carries.length) ctx.carries = carries;
  if (boats.length || prizes.length) ctx.ours = { boats, prizes };
  if (soldiersOf(world)?.ferried?.jolly || guideAway(world)) ctx.jollyOut = true;
  if (soldiersOf(world) && wouldSend(world, LAUNCH) && !wantedForAnchor(world, LAUNCH)) ctx.launchReady = true;
  if (ctx.carries?.length && manyBerths(world)) ctx.berths = true;
  if (boats.length && !ctx.jollyOut && !atWork(world).length && !errandBoat(world)) ctx.boatsIn = true;
  const struck = world.convoy?.vessels.filter((x) => x.state === "struck").map((x) => x.id) ?? [];
  if (struck.length) ctx.struck = struck;
  if (me.guns?.fire === "held") ctx.heldForWord = true;
  // The sails in sight by kind, named or not (T150 item 5).
  const ofKind = kindsInSight(world, me);
  if (Object.keys(ofKind).length) ctx.kinds = ofKind;
  const picks = picksOf(world, me, ofKind);
  if (Object.keys(picks).length) ctx.picks = picks;
  // The letters of the sails the context can name (T150).
  const tags = Object.fromEntries(marks.flatMap((m) => { const t = knownOf(me, m.id)?.tag; return t ? [[t.toLowerCase(), m.id]] : []; }));
  if (Object.keys(tags).length) ctx.tags = tags;
  return ctx;
}

/** The eight points a sail is said to lie towards, in a question which (T150 item 5). */
const EIGHT = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
/** A word as the parser has it: lower case, no hyphen, no accent. */
const plainWord = (w: string) => w.toLowerCase().replace(/-/g, " ").normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * The sails in our book in sight now, by each kind word that fits her (T150 item 5): her kind and rig if she is known
 * by name, else what is made out of her. Each with the name the parser reads her by (her letter's alias, else her name)
 * and the officer's words for her in a question which: her name or kind, her range as last judged, where she lies.
 */
function kindsInSight(world: World, me: Vessel): Record<string, OfKind[]> {
  const out: Record<string, OfKind[]> = {};
  for (const k of Object.values(me.known?.list ?? {})) {
    const v = world.ships.find((x) => x.id === k.id);
    if (!v || v === me || k.kind !== "vessel" || k.lostAt !== undefined || !(k.deck || k.masthead) || isOurBoat(world, k.id)) continue;
    const named = knownByName(world, me, k.id);
    const words = named ? [...new Set([kindWord(v.cls), rigWord(v.cls)])] : madeWords(world, k);
    if (!words.length) continue;
    const name = named ? nameOf(world, k) : baseNameOf(world, k);
    const way = EIGHT[Math.round((((k.last.bearing % 360) + 360) % 360) / 45) % 8]!;
    const say = `${/^the /.test(name) ? name : `the ${name}`}, ${rangeWords(k.last.range / 1852)} to the ${way}`;
    const call = k.tag ? `sail ${k.tag.toLowerCase()}` : plainWord(name).replace(/^the /, "");
    const letter = tagShown(k);
    for (const w of words) (out[plainWord(w)] ??= []).push({ id: k.id, call, say, way: plainWord(way), ...(letter ? { letter } : {}) });
  }
  return out;
}

/** The name the parser reads a vessel in our book by: her letter's alias, else her name (T150). */
function callOf(world: World, k: Known): string {
  return k.tag ? `sail ${k.tag.toLowerCase()}` : plainWord(nameOf(world, k)).replace(/^the /, "");
}

/** Each period word for one of several, alone and with each kind in sight, and "the chase" (T150). */
function picksOf(world: World, me: Vessel, ofKind: Record<string, OfKind[]>): Record<string, string> {
  const out: Record<string, string> = {}, sails = inSight(world, me);
  for (const word of SUPERLATIVES) {
    const all = pickBy(world, me, word, sails);
    if (all) out[word] = callOf(world, all);
    for (const [kind, of] of Object.entries(ofKind)) {
      const one = pickBy(world, me, word, sails.filter((k) => of.some((x) => x.id === k.id)));
      if (one) out[`${word} ${kind}`] = callOf(world, one);
    }
  }
  // The nearest of all ("the nearest sail" is the nearest stranger: `nearestStrangers`), the nearest of a kind when her name is known, and the nearest enemy yet to be beaten: one we know for a man-of-war of theirs, or that shows their colours.
  const off = (x: Known) => Maths.hypot(x.last.x - me.ship.x, x.last.y - me.ship.y), nearest = (of: Known[]) => [...of].sort((a, b) => off(a) - off(b))[0];
  const one = nearest(sails);
  if (one) out["nearest vessel"] = callOf(world, one);
  for (const [kind, of] of Object.entries(ofKind)) { const x = nearest(sails.filter((k) => of.some((y) => y.id === k.id))); if (x && knownByName(world, me, x.id)) out[`nearest ${kind}`] = callOf(world, x); }
  const enemy = nearest(sails.filter((k) => {
    const v = world.ships.find((x) => x.id === k.id), c = world.convoy?.vessels.find((x) => x.id === k.id);
    const theirs = c?.role === "escort" ? k.named || !!k.supposed : false, shows = k.made?.colours?.nation;
    return !v?.rulings?.beaten && c?.state !== "struck" && (theirs || (!!shows && shows !== nationOf(me)) || gunTarget(world)?.id === k.id);
  }));
  if (enemy) out["nearest enemy"] = callOf(world, enemy);
  const chase = theChase(world, me), k = chase ? knownOf(me, chase) : null;
  if (k) out.chase = callOf(world, k);
  return out;
}

/**
 * A vessel known by name may be named after her kind too, when she is the only one of it (T82: "steer for the brig",
 * "the gun-brig", the player guide's "after her kind"): her kind ("gun-brig", "lugger") when no other vessel known is of
 * it, else her rig ("brig") when no other is of that rig or kind. A sail not known by name counts as what has been made
 * out of her. Our own boats and prizes take no such name.
 */
function kindNames(world: World, me: Vessel): Map<string, string[]> {
  const others = world.ships.filter((v) => v !== me && !isOurs(world, v) && (knownOf(me, v.id) || knownByName(world, me, v.id)));
  const of = others.map((v) => {
    const k = knownOf(me, v.id), named = knownByName(world, me, v.id);
    return { v, named, kind: named || k?.made?.force !== undefined ? kindWord(v.cls) : null, rig: named || k?.made?.rig !== undefined ? rigWord(v.cls) : null };
  });
  const kindCount = (w: string) => of.filter((x) => x.kind === w).length, rigCount = (w: string) => of.filter((x) => x.rig === w).length;
  const out = new Map<string, string[]>();
  for (const x of of) {
    if (!x.named) continue;
    const words: string[] = [];
    // Her kind, when no other vessel is of that kind or rig ("the lugger" is no name while chasse-marées are lugger-rigged).
    if (x.kind && x.kind !== "boat" && kindCount(x.kind) === 1 && rigCount(x.kind) <= (x.rig === x.kind ? 1 : 0)) words.push(x.kind);
    if (x.rig && x.rig !== x.kind && x.rig !== "boat" && kindCount(x.rig) === 0 && rigCount(x.rig) === 1) words.push(x.rig);
    if (words.length) out.set(x.v.id, words);
  }
  return out;
}

/** How long a vessel the captain named stays "her" (s). ESTIMATE. */
export const NAMED_S = 600;

/**
 * "Her", no vessel named: the quarry; then the vessel the captain named last (the deck worker's replay of the user's
 * first command, 2026-12-18); then the vessel kept station on; then the vessel the guns are laid on; then the only
 * vessel in sight.
 */
export function herVessel(ctx: ParseContext): string | undefined {
  const laid = ctx.gunTarget && ctx.vessels?.includes(ctx.gunTarget) ? ctx.gunTarget : undefined;
  return ctx.quarry ?? ctx.named ?? ctx.kept ?? laid ?? (ctx.vessels?.length === 1 ? ctx.vessels[0] : undefined);
}

/**
 * The master's question when the vessel meant is not plain ("her" with several in sight, or a name
 * none in sight answers to): he names the vessels he can see, so the captain can name one.
 */
export function whichVessel(ctx: ParseContext, sir = true): string {
  const names = (ctx.vessels ?? []).map((id) => ctx.marks.find((m) => m.id === id)?.name ?? id);
  const s = sir ? ", sir" : "";
  if (names.length === 0) return `I see no vessel hereabouts${s}.`;
  // Several strangers alike are not read over one by one ("a strange sail, a strange sail, a strange sail or a strange sail?", mission-1-newcomer.md): how many, and the letters they go by.
  const times = new Map<string, number>();
  for (const n of names) times.set(n, (times.get(n) ?? 0) + 1);
  if ([...times.values()].some((n) => n > 1)) {
    const kinds = [...times].map(([n, k]) => k > 1 ? `one of the ${countWords(k)} ${n.replace(/^(?:an?|the) /, "").replace(/( (?:on|to|a|ahead|astern)\b.*)?$/, "s$1")}` : n);
    const letters = Object.entries(ctx.tags ?? {}).filter(([, id]) => ctx.vessels!.includes(id)).map(([t]) => t.toUpperCase()).sort();
    return `Which vessel${s}: ${kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} or ${kinds[kinds.length - 1]}` : kinds[0]!}?${letters.length > 1 ? ` (the nearest sail; or by her letter: ${letters.join(", ")})` : " (the nearest sail)"}`;
  }
  if (names.length === 1) return `Which vessel${s}? I see only ${names[0]}.`;
  return `Which vessel${s}, ${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}?`;
}

/**
 * Kinds of vessel the captain might name ("go after the ketch"): in words read only after Jev, one
 * of these with no vessel in sight answering to it is a vessel not seen, and he asks which.
 */
export const VESSEL_KINDS = /\b(?:ketch|brig|brigantine|schooner|sloop|cutter|lugger|hoy|yawl|snow|barque|bark|xebec|felucca|polacre|corvette|frigate|privateer|merchantman|indiaman|galliot|galley|pinnace|smack|prize|chasse maree)\b/;

/** The briefed names no sail has been put to yet, each with the one sail likeliest hers if there is one (T144). */
function briefedNames(world: World, me: Vessel): ParseContext["briefed"] {
  const b = world.briefing;
  if (!b) return undefined;
  const out: NonNullable<ParseContext["briefed"]> = { likely: [], unmade: [] };
  for (const n of b.names) {
    if (knownByName(world, me, n.id) || Object.values(me.known?.list ?? {}).some((k) => k.supposed === n.id)) continue;
    const k = likeliestFor(world, me, n.id);
    // Said with where she lies, if her name does not already say it: "the brig on the starboard bow".
    const where = (x: Known) => (alikeOf(world, me, x).length ? "" : ` ${quarterOf(relativeBearing(me.ship.heading, x.last.bearing))}`);
    if (k) out.likely.push({ id: k.id, name: `${nameOf(world, k)}${where(k)}`, briefed: n.name.toLowerCase() });
    else out.unmade.push(n.name);
  }
  return out;
}

/**
 * "The nearest chasse-marée" (T144): the nearest stranger of each kind our people call alike, and "the nearest sail"
 * the nearest stranger of all, by what the eye sees now. Her id to the words she answers to.
 */
function nearestStrangers(world: World, me: Vessel, strange: (id: string) => boolean): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const seen = perceive(world).marks.filter((m) => strange(m.id)).map((m) => world.ships.find((v) => v.id === m.id)!).filter((v) => !!v);
  const off = (v: Vessel) => Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y);
  const add = (v: Vessel, words: string[]) => out.set(v.id, [...(out.get(v.id) ?? []), ...words.map((w) => `nearest ${w}`)]);
  const byDistance = [...seen].sort((a, b) => off(a) - off(b));
  if (byDistance.length > 1) add(byDistance[0]!, ["sail", "strange sail", "stranger"]);
  const groups = new Map<string, Vessel[]>();
  for (const v of byDistance) {
    const k = knownOf(me, v.id), base = (k ? baseNameOf(world, k) : "the strange sail").replace(/^the /, "");
    groups.set(base, [...(groups.get(base) ?? []), v]);
  }
  for (const [base, vs] of groups) if (vs.length > 1) {
    const k = knownOf(me, vs[0]!.id);
    add(vs[0]!, [...new Set([base, ...(k ? madeWords(world, k) : [])])]);
  }
  return out;
}
