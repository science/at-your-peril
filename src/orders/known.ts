/**
 * What a ship knows of each vessel and mark her people have seen (docs/design/the-captains-view.md,
 * model 3; requirement R5 of first-person-view.md). The plan called it "contacts"; in the code
 * a contact is a hull touching, so this is "what is known".
 *
 * Every ship keeps a book. For each thing: when it was first seen and by whom (her deck or her
 * masthead), when and where it was last seen, the watch's last figure for its course and speed
 * (kept when she is lost, where the watch itself lets it go), whether it is in sight now from
 * either post, and whether it has been reported lost.
 *
 * Our ship's book speaks (`keepKnown`'s events):
 * - **Sighted:** a vessel first seen, once the lookout has had her long enough to be sure ("Sail
 *   ho!"). The research note gives a minute or two for the masthead and twice that for the deck,
 *   and five times as long for a thing at the very edge of sight (sighting.md, section 7).
 * - **LostToSight:** a thing in sight lost in fog: one the clear air would still show. A thing
 *   that drops astern beyond sight is not reported.
 * - **SightedAgain:** a thing reported lost, seen again.
 *
 * What is in sight when the book is first kept is known from the start, and is not hailed, so the
 * levels built before it gain no new reports. Our own boats are known. No chance is drawn.
 */
import * as Maths from "../core/maths.ts";
import { CLEAR, inSight, pickBy, type Superlative } from "./superlatives.ts";
import { isOurBoat } from "./boats.ts";
import { besideHer } from "./boat-at-work.ts";
import { NAME_READ, nameReadable } from "./stern.ts";
import { clarity, objectTarget, POSTS, seeing, vesselTarget, type Post, type Target } from "./clarity.ts";
import { reckoningOf } from "../crew/watch.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { describeRelative, norm180, quarterOf, relativeBearing } from "../core/angles.ts";
import { isOurs, ours, type GameEvent, type Vessel, type World } from "./world.ts";
import { kindWord, judgeFacts, judgeHer, readStages, rigWord, stageWords, canMakeOut, LOOK_AGAIN, type MadeOut } from "./stages.ts";
import { againWords, bandOf, firstWords, sameLook, shortWord, type Judgement } from "./character.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { streamAt } from "../coast/streams.ts";
import { keepStudy, type Study } from "./study.ts";
import { glassAloft } from "./aloft.ts";

export interface Known {
  id: string;
  /** A vessel (a ship, or anything under way of her own) or a mark (a buoy, a moored boat). */
  kind: "vessel" | "mark";
  first: { t: number; by: Post };
  /** Lost and seen again (T226): when she last came back in sight (s). */
  again?: number;
  /**
   * When she was last seen, by whom, and where she lay then: in the world's frame (m) by the
   * master's reckoning of where the ship was (a charted mark, where it is charted), and as the
   * bearing (deg true) and range (m) she lay at from the ship.
   */
  last: { t: number; by: Post; x: number; y: number; bearing: number; range: number };
  /**
   * A ship's motion when she was last seen: her heading (deg), her way over the ground (m/s east and
   * north) and her heel (deg). What a commander remembers of her once she is lost (fog-for-every-ship.md).
   */
  seen?: { heading: number; east: number; north: number; heel: number };
  /** The watch's last figure for her course (deg true) and speed (kn), and when it had it. */
  figure?: { course: number; speedKn: number; t: number };
  /** In sight now, from the deck and from the masthead. */
  deck: boolean;
  masthead: boolean;
  /** When she was reported lost; cleared when she is seen again. */
  lostAt?: number;
  /** Known by name from the start (in sight when the book was first kept, or our own boat); otherwise "a strange sail". */
  named: boolean;
  /** A prize named by her papers: what our people called her before (T27), for the report that she is ours. */
  was?: string;
  /** What has been made out of a strange sail: her rig, colours and force (stages.ts). Absent for one known by name. */
  made?: MadeOut;
  /** What the captain made out of her through the glass, while it holds (study.ts; the user's UAT, 2026-12-17). */
  studied?: Study;
  /** What our officers last judged her to be (T133, character.ts): a supposition until her ports are counted. */
  judged?: Judgement;
  /** Since when they have been looking at her again, come into a nearer band. */
  lookingAgain?: number;
  /** The briefed escort they suppose her to be (T144): her id in `World.briefing`; a supposition until confirmed. */
  supposed?: string;
  /**
   * Her letter (T150): given when she first enters our own book a stranger, in the order sighted, never twice in a
   * game, kept when she is named. Shown while she is neither named nor supposed (`tagShown`).
   */
  tag?: string;
  /**
   * The bearing she is named by, relative to our head (deg; T157): held in the book, moved only when she lies `REL_HOLD`
   * from it, so that her words ("on the larboard bow") do not change with every yaw of a degree. Our own book only.
   */
  rel?: number;
  /** The period word our officers call her by among strangers alike (T150, `holdPeriods`): "the headmost chasse-marée". */
  period?: Superlative;
  /** The period word wanted for her, and since when: taken up after `PERIOD_SETTLE` (T157). */
  periodNext?: { word: Superlative | undefined; since: number };
}

