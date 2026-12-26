/**
 * The sortie (docs/design/called-on-deck.md): three French vessels come out from under a battery by day to look at a
 * King's ship: a gun-brig, whose captain leads, an armed lugger, and a chasse-marée with nothing in her but men to look.
 * Their leader's one question is how far from his guns he can go and still get home. He answers it by eye, from how each
 * of his vessels and the sloop would sail in this wind (`sailingTime`, `canCut`), and by his own daring.
 *
 * - **Coming out and looking:** they stand toward her until she lies as near as he likes, and lie by there and look at her.
 * - **She makes off:** they follow, all sail set, till he is as far from home as he dares, or the slowest of them might be cut off.
 * - **She comes at them,** or does nothing: he fights her, or takes them home. Near his battery, or against a ship that
 *   looks hurt, he is bolder.
 * - **Fighting,** the coded captains have the brig and the lugger (captain.ts) under his orders as commodore (consort.ts), and
 *   what is here only watches for when it is time to break off: men or a mast lost, a consort struck, or too far from home.
 * - **Going home,** every vessel shifts for herself. She makes for the nearest battery the sloop can't bar her from, which may
 *   not be the one she came from; caught short of it, she fights, or, unarmed, strikes (convoy.ts).
 *
 * Every distance, time and chance of theirs is an ESTIMATE: no order or journal of such a sortie on this coast was found.
 * What is SOURCED is the habit: armed vessels came out of the ports by day to look at a cruiser and to protect the coasters,
 * and ran back under batteries or ashore when chased (docs/references/first-command-setting.md, particular-service.md).
 */
