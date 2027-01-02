/**
 * Sighting in stages (docs/design/the-captains-view.md, model 4; the first command's W): a strange
 * sail is known by stages as she closes. First a sail, then her rig ("a brig"), her colours, and
 * her force (her guns, and what she is). Each stage has a range by eye and with a glass, cut short
 * by the air, from docs/references/sighting.md, section 6:
 *
 * - **Her rig:** half her truck's height above the horizon; the gap between her masts filling 4
 *   minutes of arc; 10% of her contrast left through the air; not within 20° of end-on.
 * - **Her colours:** only when she shows some; her ensign's hoist filling 8 minutes of arc, as
 *   signal flags are read; 20% of her contrast; the flag not streaming edge-on to us, unless so near that
 *   the folds it streams in fill the same arc (`FOLDS`: a brig's ensign within some four cables, T177).
 * - **Her force:** the gaps between her ports (1.5 m) filling 3 minutes of arc; her port sills
 *   above the horizon; 20% of her contrast; within 60° of her beam.
 *
 * The officer of the watch on deck has a glass (gain 8; it multiplies the arcs, never the air or
 * the horizon). The masthead sees by eye. Each stage must hold while it is read (sighting.md: rig
 * about a minute, ports about two, colours as signals are read), so a glimpse is not a report.
 *
 * Nothing here reads an imported value at load: this module sits in the cycle world → known →
 * stages → signals → world.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { airClarity, USUAL_VISIBILITY } from "../weather/visibility.ts";
import { heightsOf } from "../ship/heights.ts";
import { shapeOf } from "../ship/shape.ts";
import type { ShipClass } from "../ship/types.ts";
import { seeing, vesselTarget, type Post } from "./clarity.ts";
import { colours, NATION_NAMES, type Nation } from "./colours.ts";
import { bandOf, buildOf, characterOf, classWordOf, judge, type Judgement, type JudgeFacts } from "./character.ts";
import { knownOf } from "./known.ts";
import { EDGE_ON, flagAngle, GLASS } from "./signals.ts";
import { glassAloft } from "./aloft.ts";
import { seedFor, type Vessel, type World } from "./world.ts";

/** The stages after the first: what can be made out of her. */
export type Detail = "rig" | "character" | "colours" | "force";
export const DETAILS: readonly Detail[] = ["rig", "character", "colours", "force"];

/** How long each must hold to be read (s). */
export const READING: Readonly<Record<Detail, number>> = { rig: 60, character: 300, colours: 20, force: 120 };
/** A fresh look at her character as she comes into a nearer band (s; the-glass-far-off.md). */
export const LOOK_AGAIN = 60;
/** Her character is read within this (m), with this much of her truck's height hidden at most (T133, ESTIMATE). */
export const CHARACTER_WITHIN = 12 * 1852, CHARACTER_HIDDEN = 0.3;

/** What our people have made out of a vessel: when each stage was read, and the colours last read. */
export interface MadeOut {
  rig?: number;
  /** Her character read (T133): a supposition, judged in the book (`Known.judged`). */
  character?: number;
  force?: number;
  /** The colours she showed when last read (null: none), and when. */
  colours?: { nation: Nation | null; t: number };
  /** Since when each stage has held, while it is being read. */
  reading?: Partial<Record<Detail, number>>;
}

const ARC = (minutes: number) => (minutes / 60) * (Math.PI / 180);
/** Arcs (minutes) each detail must fill, and the share of her contrast each needs through the air (sighting.md, 4). */
const NEEDS = { rig: { arc: 4, contrast: 0.1 }, character: { arc: 4, contrast: 0.1 }, colours: { arc: 8, contrast: 0.2 }, force: { arc: 3, contrast: 0.2 } };
const END_ON = 20, OFF_BEAM = 60, PORT_GAP = 1.5;
/**
 * Streaming straight at the eye an ensign is not a line: it streams in folds, and shows this share of its hoist as
 * width (T177, ESTIMATE). A brig-sloop's, 20 cm, is read with a glass to 690 m, and by eye to 86 m.
 */