export interface KnownBook {
  /** When it was last brought up to date (s). */
  t: number;
  list: Record<string, Known>;
  /** Things in sight not yet reported: since when each post has had them. */
  noticing: Record<string, Partial<Record<Post, number>>>;
  /** How many letters our book has given strange sails (T150): the next is `tagLetter(tags)`. */
  tags?: number;
  /** The strange sails that an officer has reported so far; and once the second of them is, that their letters have been told of (`tellLetter`). */
  reported?: string[];
  lettersTold?: true;
}

/**
 * The letters given strange sails in turn (T150, docs/design/strange-sails-lettered.md): E, N, S and W are compass
 * points, I a word, O a nought and X the clock's "x5", so they are skipped; after Z the letters doubled, AA, BB...
 */
const TAG_LETTERS = "ABCDFGHJKLMPQRTUVYZ";
export function tagLetter(n: number): string {
  const l = TAG_LETTERS[n % TAG_LETTERS.length]!;
  return l.repeat(Math.floor(n / TAG_LETTERS.length) + 1);
}

/** Her letter as the pages show it (T150): while she is neither known by name nor supposed a briefed escort. */
export function tagShown(k: Known): string | null {
  return k.tag && !k.named && !k.supposed ? k.tag : null;
}

/** A stranger's words move only when she lies this far (deg) from the bearing she is named by (T157, ESTIMATE). */
export const REL_HOLD = 10;

/** The bearing a stranger is named by, relative to our head: held until she lies `REL_HOLD` from it (T157). */
function holdRel(me: Vessel, k: Known): void {
  const rel = relativeBearing(me.ship.heading, k.last.bearing);
  if (k.rel === undefined || Math.abs(norm180(rel - k.rel)) >= REL_HOLD) k.rel = rel;
}

/** A stranger entering our own book is given the next letter (T150). */
function giveTag(book: KnownBook, k: Known): void {
  if (k.kind !== "vessel" || k.named || k.tag) return;
  k.tag = tagLetter(book.tags ?? 0);
  book.tags = (book.tags ?? 0) + 1;
}

/**
 * The first time an officer on deck reports a second strange sail, he says that they are marked by letters, and the words for one stand after his report: a player
 * who saw A and B beside two sails was never told that "make for B" is an order (lessons-stranger.md). He does not say the letter himself (T150).
 */
function tellLetter(book: KnownBook, events: GameEvent[]): void {
  if (book.lettersTold) return;
  for (const e of events) {
    const id = e.data?.id as string | undefined, k = id ? book.list[id] : undefined;
    if ((e.type !== "Sighted" && e.type !== "MadeOut") || !k || !tagShown(k)) continue;
    if (!book.reported?.includes(k.id)) (book.reported ??= []).push(k.id);
    if (book.reported!.length < 2 || e.data!.by === "masthead") continue;
    book.lettersTold = true;
    e.data!.letter = tagShown(k);
    return;
  }
}

export { NAME_READ } from "./stern.ts";

/** How often the book is brought up to date (s): with the watch's sightings. */
export const KNOWN_EVERY = 5;
/** How long a lookout has a new sail before he hails (s): the masthead, and the deck (sighting.md, section 7). */
export const NOTICE: Readonly<Record<Post, number>> = { masthead: 60, deck: 120 };
/** A thing this faint is at the edge of sight, and is noticed five times as slowly. */
const FAINT = 0.02, FAINT_SLOWER = 5;

/** The ship's book, begun if she has none. */
export function bookOf(v: Vessel): KnownBook {
  return (v.known ??= { t: -Infinity, list: {}, noticing: {} });
}

/** What `v` knows of the thing with this id, or null if she has never seen it. */
export function knownOf(v: Vessel, id: string): Known | null {
  return v.known?.list[id] ?? null;
}

/** Whether the book is due to be brought up to date at this time. */
export function knownDue(world: World, dt: number): boolean {
  return Math.floor(world.t / KNOWN_EVERY) !== Math.floor((world.t - dt) / KNOWN_EVERY);
}