import { CHALLENGE_RANGE } from "./private-signal.ts";
import { bearingTo, headingToMake, rangeTo, relativeBearing, type Pt } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { CABLE, KNOT, knots, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { depthAt } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { endStation } from "../crew/station.ts";
import { batteryBears, batteryOf } from "./battery.ts";
import { REACH } from "./battery-commander.ts";
import { captainOf, createCaptain, drawCharacter, harmOf, type Character } from "./captain.ts";
import { colours } from "./colours.ts";
import { ceaseFiring, runOutAndFire, setGunTarget, wantedOut } from "./firing.ts";
import { judgeSail, pointOfSail, tabledPlans } from "./judgement.ts";
import { issueOrder } from "./orders.ts";
import { beatToQuarters, clearedForAction } from "./quarters.ts";
import { sightOf } from "./sight.ts";
import { hasStruck } from "./strike.ts";
import type { GroundMinded } from "./sortie-pilot.ts";
import type { SortieWatch } from "./sortie-watch.ts";
import { ours, seedFor, type Vessel, type World } from "./world.ts";

export type Mood = "coming" | "looking" | "following" | "fighting" | "home";
/** Why their leader turned for home. */
export type HomeWhy = "comes-on" | "looked" | "far" | "cut" | "outsailed" | "hurt" | "struck" | "enough" | "lost";

/** A place one of them can run to: the berth she lies in, and the battery over it. */
export interface Refuge extends Pt { id: string; name: string; battery: string }

export interface SortieShip {
  id: string;
  part: "commodore" | "consort" | "scout";
  /** As a coded captain, when she fights (the brig and the lugger). */
  temperament: "eager" | "careful";
  character?: Character;
  /** Where she is making for, going home. */
  refuge?: string;
  chosen?: number;
  /** She is under the guns of her refuge. */
  in?: true;
  /** Caught by herself on the way home, she fights: since when. */
  atBay?: number;
  /** When she last left off fighting at bay, to run for it. */
  slipped?: number;
  /** Beaten under a battery, she runs for the beach: since when; and there, when she took it, and her people gone out of her. */
  beaching?: number;
  ashore?: number;
  /** Taken off the shore in a fight: when. */
  offing?: number;
  steering?: number;
  sail?: string;
  heldTo?: true;
}

export interface Sortie {
  ships: SortieShip[];
  refuges: Refuge[];
  /** The refuge they came out of. */
  from: string;
  mood: Mood;
  since: number;
  nextLook: number;
  /** Their leader: how bold he is (0 to 1), how near he comes to look (m), how long he looks (s), how far from home he will go (m), and how he judges sailing by eye (a share of the truth). */
  daring: number;
  look: number;
  patience: number;
  leash: number;
  eye: number;
  /** How often they have come out after going home. */
  again: number;
  why?: HomeWhy;
  /** Where the guns were fired, a point for every minute there was firing: for what the coast heard of it. */
  heard: (Pt & { t: number })[];
  powder: Record<string, number>;
  /** The beach the passengers are to be taken off, which wants quiet. */
  cove: Pt;
  watch: SortieWatch;
  /** The pilot has turned her from a chase for shoal water ahead (sortie-pilot.ts), and when he last said so. */
  ground?: GroundMinded;
  groundTold?: number;
}

/** He looks about him and thinks again this often (s). */
const LOOK_S = 10;
/** His master will not take her in to less than this under her keel (m). ESTIMATE. */
const UNDER_KEEL = 1;
/** Gunshot: a vessel brought within this of the sloop on her way home has been cut off (m). ESTIMATE. */
export const GUNSHOT = 3 * CABLE;
/** She lies under her battery within this of her berth (m). */
const IN = 500;
/** Bold enough to stand and fight (`stands`): his daring and what is for and against it, over this. */
const STANDS = 0.6;
/** He breaks off with this share of his company down, by temperament (well short of striking). ESTIMATES. */
const BREAKS = { eager: 0.15, careful: 0.09 } as const;
/** A fight that has settled nothing in so long, he breaks off (s). ESTIMATE. */
const ENOUGH_S = 2700;
/** The sloop this near an armed vessel going home by herself, she turns and fights (m); and she runs again when it is this far. ESTIMATES. */
const AT_BAY = 2.5 * CABLE, AWAY_AGAIN = 6 * CABLE;
/** She fights at bay so long before she tries to run again, and runs so long before she is brought to bay again (s). ESTIMATES. */
const BAY_S = 900, SLIPS_S = 600;
/** Going home they fire at her within this (m): the long guns' reach. */
const FIRES = 6 * CABLE;
/** They come out again only this long before dusk (s), and no more than twice. ESTIMATES. */
const LATE = 7200, TWICE = 1;

export const shipOf = (world: World, id: string): Vessel | undefined => world.ships.find((v) => v.id === id);
export const sortieShip = (world: World, id: string): SortieShip | undefined => world.sortie?.ships.find((x) => x.id === id);
/** She is still theirs, afloat and under her own colours. */
export const stillTheirs = (world: World, v: Vessel): boolean => !v.rulings?.beaten && !hasStruck(world, v);
/** Theirs, and still afloat to be reckoned with. */
export const inPlay = (world: World, v: Vessel): boolean => stillTheirs(world, v) && sortieShip(world, v.id)?.ashore === undefined;
export const refugeOf = (s: Sortie, id: string | undefined): Refuge | undefined => s.refuges.find((r) => r.id === id);
/** Their leader: the brig's captain, or with her gone the lugger's. */
export function leaderOf(world: World): Vessel | null {
  for (const part of ["commodore", "consort"] as const) {
    const x = world.sortie!.ships.find((y) => y.part === part), v = x && shipOf(world, x.id);
    if (v && inPlay(world, v)) return v;
  }
  return null;
}

// --- How they would sail ---------------------------------------------------------------------------------------------

/** The best speed she makes on a point of sail in the present wind, by her class's table (m/s): what a seaman knows of his own ship, and judges of another's. */
function bestSpeed(world: World, v: Vessel, twa: number): number {
  const kn = toKnots(world.wind.meanSpeed), plans = tabledPlans(v.cls, kn, pointOfSail(twa, v.crew.weatherliness.closeHauledTwa));
  return plans ? knots(Math.max(...plans.map((p) => p.speedKn))) : Math.max(KNOT, 0.35 * world.wind.meanSpeed);
}

/**
 * How long she would be sailing from `from` to `to` (s) in the present wind under all the sail she can carry: straight if she
 * can lie it, and otherwise beating, by the ground she makes to windward. The stream carries both alike, and is left out.
 */
export function sailingTime(world: World, v: Vessel, from: Pt, to: Pt): number {
  const d = rangeTo(from, to);
  if (d < 1) return 0;
  const off = Math.abs(norm180(bearingTo(from, to) - world.wind.meanDir)), good = v.crew.weatherliness.madeGoodTwa;
  if (off >= good) return d / bestSpeed(world, v, off);
  return (d * Math.cos((off * Math.PI) / 180)) / (bestSpeed(world, v, 0) * Math.cos((good * Math.PI) / 180));
}

/**
 * Whether the sloop, turning for her now, could bring a vessel within gunshot before she is under the guns of `home`: how soon
 * (s), and how far from the berth she would then be (m); null if not. `eye`: her speed as the one who judges it takes it to be.
 */
export function canCut(world: World, v: Vessel, us: Vessel, home: Refuge, eye = 1): { s: number; off: number } | null {
  const a = v.ship, all = sailingTime(world, v, a, home), d = rangeTo(a, home), battery = batteryOf(world, home.battery);
  for (let i = 0; i <= 24; i++) {
    const k = i / 24, p = { x: a.x + (home.x - a.x) * k, y: a.y + (home.y - a.y) * k }, r = rangeTo(us.ship, p);
    // Under the battery she is safe.
    if (battery && battery.silenced === undefined && batteryBears(battery, p) && rangeTo(battery, p) < 0.75 * REACH) return null;
    if ((sailingTime(world, us, us.ship, p) * Math.max(0, 1 - GUNSHOT / Math.max(r, 1))) / eye <= k * all) return { s: k * all, off: d * (1 - k) };
  }
  return null;
}

/** Whether she could be cut off from every one of their batteries, and not only from her own port; as `canCut`, for the one she would be soonest under. */
export function cutFromAll(world: World, v: Vessel, us: Vessel, eye = 1): { s: number; off: number } | null {
  const all = world.sortie!.refuges.map((r) => ({ time: sailingTime(world, v, v.ship, r), cut: canCut(world, v, us, r, eye) }));
  return all.every((x) => x.cut) ? all.sort((a, b) => a.time - b.time)[0]!.cut : null;
}

// --- Orders to his own vessels ----------------------------------------------------------------------------------------

/** All the sail she can carry on the course she steers, as a seaman judges it. */
const mostSail = (world: World, v: Vessel): string =>
  judgeSail(v.cls, { windKn: toKnots(world.wind.meanSpeed), twa: norm180(world.wind.meanDir - v.ship.heading), closeHauledTwa: v.crew.weatherliness.closeHauledTwa }).preset;

function carry(world: World, v: Vessel, x: SortieShip, plan: string): void {
  if (x.sail === plan) return;
  x.sail = plan;
  issueOrder(world, { kind: "make-sail", preset: plan }, v);
}

/** Whether a course runs her into water too shoal within two cables or so. */
const shoalOn = (world: World, v: Vessel, heading: number, within = 400): boolean =>
  [100, 200, 300, 400].some((m) => m <= within && depthAt(world, { x: v.ship.x + m * Math.sin((heading * Math.PI) / 180), y: v.ship.y + m * Math.cos((heading * Math.PI) / 180) }) < v.cls.hull.draught + UNDER_KEEL);

/** The course with the longest run of deep water ahead of it, up to six cables, and of those as good the nearest to hers: out from among rocks. */
function clearest(world: World, v: Vessel): number {
  const close = v.crew.weatherliness.closeHauledTwa, s = v.ship;
  let best = Math.round(s.heading), most = -Infinity;
  for (let d = 0; d <= 180; d += 15) for (const h of [norm360(s.heading + d), norm360(s.heading - d)]) {
    if (Math.abs(norm180(h - world.wind.meanDir)) < close) continue;
    let run = 0;
    while (run < 6 * CABLE && depthAt(world, { x: s.x + (run + 100) * Math.sin((h * Math.PI) / 180), y: s.y + (run + 100) * Math.cos((h * Math.PI) / 180) }) >= v.cls.hull.draught + UNDER_KEEL) run += 100;
    if (run - 2 * d > most) { most = run - 2 * d; best = Math.round(h); }
  }
  return best;
}

/** He steers her for a mark: straight, laid off for the stream; or, to windward, close-hauled on the better tack. His own course never puts her ashore. */
function steerFor(world: World, v: Vessel, x: SortieShip, to: Pt): void {
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done && v.crew.manoeuvre.kind !== "heave-to") return;
  const s = v.ship, wind = world.wind.meanDir, close = v.crew.weatherliness.closeHauledTwa + 2;
  const want = headingToMake(bearingTo(s, to), Math.max(s.u, 2 * KNOT), streamAt(world, s)), off = norm180(want - wind);
  let h = want;
  if (Math.abs(off) < close) {
    // On the tack nearer the mark; he goes about when the other is the nearer by a good deal.
    const now = Math.sign(norm180(s.heading - wind)) || 1, side = Math.abs(off) < 30 && x.steering !== undefined ? now : Math.sign(off) || 1;
    h = wind + side * close;
  }
  if (shoalOn(world, v, h)) {
    // Deeper water on the other tack, or as near this course as there is any.
    const others = [wind + close, wind - close, ...[20, -20, 40, -40, 70, -70, 100, -100, 140, -140, 180].map((d) => h + d)];
    h = others.find((o) => Math.abs(norm180(o - wind)) >= close - 1 && !shoalOn(world, v, o)) ?? h;
  }
  h = Math.round(norm360(h));
  if (!x.heldTo && x.steering !== undefined && Math.abs(norm180(h - x.steering)) < 5) return;
  delete x.heldTo;
  x.steering = h;
  // Through the wind she is tacked, not put about with the helm alone.
  const eye = norm180(wind - s.heading), turn = norm180(h - s.heading);
  if (Math.sign(eye) === Math.sign(turn) && Math.abs(eye) < Math.abs(turn) && s.u > 1) issueOrder(world, { kind: "tack" }, v);
  issueOrder(world, { kind: "steer", heading: h }, v);
}