const FOLDS = 0.1;

/** Whether `from`'s people at this post can make out this detail of `target` now. */
export function canMakeOut(world: World, from: Vessel, post: Post, target: Vessel, detail: Detail): boolean {
  const t = vesselTarget(target), s = seeing(world, from, post, t);
  if (s.clarity <= 0) return false;
  const contrast = 0.02 + 0.98 * s.air;
  // The deck has a glass; the masthead too while an officer is up there with one (aloft.ts, T133).
  const gain = post === "deck" || glassAloft(world, from) ? GLASS : 1;
  const dx = from.ship.x - target.ship.x, dy = from.ship.y - target.ship.y, range = Math.max(1, Maths.hypot(dx, dy));
  // Her aspect: our bearing from her, off her bow (0 to 180).
  const off = Math.abs(norm180((Maths.atan2(dx, dy) * 180) / Math.PI - target.ship.heading));
  const needs = NEEDS[detail];
  if (contrast < needs.contrast) return false;
  const fills = (size: number) => size / range >= ARC(needs.arc) / gain;
  const truck = heightsOf(target.cls).truck;
  switch (detail) {
    case "rig":
      return s.hidden <= 0.5 * truck && fills(mastGap(target.cls)) && off >= END_ON && off <= 180 - END_ON;
    case "character":
      return s.hidden <= CHARACTER_HIDDEN * truck && range <= CHARACTER_WITHIN && fills(mastGap(target.cls));
    case "colours":
      return s.hidden <= 0.5 * truck && fills(ensignHoist(target.cls)) && (fills(FOLDS * ensignHoist(target.cls)) || flagAngle(world, target, from) >= EDGE_ON);
    case "force":
      return s.hidden <= portSill(target.cls) && fills(PORT_GAP) && Math.abs(90 - off) <= OFF_BEAM;
  }
}

/**
 * Bring what `v`'s people have made out of `target` up to date (`made`, kept in her book). Returns
 * the stages newly read, in order, each with the post that read it.
 */
export function readStages(world: World, v: Vessel, target: Vessel, made: MadeOut): { detail: Detail; by: Post; nation?: Nation | null; was?: Nation | null }[] {
  const out: { detail: Detail; by: Post; nation?: Nation | null; was?: Nation | null }[] = [];
  const reading = (made.reading ??= {});
  for (const detail of DETAILS) {
    const shown = colours(target);
    // A stage read once is not read again; colours are, when she changes them.
    // Her character is a supposition: not read once her ports are counted, which say what she is (T133).
    const done = detail === "colours" ? made.colours !== undefined && made.colours.nation === shown
      : detail === "character" ? made.character !== undefined || made.force !== undefined : made[detail] !== undefined;
    if (done || (detail === "colours" && shown === null && made.colours === undefined)) { delete reading[detail]; continue; }
    if (detail !== "rig" && made.rig === undefined) continue; // her rig first: then her colours and her force
    const by = (["deck", "masthead"] as const).find((p) => canMakeOut(world, v, p, target, detail === "colours" && shown === null ? "rig" : detail));
    if (!by) { delete reading[detail]; continue; }
    reading[detail] ??= world.t;
    if (world.t - reading[detail]! < READING[detail]) continue;
    delete reading[detail];
    if (detail === "colours") {
      const was = made.colours?.nation;
      made.colours = { nation: shown, t: world.t };
      out.push({ detail, by, nation: shown, ...(was !== undefined ? { was } : {}) });
    } else {
      made[detail] = world.t;
      out.push({ detail, by });
    }
  }
  return out;
}

/** The word for her rig, as a lookout reads it: a ship (three square-rigged masts), a brig, a lugger, a cutter, a boat. */
export function rigWord(cls: ShipClass): string {
  if (cls.boat) return "boat";
  const square = new Set(cls.sails.filter((s) => s.kind === "square" && s.mast !== "bowsprit" && !s.studding).map((s) => s.mast));
  if (square.size >= 3) return "ship";
  if (square.size === 2) return "brig";
  const masts = new Set(cls.sails.filter((s) => s.mast !== "bowsprit").map((s) => s.mast));
  return masts.size >= 2 ? "lugger" : "cutter";
}