/** With the patrol lugger about, her lights and our boat come and go in the dark: the watch on them tells it (patrol-watch.ts). */
export const toldByNight = (world: World, id: string): boolean => (!!world.patrol && (id === world.patrol.id || isOurBoat(world, id))) || !!world.nightFleet;

/** Bring `v`'s book up to date; the reports, for our ship. */
export function keepKnown(world: World, v: Vessel): GameEvent[] {
  const book = bookOf(v), events: GameEvent[] = [], first = book.t === -Infinity, ours = isOurs(world, v);
  // Every boat of ours afloat, the jolly boat as well as the cutter (ticket T24): known by name from the start.
  const ourBoat = (id: string) => ours && isOurBoat(world, id);
  for (const [target, kind] of targets(world, v)) {
    const seen = { deck: clarity(world, v, "deck", target) , masthead: clarity(world, v, "masthead", target) };
    const by: Post | null = seen.deck > 0 ? "deck" : seen.masthead > 0 ? "masthead" : null;
    let k = book.list[target.id];
    if (!k) {
      if (!by) { delete book.noticing[target.id]; continue; }
      // Our own boats (T24) and our prizes (T27) are known by name, and not hailed as a sail.
      const own = ourBoat(target.id) || (ours && !!world.convoy?.vessels.some((c) => c.id === target.id && c.state === "taken"));
      if (first || own || kind === "mark") {
        // A vessel the level's briefing names is a stranger all the same when first seen (T144), and so is the patrol lugger.
        const stranger = ours && !own && (!!world.briefing?.strangers.includes(target.id) || target.id === world.patrol?.id);
        k = book.list[target.id] = record(world, v, target, kind, by, own || (first && !stranger));
        if (ours) giveTag(book, k);
      } else {
        const noticed = notice(world, book, target.id, seen);
        if (!noticed) continue;
        // The French ships by night go by the names the midshipman has given their lanterns (the-false-lights.md).
        k = book.list[target.id] = record(world, v, target, kind, noticed, ours && !!world.nightFleet);
        if (ours) giveTag(book, k);
        if (ours && k.id !== world.patrol?.id && !world.nightFleet) events.push(sightedEvent(world, v, target, noticed));
      }
    }
    // The bearing she is named by, held (T157).
    if (ours && k.kind === "vessel" && !k.named) holdRel(v, k);
    const was = k.deck || k.masthead;
    k.deck = seen.deck > 0;
    k.masthead = seen.masthead > 0;
    // A study through the glass (study.ts) is dropped when she changes, or it is old.
    // Dropped, the book says so, for the journal (T126: the user's Furet, never studied, as she manoeuvred).
    if (k.studied) {
      const why = keepStudy(world, world.ships.find((x) => x.id === k!.id), k);
      if (why && ours) events.push({ t: world.t, type: "StudyDropped", significance: 0, data: { vessel: k.id, why } });
    }
    if (by) {
      k.last = lastSeen(world, v, target, by);
      takeFigure(v, k, world.t);
      const moving = world.ships.find((x) => x.id === k!.id);
      if (moving) k.seen = motionOf(world, moving);
      const ship = !k.named ? world.ships.find((x) => x.id === k!.id) : undefined;
      // Her name read on her stern (T27, T156): by the glass when she shows it us, or close aboard from any side.
      const how = ship && seen.deck > 0 && !toldByNight(world, k.id) ? nameReadable(world, v, ship) : null;
      if (how) {
        const was = nameOf(world, k);
        k.named = true;
        delete k.supposed;
        if (ours) events.push({ t: world.t, type: "NameRead", significance: 1, data: { id: k.id, was, name: nameOf(world, k), how } });
      }
      if (ship && !k.named) {
        const name = nameOf(world, k), rigBefore = k.made?.rig !== undefined;
        for (const r of readStages(world, v, ship, (k.made ??= {}))) {
          if (!ours) continue;
          // What the frigate is, the officers of that morning say themselves, and say once (picket-friend.ts).
          if (k.id === world.picket?.frigate && (r.detail === "rig" || r.detail === "character")) continue;
          // Her character (T133): judged now, a supposition with his reason.
          if (r.detail === "character") {
            const j = (k.judged = judgeHer(world, v, ship));
            const briefed = suppose(world, v, k, ship);
            events.push({ t: world.t, type: "MadeOut", significance: 1, data: { id: k.id, detail: "character", by: r.by, name, words: firstWords(j, k.made!.colours?.nation ?? null, briefed), ...aloftBy(world, v, r.by) } });
            continue;
          }
          // Named as she was before this stage: "The brig is a brig-sloop of 18 guns", not "The brig-sloop is" (T27).
          const before = r.detail === "rig" || (r.detail === "force" && rigBefore) ? name : r.detail === "force" && k.made!.rig !== undefined ? rigName(world, ship) : r.detail === "force" ? name : nameOf(world, k);
          const data: Record<string, unknown> = { id: k.id, detail: r.detail, by: r.by, name: before, words: r.detail === "rig" ? rigStageWords(world, ship) : stageWords(ship.cls, r.detail, r.nation), ...aloftBy(world, v, r.by) };
          if (r.detail === "colours") { data.nation = r.nation ?? null; if (r.was !== undefined) data.was = r.was; }
          // Her ports counted show she is not what he supposed (T133): "She's no gun-brig after all, sir".
          if (r.detail === "force" && k.judged) {
            const f = judgeFacts(world, v, ship);
            if (k.judged.character !== f.character || k.judged.cls !== f.cls) data.after = shortWord(k.judged);
          }
          // Her force confirms a briefed escort's name, supposed or not (T144): "...: the Vigilante."
          if (r.detail === "force") {
            const escort = world.briefing?.escorts.find((e) => e.id === k!.id && e.kind === kindWord(ship.cls));
            delete k.supposed;
            if (escort) { k.named = true; data.confirmed = escort.name; onlyOne(book, k, escort.id); }
          }
          events.push({ t: world.t, type: "MadeOut", significance: 1, data });
          if (k.named) break;
        }
        // Her colours under fire confirm the name supposed (T144): she fired on us showing them.
        if (ours && !k.named && k.supposed === k.id && k.made?.colours?.nation && world.firedOnUs?.includes(k.id)) {
          delete k.supposed;
          k.named = true;
          onlyOne(book, k, k.id);
        }
        if (ours && !k.named && k.judged && k.made?.force === undefined) {
          const again = lookAgain(world, v, ship, k);
          if (again) events.push(again);
        }
      } else if (k.named && !ours && moving && isOurs(world, moving)) {
        // Another ship goes on reading our colours when she knows us by name: what we fly is what a French master
        // weighs (T114, convoy.ts), and a name does not tell it. Nothing is reported from her book.
        readStages(world, v, moving, (k.made ??= {}));
      }
      if (k.lostAt !== undefined) {
        delete k.lostAt;
        k.again = world.t;
        if (ours && !toldByNight(world, k.id)) events.push({ t: world.t, type: "SightedAgain", significance: 1, data: { id: k.id, kind: k.kind, by, rel: relative(v, target), name: nameOf(world, k) } });
      }
    } else if (was && k.lostAt === undefined) {
      const hid = hiddenBy(world, v, target);
      if (hid) {
        k.lostAt = world.t;
        if (ours && !toldByNight(world, k.id)) events.push({ t: world.t, type: "LostToSight", significance: 1, data: { id: k.id, kind: k.kind, ...(hid === "dark" ? { dark: true } : { fog: true }), name: nameOf(world, k) } });
      }
    }
  }
  // A prize taken: her papers name her (T27). The report that she is ours says so (text.ts, PrizeTaken).
  for (const c of world.convoy?.vessels ?? []) {
    const k = book.list[c.id];
    if (c.state !== "taken" || !k || k.named || !ours) continue;
    k.was = nameOf(world, k);
    k.named = true;
  }
  // What has gone out of the world is seen by nobody. A boat of ours that has gone, hoisted in or lost, is out of the book: her officers tell of her, and she was marked on the ribbon as the masthead's for hours after (the user, 2026-12-31).
  for (const k of Object.values(book.list)) {
    if (k.kind !== "vessel" || world.ships.some((s) => s.id === k.id) || world.objects.some((o) => o.id === k.id)) continue;
    k.deck = k.masthead = false;
    if (ours && v.cls.boats?.some((b) => b.id === k.id)) delete book.list[k.id];
  }
  if (ours) holdPeriods(world, v);
  book.t = world.t;
  if (ours) tellLetter(book, events);
  return events;
}