function lieBy(world: World, v: Vessel, x: SortieShip): void {
  if (x.heldTo) return;
  x.heldTo = true;
  delete x.steering;
  issueOrder(world, { kind: "heave-to" }, v);
}

/** Her coded captain is given her, to fight. */
function giveToCaptain(world: World, v: Vessel, x: SortieShip): void {
  if (x.part === "scout") return;
  // Her master will not have her fought on to the ground: he takes her out to deep water first, and she fights again.
  if ([0, 45, -45].some((d) => shoalOn(world, v, v.ship.heading + d, d ? 200 : 400))) x.offing = world.t;
  if (x.offing !== undefined && world.t - x.offing < 120) {
    takeFromCaptain(world, v, x);
    carry(world, v, x, mostSail(world, v));
    if (x.steering === undefined || shoalOn(world, v, x.steering)) {
      x.steering = clearest(world, v);
      issueOrder(world, { kind: "steer", heading: x.steering }, v);
    }
    firesAsTheyBear(world, v, x);
    return;
  }
  if (captainOf(v)) return;
  beatToQuarters(world, v);
  v.officer = createCaptain(ours(world).id, { temperament: x.temperament, believes: "smart", character: x.character! });
  delete x.steering; delete x.sail; delete x.heldTo;
}

/** And taken from him. */
function takeFromCaptain(world: World, v: Vessel, x: SortieShip): void {
  if (!captainOf(v)) return;
  v.officer = null;
  endStation(v.crew, v.ship);
  if (v.guns?.fire || v.guns?.broadside) ceaseFiring(world, v);
  delete x.steering; delete x.sail; delete x.heldTo;
}

