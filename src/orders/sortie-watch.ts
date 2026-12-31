/**
 * What our own officers make of the vessels that came out (docs/design/called-on-deck.md): what each side is about, as it can
 * be seen from the deck; what the captain might do, the master and the first lieutenant seldom agreeing; which of them we
 * could cut off, by the same seaman's reckoning the French use on us; and when it is over. They read nothing of a French
 * captain's mind: that they have turned for home is seen from their heads, and why is guessed at from what went before.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, rangeTo, relativeBearing } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { depthAt } from "../coast/coast.ts";
import { colours } from "./colours.ts";
import { mindTheGround } from "./sortie-pilot.ts";
import { hasStruck } from "./strike.ts";
import { canCut, cutFromAll, inPlay, leaderOf, looksHurt, refugeOf, sailingTime, shipOf, sortieShip, stepSortieMinds, stillTheirs, type Mood } from "./sortie.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

export interface SortieWatch {
  /** The counsel given at the first, and what was last said of what they are about. */
  counsel?: number;
  told?: Mood;
  toldAt?: number;
  /** Following us: how far from home it was last said they were (nm). */
  miles?: number;
  /** The vessels we could cut off, as last said, and when. */
  cuttable?: string[];
  cutAt?: number;
  /** The port they are making for together, as told, going home. */
  with?: string;
  /** Running somewhere else than the rest: told of each. */
  elsewhere?: string[];
  /** Under their guns: told of each. */
  safe?: string[];
  atBay?: string[];
  beaching?: string[];
  ashore?: string[];
  /** Guns fired near the cove: told once. */
  nearCove?: true;
  /** They are all in, or ours: when it was said. */
  done?: number;
  doneTold?: true;
  /** The day's end, and how. */
  over?: { t: number; how: "in" | "left" | "dusk" | "all" | "wrecked" };
  /** Our own ship bilged on a rock: since when. */
  wrecked?: number;
}

/** Guns are heard by people ashore over water so far (m): the week's figure, five miles. */
export const GUNS_HEARD = 5 * NAUTICAL_MILE;
/** What our people say of the same thing waits so long (s). */
const AGAIN_S = 420;
/** They are left once the nearest of them is so far off (m), or so long after all is done (s). ESTIMATES. */
const LEFT = 2 * NAUTICAL_MILE, DONE_S = 1200;
/** Going home, past catching, with no gun fired for so long and nobody after them, they have been let go (s). ESTIMATE. */
const QUIET_S = 900;

type Tell = (who: string, significance: 2 | 3, data: Record<string, unknown>) => void;
const relOf = (world: World, v: Vessel) => relativeBearing(ours(world).ship, v.ship);
const nm = (m: number) => m / NAUTICAL_MILE;

/** One vessel as our officers see her: enough to speak of her. */
export interface Seen { id: string; nm: number; rel: number; cut: { minutes: number; off: number } | null; toWindward: boolean }

/** Whether, wearing for her now, we could have her under our guns before she is under theirs. */
export function cutOff(world: World, id: string): Seen["cut"] {
  const x = sortieShip(world, id)!, v = shipOf(world, id)!, s = world.sortie!;
  if (looksHurt(ours(world))) return null;
  const to = refugeOf(s, x.refuge), c = to && s.mood === "home" ? canCut(world, v, ours(world), to) : cutFromAll(world, v, ours(world));
  // Under four cables short of her berth is no more than a hope.
  return c && c.off > 4 * CABLE ? { minutes: Math.round(c.s / 60), off: nm(c.off) } : null;
}

export function seenOf(world: World, id: string): Seen {
  const v = shipOf(world, id)!, me = ours(world).ship;
  return { id, nm: nm(rangeTo(me, v.ship)), rel: relOf(world, v), cut: cutOff(world, id), toWindward: Math.abs(norm180(bearingTo(me, v.ship) - world.wind.meanDir)) < 80 };
}

export interface CounselFacts {
  wind: number; kn: number;
  /** Whether they would have to beat for the nearest guns from here. */
  beat: boolean;
  /** The course that would draw them furthest from any battery of theirs (deg), as they sail: three miles run on it, and how long the slowest would then be getting back (minutes). */
  draw: { heading: number; minutes: number };
  coveNm: number;
  ships: Seen[];
  hurt: boolean;
}