/** The pairs of period words, the first that tells two alike apart is used (T150). */
/** How long a new period word must stand before the officers use it (s, ESTIMATE). */
export const PERIOD_SETTLE = 30;
const PERIOD_PAIRS: readonly (readonly [Superlative, Superlative])[] = [["headmost", "sternmost"], ["weathermost", "leewardmost"]];

/**
 * The officers' period words for strangers alike in sight (T150): of each group called alike, the headmost and the
 * sternmost along their course, else the weathermost and leewardmost; held while the same sail is still first by half
 * the margin (`CLEAR`), so that the words do not flip as two lie nearly abreast (T157). The rest keep their bearings.
 */
export function holdPeriods(world: World, me: Vessel): void {
  const groups = new Map<string, Known[]>(), want = new Map<Known, Superlative | undefined>();
  for (const k of inSight(world, me)) {
    if (k.named || k.supposed) { delete k.period; delete k.periodNext; continue; }
    const base = baseName(world, k);
    groups.set(base, [...(groups.get(base) ?? []), k]);
  }
  for (const group of groups.values()) {
    // One alone, for the moment, keeps her word for when the other is seen again: nameOf uses it only among alike.
    if (group.length < 2) continue;
    // Held unless the judgment now names another: too close to tell, or no figure for her, keeps the words (T157).
    const held = PERIOD_PAIRS.find((pair) => {
      const of = group.filter((k) => k.period && pair.includes(k.period));
      return of.length && of.every((k) => { const p = pickBy(world, me, k.period!, group, CLEAR / 2); return !p || p.id === k.id; });
    });
    if (held) { for (const k of group) want.set(k, k.period && held.includes(k.period) ? k.period : undefined); continue; }
    for (const k of group) want.set(k, undefined);
    for (const [first, last] of PERIOD_PAIRS) {
      const a = pickBy(world, me, first, group), b = pickBy(world, me, last, group);
      if (!a || !b || a === b) continue;
      want.set(a, first); want.set(b, last);
      break;
    }
  }
  // A change of word stands `PERIOD_SETTLE` before the officers take it up, so that a sail joining the group or lost
  // for a moment does not change their words twice within half a minute (T157).
  for (const [k, word] of want) {
    if (word === k.period) { delete k.periodNext; continue; }
    if (!k.periodNext || k.periodNext.word !== word) { k.periodNext = { word, since: world.t }; continue; }
    if (world.t - k.periodNext.since < PERIOD_SETTLE) continue;
    if (word) k.period = word; else delete k.period;
    delete k.periodNext;
  }
}