/** The commodore's orders to his consort, the two of them fighting: one holds her broadside, the other rakes her (T71). */
function asConsorts(world: World): void {
  const [a, b] = (["commodore", "consort"] as const).map((part) => shipOf(world, world.sortie!.ships.find((x) => x.part === part)!.id)!);
  const ca = captainOf(a), cb = captainOf(b);
  if (!ca || !cb || ca.consort) return;
  ca.consort = { role: "hold", with: b!.id };
  cb.consort = { role: "rake", with: a!.id };
  world.escorts = "coordinated";
}

/** Not fighting, she fires at the sloop as her guns bear, if she is near enough and known for an enemy. */
function firesAsTheyBear(world: World, v: Vessel, x: SortieShip): void {
  if (x.part === "scout" || !clearedForAction(world, v)) return;
  const us = ours(world), rel = relativeBearing(v.ship, us.ship), near = rangeTo(v.ship, us.ship) <= FIRES;
  if (!near) { if (v.guns?.fire) ceaseFiring(world, v); return; }
  const side = rel >= 0 ? "starboard" : "larboard";
  setGunTarget(world, us.id, v);
  if (!wantedOut(v, side) || !v.guns?.fire) runOutAndFire(world, side, "as-they-bear", v);
}

// --- What their leader makes of her --------------------------------------------------------------------------------------