export function counselFacts(world: World): CounselFacts {
  const s = world.sortie!, me = ours(world), lead = leaderOf(world) ?? shipOf(world, s.ships[0]!.id)!;
  const near = [...s.refuges].sort((a, b) => sailingTime(world, lead, me.ship, a) - sailingTime(world, lead, me.ship, b))[0]!;
  const off = Math.abs(norm180(bearingTo(me.ship, near) - world.wind.meanDir));
  return {
    wind: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed), beat: off < lead.crew.weatherliness.madeGoodTwa, draw: drawingCourse(world, lead),
    coveNm: nm(rangeTo(me.ship, s.cove)), ships: s.ships.filter((x) => inPlay(world, shipOf(world, x.id)!)).map((x) => seenOf(world, x.id)), hurt: !!me.rulings?.log.some((r) => r.mast && r.away),
  };
}

/** Following, they would be so far astern of us (m). ESTIMATE. */
const ASTERN = NAUTICAL_MILE;
/** The course to draw them off on: three miles run on it from here with them following, the one that leaves their brig the longest way back to any guns of theirs, through water that floats us and out of hearing of the cove. */
export function drawingCourse(world: World, lead: Vessel): { heading: number; minutes: number } {
  const s = world.sortie!, me = ours(world), run = 3 * NAUTICAL_MILE, close = me.crew.weatherliness.closeHauledTwa;
  let best = { heading: Math.round(norm360(world.wind.meanDir + 180)), minutes: 0 };
  for (let h = 0; h < 360; h += 22.5) {
    if (Math.abs(norm180(h - world.wind.meanDir)) < close) continue;
    const at = (m: number) => ({ x: me.ship.x + m * Maths.sin((h * Math.PI) / 180), y: me.ship.y + m * Maths.cos((h * Math.PI) / 180) }), p = at(run);
    if (rangeTo(p, s.cove) < GUNS_HEARD + NAUTICAL_MILE || [0.25, 0.5, 0.75, 1].some((k) => depthAt(world, at(k * run)) < me.cls.hull.draught + 4)) continue;
    const they = at(run - ASTERN), minutes = Math.min(...s.refuges.map((r) => sailingTime(world, lead, they, r))) / 60;
    if (minutes > best.minutes) best = { heading: h, minutes };
  }
  return best;
}

export function stepSortie(world: World): GameEvent[] {
  const s = world.sortie!, w = s.watch, out: GameEvent[] = [];
  stepSortieMinds(world);
  if (w.over) return out;
  if (Math.floor(world.t) !== world.t || world.t % 5 !== 0) return out;
  out.push(...mindTheGround(world));
  const tell: Tell = (who, significance, data) => out.push({ t: world.t, type: "SeaMeeting", significance, data: { who, ...data } });
  const theirs = s.ships.filter((x) => inPlay(world, shipOf(world, x.id)!));
  if (w.counsel === undefined) {
    w.counsel = world.t;
    w.told = "coming";
    tell("officer-of-the-watch", 3, { what: "sight", seen: theirs.map((x) => seenOf(world, x.id)) });
    tell("master", 3, { what: "counsel", facts: counselFacts(world) });
    tell("first-lieutenant", 3, { what: "counsel", facts: counselFacts(world), stop: true });
    return out;
  }
  const lead = leaderOf(world);
  if (lead && s.mood !== w.told && world.t - s.since >= 20) {
    w.told = s.mood;
    w.toldAt = world.t;
    delete w.miles;
    delete w.cuttable;
    const seen = theirs.map((x) => seenOf(world, x.id));
    tell("officer-of-the-watch", 2, { what: s.mood, why: s.why, slack: !!ours(world).disguise?.slack, again: s.again, rel: relOf(world, lead), nm: nm(rangeTo(ours(world).ship, lead.ship)), lead: lead.id, home: refugeOf(s, s.mood === "home" ? sortieShip(world, lead.id)!.refuge ?? s.from : s.from)!.name, own: s.from === (sortieShip(world, lead.id)!.refuge ?? s.from), seen, french: colours(ours(world)) === "french", stop: true });
    if (s.mood === "home") w.cuttable = seen.filter((x) => x.cut).map((x) => x.id);
    if (s.mood === "home") { w.cutAt = world.t; w.with = sortieShip(world, lead.id)!.refuge ?? s.from; }
  }
  if (s.mood === "following" && lead) whileFollowing(world, lead, tell);
  if (s.mood === "home") whileGoingHome(world, tell);
  if (!w.nearCove && s.heard.some((h) => rangeTo(h, s.cove) < GUNS_HEARD)) { w.nearCove = true; tell("first-lieutenant", 3, { what: "near-cove", stop: true }); }
  ends(world, theirs.map((x) => x.id), tell, out);
  return out;
}