/** What she is, made out with her force: her kind as the officers know it. */
const KINDS: Readonly<Record<string, string>> = {
  apollo: "frigate", thames: "frigate", albatross: "brig-sloop", "gun-brig": "gun-brig", "brig-corvette": "brig-corvette", lugger: "lugger", "chasse-maree": "chasse-marée", cutter: "boat",
};
export function kindWord(cls: ShipClass): string {
  return KINDS[cls.id] ?? rigWord(cls);
}

/** The words of a stage read, for the report: "a brig", "French colours", "a brig-sloop of 18 guns". */
export function stageWords(cls: ShipClass, detail: Detail, nation?: Nation | null): string {
  if (detail === "rig") return `a ${rigWord(cls)}`;
  if (detail === "colours") return nation ? `${NATION_NAMES[nation]} colours` : "no colours";
  const kind = kindWord(cls);
  return cls.guns > 0 ? `${article(kind)} ${kind} of ${cls.guns} guns` : `${article(kind)} ${kind}, and shows no guns`;
}

const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");

/** The gap between her foremost and aftmost masts (m); a single mast, the spread of her sail. */
function mastGap(cls: ShipClass): number {
  const xs = shapeOf(cls).masts.map((m) => m.x);
  return xs.length > 1 ? Math.max(...xs) - Math.min(...xs) : 0.4 * cls.hull.lwl;
}

/** Her ensign's hoist (m): sighting.md, section 6 (frigate 2.9, brig-sloop 2, lugger 1.4, boat 0.6). */
function ensignHoist(cls: ShipClass): number {
  if (cls.boat) return 0.6;
  const truck = heightsOf(cls).truck;
  return truck >= 40 ? 2.9 : truck >= 30 ? 2 : 1.4;
}

/** Her port sills above the water (m): about her waist deck, and never under half a metre. */
export function portSill(cls: ShipClass): number {
  return Math.max(0.5, shapeOf(cls).hull.deck + 0.4);
}

/** Whether `from` lies within about two points of her bow or stern (her aspect hides her rig, her ports and her class). */
export function endOnTo(from: Vessel, target: Vessel): boolean {
  const dx = from.ship.x - target.ship.x, dy = from.ship.y - target.ship.y;
  const off = Math.abs(norm180((Maths.atan2(dx, dy) * 180) / Math.PI - target.ship.heading));
  return off < END_ON || off > 180 - END_ON;
}

/** What `v`'s people judge `her` to be now, from her range, the air and her aspect (character.ts, T133). */
export function judgeFacts(world: World, v: Vessel, her: Vessel): JudgeFacts {
  const range = Maths.hypot(her.ship.x - v.ship.x, her.ship.y - v.ship.y);
  const role = world.convoy?.vessels.find((c) => c.id === her.id)?.role;
  const rig = rigWord(her.cls), character = characterOf(her.cls, role);
  const air = seeing(world, v, "deck", vesselTarget(her)).air;
  return {
    rig, character, cls: classWordOf(her.cls, rig, character), build: buildOf(her.cls),
    colours: knownOf(v, her.id)?.made?.colours?.nation ?? null,
    band: bandOf(range / NAUTICAL_MILE), dim: air < airClarity(range, USUAL_VISIBILITY), endOn: endOnTo(v, her),
  };
}

/**
 * `v`'s people judge `her` (T133): drawn on her own dice (`world.umpires["judge:<id>"]`), seeded from the world's
 * stream without drawing from it, so nothing else in the game moves when a judgement is made.
 */
export function judgeHer(world: World, v: Vessel, her: Vessel): Judgement {
  world.umpires ??= {};
  const key = `judge:${her.id}`;
  const dice = (world.umpires[key] ??= new Rng(seedFor(world.rng, key)));
  return judge(dice, judgeFacts(world, v, her), world.t);
}