/** She has lost a mast, or lies on the ground: anyone can see it. */
export const looksHurt = (v: Vessel): boolean => !!v.ship.aground || !!v.rulings?.log.some((x) => x.mast && x.away);
/** How she heads from him: coming at him, or working up to him with the wind foul for it; making off; or neither. */
function hers(world: World, v: Vessel): "comes" | "makes-off" | "lies" {
  const me = ours(world), us = me.ship, to = bearingTo(us, v.ship), a = Math.abs(norm180(us.heading - to)), wind = world.wind.meanDir;
  if (us.u < 1.2 * KNOT) return "lies";
  const close = me.crew.weatherliness.closeHauledTwa;
  if (Math.abs(norm180(us.heading - wind)) < close + 12 && Math.abs(norm180(to - wind)) < close) return "comes";
  return a < 55 ? "comes" : a > 85 ? "makes-off" : "lies";
}
/** How bold he is with her as she looks to him: ill sailed and with few hands to be seen, she tempts him (disguise.ts). ESTIMATES. */
export const boldness = (world: World): number => world.sortie!.daring + (ours(world).disguise?.slack ? 0.25 : 0) + (ours(world).disguise?.below ? 0.1 : 0);
/** And how far he will go after her (m). */
const leashOf = (world: World): number => world.sortie!.leash + 3.5 * NAUTICAL_MILE * (boldness(world) - world.sortie!.daring);
/** How fast he takes her to be, a share of the truth: his eye, and a slack ship looks a slow one. */
const eyeOf = (world: World): number => world.sortie!.eye * (ours(world).disguise?.slack ? 0.75 : 1);
/** Whether a battery of theirs can fire over her at anyone who comes in for her. */
const underGuns = (world: World, v: Vessel): boolean => world.sortie!.refuges.some((r) => { const b = batteryOf(world, r.battery); return !!b && b.silenced === undefined && batteryBears(b, v.ship) && rangeTo(b, v.ship) < 0.75 * REACH; });
/** Whether he stands to fight her here. */
function stands(world: World, lead: Vessel, extra = 0): boolean {
  const s = world.sortie!, us = ours(world);
  const covered = underGuns(world, lead);
  const mates = s.ships.filter((x) => x.part !== "scout" && x.id !== lead.id).some((x) => { const v = shipOf(world, x.id)!; return stillTheirs(world, v) && rangeTo(v.ship, lead.ship) < NAUTICAL_MILE; });
  return boldness(world) + (covered ? 0.3 : 0) + (looksHurt(us) ? 0.4 : 0) - (mates ? 0 : 0.3) + extra > STANDS;
}

const turnTo = (world: World, mood: Mood, why?: HomeWhy): void => {
  const s = world.sortie!;
  s.mood = mood;
  s.since = world.t;
  if (why) s.why = why;
};

/** The French made and set to come out: their leader's character is drawn, and nothing else of them. */
export function makeSortie(world: World, o: { ships: Pick<SortieShip, "id" | "part">[]; refuges: Refuge[]; from: string; cove: Pt }): Sortie {
  const dice = new Rng(seedFor(world.rng, "sortie"));
  const daring = dice.next();
  world.sortie = {
    ships: o.ships.map((x) => ({
      ...x, temperament: x.part === "commodore" && daring > 0.4 ? "eager" : "careful",
      ...(x.part === "scout" ? {} : { character: drawCharacter(new Rng(seedFor(world.rng, `${x.id}:character`))) }),
    })),
    refuges: o.refuges, from: o.from, mood: "coming", since: world.t, nextLook: world.t, daring,
    look: dice.range(0.8, 1.2) * NAUTICAL_MILE, patience: dice.range(300, 720), leash: (3.2 + 3.5 * daring) * NAUTICAL_MILE, eye: dice.range(0.85, 1.15),
    again: 0, heard: [], powder: {}, cove: o.cove, watch: {},
  };
  return world.sortie;
}