/** They follow: how far they have come, and the moment one of them can be had. */
function whileFollowing(world: World, lead: Vessel, tell: Tell): void {
  const s = world.sortie!, w = s.watch, home = refugeOf(s, s.from)!, far = nm(rangeTo(lead.ship, home));
  const seen = s.ships.filter((x) => inPlay(world, shipOf(world, x.id)!)).map((x) => seenOf(world, x.id)), cut = seen.filter((x) => x.cut);
  if (cut.some((x) => !(w.cuttable ?? []).includes(x.id)) && world.t - (w.cutAt ?? -Infinity) > AGAIN_S) {
    w.cuttable = [...new Set([...(w.cuttable ?? []), ...cut.map((x) => x.id)])];
    w.cutAt = world.t;
    w.miles = Math.floor(far);
    tell("first-lieutenant", 3, { what: "could-cut", seen: cut, all: cut.length === seen.length, far, home: home.name, battery: true, stop: true });
  } else if (w.miles === undefined) w.miles = Math.floor(far);
  else if (Math.floor(far) > Math.max(2, w.miles)) {
    w.miles = Math.floor(far);
    tell("master", 2, { what: "drawn", far, home: home.name, coveNm: nm(rangeTo(ours(world).ship, s.cove)), seen: seen.sort((a, b) => a.nm - b.nm) });
  }
}

/** They go home: where each is making for, which is safe, and which is caught. */
function whileGoingHome(world: World, tell: Tell): void {
  const s = world.sortie!, w = s.watch;
  for (const x of s.ships) {
    const v = shipOf(world, x.id)!;
    if (!stillTheirs(world, v)) continue;
    if (x.beaching !== undefined && !(w.beaching ??= []).includes(x.id)) { w.beaching.push(x.id); tell("officer-of-the-watch", 3, { what: "beaching", id: x.id, stop: true }); }
    if (x.ashore !== undefined) { if (!(w.ashore ??= []).includes(x.id)) { w.ashore.push(x.id); tell("first-lieutenant", 3, { what: "ashore", id: x.id, stop: true }); } continue; }
    const r = refugeOf(s, x.refuge);
    if (r && r.id !== (w.with ?? s.from) && !x.in && !(w.elsewhere ??= []).includes(x.id) && world.t - s.since > 120 && Math.abs(norm180(bearingTo(v.ship, r) - v.ship.heading)) < 40) {
      w.elsewhere.push(x.id);
      tell("master", 2, { what: "elsewhere", id: x.id, name: r.name, coveNm: nm(rangeTo(r, s.cove)), cut: cutOff(world, x.id), minutes: Math.round(sailingTime(world, v, v.ship, r) / 60), stop: true });
    }
    if (x.atBay !== undefined && !(w.atBay ??= []).includes(x.id)) { w.atBay.push(x.id); tell("first-lieutenant", 2, { what: "at-bay", id: x.id, rel: relOf(world, v), stop: true }); }
    if (x.in && !(w.safe ??= []).includes(x.id)) { w.safe.push(x.id); tell("officer-of-the-watch", 2, { what: "safe", id: x.id, name: r?.name, rel: relOf(world, v) }); }
  }
}

/** Bilged this long (s), she is given up. ESTIMATE. */
const GIVEN_UP_S = 1200;