/**
 * Whether `v`'s people know the vessel with this id by name: she keeps no book yet (the level has
 * just begun), the book names her, or she is our own boat.
 */
export function knownByName(world: World, v: Vessel, id: string): boolean {
  // Before her book is kept, she knows every vessel by name but a briefed stranger (T144).
  if (!v.known) return !(isOurs(world, v) && world.briefing?.strangers.includes(id));
  if (knownOf(v, id)?.named) return true;
  return isOurs(world, v) && isOurBoat(world, id);
}

/**
 * How our people name a vessel now (T27): as the book has her, her name before the book is first kept, or
 * null when they have never sighted her (nothing of her is told).
 */
export function spokenName(world: World, id: string): string | null {
  const us = world.ships[0]!, s = world.ships.find((x) => x.id === id);
  const own = s ? (s.cls.boat ? `the ${s.ship.name}` : s.ship.name) : null;
  const stranger = !!world.briefing?.strangers.includes(id);
  if (!us.known && !stranger) return own;
  // A prize of ours is known by her papers from the moment she is taken.
  if (world.convoy?.vessels.some((c) => c.id === id && c.state === "taken")) return own;
  const k = us.known?.list[id];
  if (k) return nameOf(world, k);
  // Not in the book yet, the lookout not yet sure of her: as the deck sees her now, if it does.
  if (!s) return null;
  const t = vesselTarget(s), deck = clarity(world, us, "deck", t);
  if (deck <= 0) return null;
  return Maths.hypot(t.x - us.ship.x, t.y - us.ship.y) <= NAME_READ ? own : "the strange sail";
}

/** What our people called a prize before her papers named her, if they called her otherwise (T27). */
export function calledBefore(world: World, id: string): string | null {
  const k = world.ships[0]!.known?.list[id];
  if (!k) return null;
  return k.was ?? (k.named ? null : nameOf(world, k));
}