/** Their minds, once in LOOK_S: their leader's for them all, and each one's own going home. */
export function stepSortieMinds(world: World): void {
  const s = world.sortie!;
  if (world.t + 1e-9 < s.nextLook) return;
  s.nextLook = world.t + LOOK_S;
  noteGuns(world);
  const lead = leaderOf(world), us = ours(world);
  if (!lead) { for (const x of s.ships) { const v = shipOf(world, x.id)!; if (stillTheirs(world, v)) goesHome(world, v, x); } return; }
  const seen = sightOf(world, lead, us), range = rangeTo(lead.ship, us.ship), home = refugeOf(s, s.from)!, how = hers(world, lead);
  const enemy = world.convoy?.vessels.find((x) => x.id === lead.id)?.believes !== "friend";
  const friend = !enemy && colours(us) === "french";
  // Bold, he comes on within hail of a friend; careful, he keeps a mile off till she has answered his private signal (private-signal.ts).
  const near = !friend ? s.look : boldness(world) >= 0.5 ? 2 * CABLE : Math.min(s.look, 0.95 * CHALLENGE_RANGE);
  const was = s.mood;
  if (was !== "home" && (!seen || (seen.lost !== undefined && world.t - seen.lost > 300))) turnTo(world, "home", "lost");
  switch (s.mood) {
    case "coming":
      if (!friend && how === "makes-off" && range < 3 * NAUTICAL_MILE && world.t - s.since > 120) turnTo(world, "following");
      else if (!friend && how === "comes" && range < s.look + 0.2 * NAUTICAL_MILE) meets(world, lead);
      else if (range <= near) turnTo(world, "looking");
      else if (rangeTo(lead.ship, home) > leashOf(world)) turnTo(world, "home", "far");
      break;
    case "looking":
      if (friend) { if (range > near + 1.5 * CABLE) turnTo(world, "coming"); break; }
      if (how === "makes-off" && range > 0.6 * NAUTICAL_MILE) turnTo(world, "following");
      else if (how === "comes" && range < s.look) meets(world, lead);
      // She lies there and does nothing: long guns against carronades, and the choice of the range his.
      else if (world.t - s.since > s.patience) { if (stands(world, lead, 0.1)) turnTo(world, "fighting"); else turnTo(world, "home", "looked"); }
      break;
    case "following": {
      const far = rangeTo(lead.ship, home);
      if (how === "comes" && range < 1.3 * NAUTICAL_MILE) meets(world, lead);
      else if (range < 4 * CABLE) turnTo(world, "fighting");
      else if (far > leashOf(world)) turnTo(world, "home", "far");
      else if (range > 3 * NAUTICAL_MILE && world.t - s.since > 900) turnTo(world, "home", "outsailed");
      // The careful one will have no vessel of his where the sloop could turn and catch her short of his guns.
      else if (boldness(world) < 0.5 && s.ships.some((x) => { const v = shipOf(world, x.id)!; return stillTheirs(world, v) && !!cutFromAll(world, v, us, eyeOf(world)); })) turnTo(world, "home", "cut");
      break;
    }
    case "fighting": {
      const r = harmOf(lead), c = captainOf(lead);
      const beaten = s.ships.some((x) => x.part !== "scout" && !stillTheirs(world, shipOf(world, x.id)!));
      // A sloop that can hardly answer is worth staying for.
      if (looksHurt(us) && r.men < 2 * BREAKS[s.ships.find((x) => x.id === lead.id)!.temperament] * lead.cls.complement && !beaten) break;
      if (beaten) turnTo(world, "home", "struck");
      else if (s.ships.some((x) => x.part !== "scout" && brokenBy(shipOf(world, x.id)!, x.temperament))) turnTo(world, "home", "hurt");
      else if (rangeTo(lead.ship, home) > leashOf(world) + 0.5 * NAUTICAL_MILE) turnTo(world, "home", "far");
      else if (world.t - s.since > ENOUGH_S || (c && range > 2.5 * NAUTICAL_MILE)) turnTo(world, "home", "enough");
      break;
    }
    case "home": {
      // Not hurt, and she goes off again, or lies there: he may bring them out once more.
      const whole = s.ships.every((x) => { const v = shipOf(world, x.id)!; return inPlay(world, v) && !brokenBy(v, "careful"); });
      const quiet = world.t - s.since > 900 && how !== "comes" && range > 1.2 * NAUTICAL_MILE && range < 3 * NAUTICAL_MILE;
      if (whole && quiet && s.again < TWICE && s.daring > 0.3 && s.why !== "outsailed" && world.convoy && world.t < world.convoy.endsAt - LATE) {
        s.again++;
        for (const x of s.ships) { delete x.in; delete x.refuge; }
        turnTo(world, "coming");
      }
      break;
    }
  }
  for (const x of s.ships) {
    const v = shipOf(world, x.id)!;
    if (stillTheirs(world, v)) sails(world, v, x, lead);
    else if (captainOf(v)) v.officer = null;
  }
  if (s.mood === "fighting") asConsorts(world);
}

const brokenBy = (v: Vessel, t: "eager" | "careful"): boolean => harmOf(v).men >= BREAKS[t] * v.cls.complement || !!v.rulings?.log.some((x) => x.mast && x.away) || harmOf(v).guns >= 3;

/** She is come at them within a mile or so: he stands, or he goes. */
function meets(world: World, lead: Vessel): void {
  if (stands(world, lead)) turnTo(world, "fighting"); else turnTo(world, "home", "comes-on");
}