function ends(world: World, theirs: string[], tell: Tell, out: GameEvent[]): void {
  const s = world.sortie!, w = s.watch, c = world.convoy, me = ours(world);
  if (!c || c.ended) return;
  // Bilged, she will not come off: when they have had time to see it, the day is over with her.
  if (me.ship.aground?.bilged !== undefined) w.wrecked ??= world.t;
  if (w.wrecked !== undefined) { if (world.t - w.wrecked >= GIVEN_UP_S) over(world, "wrecked", out); return; }
  // A prize not yet taken possession of is waited for while we are by her; left alone, she hoists her colours again.
  const waiting = c.vessels.some((x) => x.state === "struck" && rangeTo(shipOf(world, x.id)!.ship, me.ship) < LEFT + NAUTICAL_MILE);
  const near = Math.min(...theirs.map((id) => rangeTo(shipOf(world, id)!.ship, me.ship)), Infinity);
  const allIn = theirs.every((id) => sortieShip(world, id)!.in);
  // The captain after one of them and not left behind, the day is not over; nor while the pilot has turned her from it for a shoal.
  const o = s.ground?.spec ?? (me.order?.status === "active" ? me.order.spec : undefined), after = near <= LEFT && !!o && "target" in o && theirs.includes(String(o.target));
  if (s.mood === "home" && allIn && !waiting) {
    if (w.done === undefined) { w.done = world.t; if (!w.doneTold) tell("first-lieutenant", 3, { what: "all-in", left: theirs.length, stop: true }); w.doneTold = true; return; }
    if (after) return;
    if (near > LEFT || !theirs.length || (world.t - w.done > DONE_S && world.t - (world.lastGun?.t ?? -Infinity) > DONE_S)) over(world, theirs.length ? "in" : "all", out);
    return;
  }
  delete w.done;
  // Left behind us, and going their own way.
  if (waiting || after || s.mood !== "home" || theirs.some((id) => cutOff(world, id))) return;
  const quiet = world.t - Math.max(s.since, world.lastGun?.t ?? -Infinity);
  if ((near > LEFT + NAUTICAL_MILE && me.ship.u > KNOT) || (near > NAUTICAL_MILE && quiet > QUIET_S)) over(world, "left", out);
}

/** The meeting done: the day's end, told by the session (cli/session.ts). */
function over(world: World, how: NonNullable<SortieWatch["over"]>["how"], out: GameEvent[]): void {
  world.sortie!.watch.over = { t: world.t, how };
  world.convoy!.ended = "made-port";
  out.push({ t: world.t, type: "ConvoyEnded", significance: 3, data: { how: "made-port" } });
}

/** What it came to, for the evening's telling (the level's report): each vessel's end, our own hurts, and where the guns were heard. */
export function sortieOutcome(world: World): {
  ashore: string[]; taken: string[]; struck: string[]; beaten: string[]; away: string[]; masts: string[]; men: number; share: number; west: number; near: number; lost: boolean;
} {
  const s = world.sortie!, me = ours(world), cv = (id: string) => world.convoy?.vessels.find((x) => x.id === id)?.state;
  const ids = s.ships.map((x) => x.id), log = me.rulings?.log ?? [];
  const men = (me.rulings?.killed ?? 0) + (me.rulings?.wounded ?? 0);
  return {
    ashore: ids.filter((id) => sortieShip(world, id)!.ashore !== undefined), taken: ids.filter((id) => cv(id) === "taken"), struck: ids.filter((id) => cv(id) === "struck"),
    beaten: ids.filter((id) => { const v = shipOf(world, id)!; return !!v.rulings?.beaten || hasStruck(world, v); }), away: ids.filter((id) => inPlay(world, shipOf(world, id)!)),
    masts: [...new Set(log.flatMap((r) => (r.mast && r.away ? [r.section ?? r.mast] : [])))], men, share: men / me.cls.complement,
    west: s.heard.filter((h) => rangeTo(h, s.cove) >= GUNS_HEARD).length, near: s.heard.filter((h) => rangeTo(h, s.cove) < GUNS_HEARD).length, lost: world.convoy?.ended === "taken" || s.watch.over?.how === "wrecked",
  };
}