/** How our people speak of a thing they know: by its name if they know it, or as a strange sail. */
export function nameOf(world: World, k: Known): string {
  const base = baseName(world, k);
  if (k.named || k.supposed || k.kind === "mark") return base;
  // Strangers alike told apart by where they lie (T144): "the chasse-marée on the starboard bow".
  const me = ours(world), alike = alikeOf(world, me, k, base);
  if (!alike.length) return base;
  // The period's word for her among them, held in the book (T150).
  if (k.period) return `the ${k.period} ${base.replace(/^the /, "")}`;
  // By the bearing each is named by, held in the book (T157), else as she lies now.
  const relOf = (x: Known) => x.rel ?? relativeBearing(me.ship.heading, x.last.bearing);
  const where = (x: Known) => quarterOf(relOf(x));
  const mine = where(k), sameWay = alike.filter((x) => where(x) === mine);
  if (!sameWay.length) return `${base} ${mine}`;
  // Two on one bearing: the nearer and the farther. More: to the point.
  if (sameWay.length === 1) return `the ${sameWay[0]!.last.range > k.last.range ? "nearer" : "farther"} ${base.replace(/^the /, "")} ${mine}`;
  return `${base} ${describeRelative(relOf(k)).replace(/^right /, "")}`;
}

/** The other strangers in our book who would be called as `k` is, in sight or lately seen (T144). */
export function alikeOf(world: World, me: Vessel, k: Known, base = baseName(world, k)): Known[] {
  if (!me.known || me.known.list[k.id] !== k) return [];
  return Object.values(me.known.list).filter((x) => x !== k && x.kind === "vessel" && !x.named && !x.supposed
    && x.lostAt === undefined && (x.deck || x.masthead) && baseName(world, x) === base);
}

/** Her name without where she lies: "the chasse-marée", "the Vigilante". */
export const baseNameOf = (world: World, k: Known): string => baseName(world, k);
function baseName(world: World, k: Known): string {
  if (k.kind === "mark") return world.objects.find((o) => o.id === k.id)?.name ?? k.id;
  // A briefed escort's name supposed of her (T144): "the Vigilante", until it is confirmed or dropped.
  const briefed = !k.named ? briefedName(world, k) : null;
  if (briefed) return briefed;
  if (!k.named) {
    const s = k.made?.rig !== undefined ? world.ships.find((x) => x.id === k.id) : undefined;
    // Her kind once her force is made out ("the chasse-marée"), her rig before (T27: one name at each stage).
    return s ? (k.made?.force !== undefined ? `the ${kindWord(s.cls)}` : rigName(world, s)) : "the strange sail";
  }
  const s = world.ships.find((x) => x.id === k.id);
  if (s) return s.cls.boat ? `the ${s.ship.name}` : s.ship.name;
  return world.objects.find((o) => o.id === k.id)?.name ?? k.id;
}

/** Every thing `v` might see: the sea objects (a vessel if it moves of itself) and every other ship but her boat on its rope. */
function targets(world: World, v: Vessel): [Target, Known["kind"]][] {
  const out: [Target, Known["kind"]][] = [];
  for (const o of world.objects) {
    if (o.motion?.state === "lashed") continue;
    out.push([objectTarget(o), o.motion ? "vessel" : "mark"]);
  }
  for (const s of world.ships) if (s !== v && !besideHer(v, s)) out.push([vesselTarget(s), "vessel"]);
  return out;
}

function record(world: World, v: Vessel, target: Target, kind: Known["kind"], by: Post, named: boolean): Known {
  return { id: target.id, kind, first: { t: world.t, by }, last: lastSeen(world, v, target, by), deck: false, masthead: false, named };
}

/**
 * Where a thing was seen: its bearing and range from her, and where that puts it on the chart. A
 * charted mark lies where it is charted. Anything else lies where she was by the master's reckoning,
 * at the bearing and range it was seen at (the-chart-table.md, decision 4): so a thing remembered is
 * placed by the same reckoning that places her, and the two cannot disagree.
 */
function lastSeen(world: World, v: Vessel, target: Target, by: Post): Known["last"] {
  const dx = target.x - v.ship.x, dy = target.y - v.ship.y;
  const charted = world.objects.some((o) => o.id === target.id && !o.motion);
  const from = isOurs(world, v) ? reckonedOf(world) : { x: v.ship.x, y: v.ship.y };
  const at = charted ? { x: target.x, y: target.y } : { x: from.x + dx, y: from.y + dy };
  return { t: world.t, by, x: at.x, y: at.y, bearing: (Maths.atan2(dx, dy) * 180 / Math.PI + 360) % 360, range: Maths.hypot(dx, dy) };
}

/** Whether a lookout has had this new thing long enough to hail it, and which: the post that has. */
function notice(world: World, book: KnownBook, id: string, seen: Record<Post, number>): Post | null {
  const since = (book.noticing[id] ??= {});
  for (const p of POSTS) {
    if (seen[p] <= 0) { delete since[p]; continue; }
    since[p] ??= world.t;
    const wait = NOTICE[p] * (seen[p] < FAINT ? FAINT_SLOWER : 1);
    if (world.t - since[p]! >= wait) { delete book.noticing[id]; return p; }
  }
  return null;
}