/** One vessel's part in what they are about. */
function sails(world: World, v: Vessel, x: SortieShip, lead: Vessel): void {
  const s = world.sortie!, us = ours(world), all = mostSail(world, v), easy = v.cls.presets["topsails"] ? "topsails" : v.cls.presets["reefed lugs"] ? "reefed lugs" : all;
  if (s.mood === "home") { goesHome(world, v, x); return; }
  if (s.mood === "fighting" && x.part !== "scout") { giveToCaptain(world, v, x); return; }
  takeFromCaptain(world, v, x);
  delete x.atBay;
  const range = rangeTo(v.ship, us.ship);
  if (s.mood === "coming") { carry(world, v, x, all); if (range < s.look * (x.part === "scout" ? 0.8 : 0.95) && colours(us) !== "french") lieBy(world, v, x); else steerFor(world, v, x, us.ship); return; }
  if (s.mood === "following" && x.part !== "scout") { carry(world, v, x, all); steerFor(world, v, x, us.ship); firesAsTheyBear(world, v, x); return; }
  // Looking; and the chasse-marée whenever the others are at it: a little to windward of the leader and no nearer than he, out of the way of shot.
  if (x.part === "scout" && s.mood !== "looking") {
    const w = (world.wind.meanDir * Math.PI) / 180, p = { x: lead.ship.x + 0.4 * NAUTICAL_MILE * Math.sin(w), y: lead.ship.y + 0.4 * NAUTICAL_MILE * Math.cos(w) };
    carry(world, v, x, all);
    if (rangeTo(v.ship, p) > 500) steerFor(world, v, x, p); else lieBy(world, v, x);
    return;
  }
  carry(world, v, x, easy);
  if (range > s.look * 1.4) steerFor(world, v, x, us.ship); else lieBy(world, v, x);
  firesAsTheyBear(world, v, x);
}

/** The nearest beach to run her on: the course and how far (m); null with none inside a mile and a half. */
function beachFor(world: World, v: Vessel): { heading: number; m: number } | null {
  const close = v.crew.weatherliness.closeHauledTwa;
  let best: { heading: number; m: number } | null = null;
  for (let h = 0; h < 360; h += 15) {
    if (Math.abs(norm180(h - world.wind.meanDir)) < close) continue;
    for (let m = 100; m <= 2800; m += 100) {
      const p = { x: v.ship.x + m * Math.sin((h * Math.PI) / 180), y: v.ship.y + m * Math.cos((h * Math.PI) / 180) };
      if (depthAt(world, p) < v.cls.hull.draught - 0.5) { if (!best || m < best.m) best = { heading: h, m }; break; }
    }
  }
  return best;
}
/**
 * Going home and beaten, with a beach of his own within a mile and a half, her captain does not give her up: he runs her ashore, and his
 * people go out of her over the bows, as pressed French coasting escorts did all through these wars. It is only out in the bay that he has nothing to do but strike.
 */
function beaches(world: World, v: Vessel, x: SortieShip, range: number): boolean {
  if (x.ashore !== undefined) return true;
  if (x.beaching === undefined) {
    if (range > 5 * CABLE) return false;
    const pressed = x.part === "scout" ? range < 2.5 * CABLE : brokenBy(v, x.temperament);
    if (!pressed || !beachFor(world, v)) return false;
    x.beaching = world.t;
    takeFromCaptain(world, v, x);
  }
  if (v.ship.aground) {
    x.ashore = world.t; x.in = true;
    if (v.guns?.fire || v.guns?.broadside) ceaseFiring(world, v);
    const cv = world.convoy?.vessels.find((y) => y.id === x.id);
    if (cv?.role === "merchant") cv.state = "escaped";
    return true;
  }
  const to = beachFor(world, v);
  if (!to) { delete x.beaching; return false; }
  carry(world, v, x, mostSail(world, v));
  if (x.steering === undefined || Math.abs(norm180(to.heading - x.steering)) > 25) { x.steering = to.heading; issueOrder(world, { kind: "steer", heading: to.heading }, v); }
  firesAsTheyBear(world, v, x);
  return true;
}