/** A ship's motion as seen now: her heading, her way over the ground and her heel. */
function motionOf(world: World, s: Vessel): NonNullable<Known["seen"]> {
  const g = groundVelocity(s.ship, streamAt(world, s.ship));
  return { heading: s.ship.heading, east: g.east, north: g.north, heel: s.ship.heel };
}

/** The watch's figure for her, if it has one now. */
function takeFigure(v: Vessel, k: Known, t: number): void {
  const est = v.crew.watch.on[k.id] ? reckoningOf(v.crew.watch, k.id).est : null;
  if (est?.ready && est.course !== undefined && est.speed !== undefined) k.figure = { course: est.course, speedKn: toKnots(est.speed), t };
}

/** Whether she would be seen but for the fog. */
/**
 * What hides a thing the ship has lost sight of, when the clear air of day would still show it: the fog, or the
 * dark (night-and-boats.md, model 3). Null when it is simply too far off to be seen at all.
 */
function hiddenBy(world: World, v: Vessel, target: Target): "fog" | "dark" | null {
  const fog = world.visibility?.fog;
  const clear = fog ? ({ ...world, visibility: { clear: world.visibility!.clear } } as World) : world;
  const sees = (w: World, dark: boolean) => POSTS.some((p) => seeing(w, v, p, target, dark).clarity > 0);
  if (!sees(clear, false)) return null;
  if (fog && !sees(world, false)) return "fog";
  return sees(clear, true) ? null : "dark";
}

/** Where she bears from the ship's head (deg, + to starboard). */
function relative(v: Vessel, target: Target): number {
  const b = (Maths.atan2(target.x - v.ship.x, target.y - v.ship.y) * 180) / Math.PI;
  return norm180(b - v.ship.heading);
}

function sightedEvent(world: World, v: Vessel, target: Target, by: Post): GameEvent {
  const s = seeing(world, v, by, target);
  // Seen only by her light, she is a light and nothing more (night-and-boats.md, model 3).
  const light = s.light > 0 && s.air <= 0 ? { light: true } : {};
  return { t: world.t, type: "Sighted", significance: 2, data: { id: target.id, by, rel: relative(v, target), range: Maths.hypot(target.x - v.ship.x, target.y - v.ship.y), ...light } };
}

/**
 * Whether her rig's word is another vessel's kind in this sea: a lug-rigged merchant is not "the lugger" while an armed
 * lugger is about (T81, the agent's UAT: "the lugger is running" of the Jeune Adèle was read as the Furet escaping).
 */
function rigConfused(world: World, ship: Vessel): boolean {
  const rig = rigWord(ship.cls);
  return kindWord(ship.cls) !== rig && world.ships.some((x) => x !== ship && kindWord(x.cls) === rig);
}
const RIGGED: Readonly<Record<string, string>> = { lugger: "lug-rigged", brig: "brig-rigged", ship: "ship-rigged", cutter: "cutter-rigged" };
const rigged = (rig: string) => RIGGED[rig] ?? `${rig}-rigged`;

/** A vessel known by her rig alone: "the brig", or "the lug-rigged sail" where "the lugger" would be another's kind. */
export function rigName(world: World, ship: Vessel): string {
  return rigConfused(world, ship) ? `the ${rigged(rigWord(ship.cls))} sail` : `the ${rigWord(ship.cls)}`;
}

/** Her rig as the lookout tells it: "a brig", or "lug-rigged" where "a lugger" would be another's kind. */
export function rigStageWords(world: World, ship: Vessel): string {
  return rigConfused(world, ship) ? rigged(rigWord(ship.cls)) : stageWords(ship.cls, "rig");
}

/** The words a strange sail answers to as she is made out: "brig", then "brig-sloop" (the-captains-view.md, model 4). */
export function madeWords(world: World, k: Known): string[] {
  const s = world.ships.find((x) => x.id === k.id);
  if (!s || k.named) return [];
  const words: string[] = [];
  if (k.made?.rig !== undefined) words.push(rigWord(s.cls));
  if (k.made?.force !== undefined && kindWord(s.cls) !== rigWord(s.cls)) words.push(kindWord(s.cls));
  return words;
}

/**
 * Her character looked at again (T133): come into a nearer band with it still to be read, after a fresh look of a
 * minute he judges her again; he speaks when his opinion has changed, or to give her build for the first time.
 */
function lookAgain(world: World, v: Vessel, ship: Vessel, k: Known): GameEvent | null {
  const was = k.judged!;
  const band = bandOf(Maths.hypot(ship.ship.x - v.ship.x, ship.ship.y - v.ship.y) / NAUTICAL_MILE);
  const by = (["deck", "masthead"] as const).find((p) => canMakeOut(world, v, p, ship, "character"));
  if (band <= was.band || !by) { delete k.lookingAgain; return null; }
  k.lookingAgain ??= world.t;
  if (world.t - k.lookingAgain < LOOK_AGAIN) return null;
  delete k.lookingAgain;
  const name = k.supposed ? rigName(world, ship) : nameOf(world, k), wasBriefed = briefedName(world, k);
  const j = (k.judged = judgeHer(world, v, ship));
  if (was.build && !j.build) j.build = was.build;
  const briefed = suppose(world, v, k, ship);
  const words = briefed !== wasBriefed && sameLook(j, was) ? (briefed ? `is ${briefed}, I should think, sir.` : null)
    : againWords(j, was, k.made?.colours?.nation ?? null, briefed);
  return words ? { t: world.t, type: "MadeOut", significance: 1, data: { id: k.id, detail: "character", again: true, by, name, words, ...aloftBy(world, v, by) } } : null;
}

/** A stage read from the masthead by an officer aloft with a glass (aloft.ts): his name, for the report. */
function aloftBy(world: World, v: Vessel, by: Post): { aloft?: string } {
  return by === "masthead" && v.aloft && world.t >= v.aloft.up ? { aloft: v.aloft.officer } : {};
}

/** The briefed escort's name supposed of her, "the Vigilante", or null (T144). */
function briefedName(world: World, k: Known): string | null {
  const e = k.supposed ? world.briefing?.names.find((x) => x.id === k.supposed) : undefined;
  return e ? `the ${e.name}` : null;
}

/**
 * A briefed name an order gives before any sail is put to it (T144, the coordinator's ruling 2026-12-20): the one sail
 * in sight of her rig that is not yet named or supposed another, or null when there is none or more than one. The
 * officer takes her as likeliest and says so.
 */
export function likeliestFor(world: World, me: Vessel, id: string): Known | null {
  const b = world.briefing?.names.find((x) => x.id === id);
  if (!b || !me.known || Object.values(me.known.list).some((k) => k.supposed === id || (k.id === id && k.named))) return null;
  const escort = world.briefing?.escorts.find((e) => e.id === id);
  // What has been made out of her rules her out (T184): her force, or a merchantman's look for an escort.
  const cannotBe = (k: Known) => {
    const kind = kindWord(world.ships.find((s) => s.id === k.id)!.cls);
    if (k.made?.force !== undefined) return escort ? kind !== escort.kind : !!world.briefing?.escorts.some((e) => e.kind === kind);
    return !!escort && k.judged?.character === "merchantman";
  };
  const fits = Object.values(me.known.list).filter((k) => k.kind === "vessel" && !k.named && !k.supposed && k.lostAt === undefined
    && (k.deck || k.masthead) && k.made?.rig !== undefined && rigWord(world.ships.find((s) => s.id === k.id)!.cls) === b.rig && !cannotBe(k));
  return fits.length === 1 ? fits[0]! : null;
}

/** One sail at a time goes by a name: any other supposed her is so no longer. */
function onlyOne(book: KnownBook, k: Known, id: string): void {
  for (const other of Object.values(book.list)) if (other !== k && other.supposed === id) delete other.supposed;
}

/**
 * Put a briefed escort's name to her, or take it off (T144): judged a man-of-war of an escort's rig, she is supposed
 * that escort, and any other sail supposed so is no longer; judged otherwise, her supposition is dropped. Returns the
 * name supposed, or null.
 */
function suppose(world: World, v: Vessel, k: Known, ship: Vessel): string | null {
  const escort = k.judged?.character !== "merchantman" ? world.briefing?.escorts.find((e) => e.rig === rigWord(ship.cls)) : undefined;
  // A name the captain's order put to her (likeliestFor) stands unless she is judged an escort.
  if (!escort && k.supposed && !world.briefing?.escorts.some((e) => e.id === k.supposed)) return briefedName(world, k);
  if (!escort) { delete k.supposed; return null; }
  // She is known already, and is another sail (T184: two of them called the Furet at once).
  if (bookOf(v).list[escort.id]?.named && escort.id !== k.id) { delete k.supposed; return null; }
  onlyOne(bookOf(v), k, escort.id);
  k.supposed = escort.id;
  return `the ${escort.name}`;
}