/** She makes for the nearest guns the sloop can't bar her from; caught by herself on the way, she turns and fights. */
function goesHome(world: World, v: Vessel, x: SortieShip): void {
  const s = world.sortie!, us = ours(world), range = rangeTo(v.ship, us.ship);
  // Under her battery she keeps by it, and does not follow the sloop out.
  const berth = refugeOf(s, x.refuge), strayed = x.in && !!berth && rangeTo(v.ship, berth) > 1.5 * IN;
  // The sloop lying to is not after her; and she takes her chance of getting clear after so long of it.
  const pressed = us.ship.u > 1.2 * KNOT && (x.atBay === undefined ? range < AT_BAY && world.t - (x.slipped ?? -Infinity) > SLIPS_S : range < AWAY_AGAIN && world.t - x.atBay < BAY_S);
  if (x.atBay !== undefined && !pressed) x.slipped = world.t;
  if (beaches(world, v, x, range)) return;
  if (x.part !== "scout" && pressed && !strayed) {
    x.atBay ??= world.t;
    giveToCaptain(world, v, x);
    return;
  }
  delete x.atBay;
  takeFromCaptain(world, v, x);
  if (x.refuge === undefined || (!x.in && world.t - (x.chosen ?? 0) >= 60)) { x.refuge = chooses(world, v, x); x.chosen = world.t; }
  const to = refugeOf(s, x.refuge)!, d = rangeTo(v.ship, to);
  if (d < IN) x.in = true; else if (d > 3 * IN) delete x.in;
  const cv = world.convoy?.vessels.find((y) => y.id === x.id);
  if (cv?.role === "merchant" && cv.state !== "struck" && cv.state !== "taken") cv.state = x.in ? "escaped" : "sheltering";
  if (x.in) { carry(world, v, x, v.cls.presets["topsails"] ? "topsails" : v.cls.sailLadder[Math.min(2, v.cls.sailLadder.length - 1)]!); lieBy(world, v, x); }
  else { carry(world, v, x, mostSail(world, v)); steerFor(world, v, x, to); }
  firesAsTheyBear(world, v, x);
}

/** Another port than her own is worth making for only if it is reached in this share of the time: she has her berth and her orders at home. ESTIMATE. */
const HOME_FIRST = 0.5;
/** The refuge she makes for: her own port, unless the sloop could cut her off from it or another is much the sooner reached; if she can be cut off from all, the one she would be nearest to. She holds to the one she has while it is open to her. */
function chooses(world: World, v: Vessel, x: SortieShip): string {
  const s = world.sortie!, us = ours(world);
  const each = s.refuges.map((r) => ({ id: r.id, time: sailingTime(world, v, v.ship, r) * (r.id === s.from ? HOME_FIRST : 1), cut: canCut(world, v, us, r, s.eye) }));
  const held = each.find((r) => r.id === x.refuge);
  if (held && !held.cut) return held.id;
  const open = each.filter((r) => !r.cut).sort((a, b) => a.time - b.time)[0];
  // Two hours' sail is no refuge: she takes her chance of the nearest.
  if (open && open.time < 7200) return open.id;
  return each.sort((a, b) => (a.cut?.off ?? 0) - (b.cut?.off ?? 0))[0]!.id;
}

/** Where guns were fired in the last look, once a minute at the most for each place. */
function noteGuns(world: World): void {
  const s = world.sortie!;
  for (const v of world.ships) {
    const p = v.guns?.powder;
    if (!p) continue;
    const fired = p.issued - p.left, before = s.powder[v.id] ?? 0;
    s.powder[v.id] = fired;
    const last = s.heard.at(-1);
    if (fired > before && !(last && world.t - last.t < 60 && rangeTo(last, v.ship) < NAUTICAL_MILE)) s.heard.push({ x: v.ship.x, y: v.ship.y, t: world.t });
  }
}

const DOING: Record<Mood, string> = { coming: "coming out to look", looking: "lying by, looking at us", following: "following us", fighting: "fighting us", home: "going home" };
/** What she is about, for the god view. */
export function sortieDoing(world: World, id: string): string {
  const s = world.sortie!, x = sortieShip(world, id)!, r = refugeOf(s, x.refuge);
  const own = !stillTheirs(world, shipOf(world, id)!) ? "struck" : x.ashore !== undefined ? "ashore, and her people out of her" : x.beaching !== undefined ? "running for the beach" : x.in ? `under the guns at ${r?.name}` : s.mood === "home" ? (x.atBay !== undefined ? "caught, and fighting" : `running for ${r?.name} (${s.why})`) : DOING[s.mood];
  return x.part === "commodore" ? `${own}; daring ${s.daring.toFixed(2)}, ${(s.leash / NAUTICAL_MILE).toFixed(1)} miles from home at the most` : own;
}
