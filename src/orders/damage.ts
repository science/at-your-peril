/**
 * Real damage (docs/design/real-damage.md): what is known of the harm a ship has taken, and when. With
 * the world's damage "real" no umpire speaks. Each ruling (rulings.ts) becomes findings, each told by the
 * officer whose matter it is when he would know it:
 * - seen from the quarterdeck, told at once (SEEN_S): sails holed or shot away and a mast shot away (the
 *   master), braces, sheets and stays cut (the boatswain), the wheel (the master), a gun dismounted in the
 *   captain's sight (the first lieutenant);
 * - a gun dismounted out of his sight: the lieutenant of that deck sends a messenger (MESSENGER_S);
 * - shot below the water and a mast wounded but standing: the carpenter, on his rounds (CARPENTER_S).
 * Men put out of action (step 3) are each killed or wounded, by the ship's own dice; the first lieutenant
 * gives a rough word when several go down, and the surgeon his count when the action is over.
 * The harm itself acts at once, whatever is known of it (rulings.ts `enforce`).
 */
import * as Maths from "../core/maths.ts";
import type { ShipClass } from "../ship/types.ts";
import { Rng } from "../core/rng.ts";
import { numberWords } from "../core/words.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { menAt, partyOf, strikeMan, strikeOf } from "./parties.ts";
import { armedEnemy } from "./enemies.ts";
import { reachOf } from "./tactics.ts";
import { seedFor, type GameEvent, type Vessel, type World } from "./world.ts";
import { menOut, type Ruling, type Rulings } from "./rulings.ts";
import { toldOf } from "./strike.ts";
import { CARPENTER_S, noteHoles } from "./water.ts";

/** Seen from the quarterdeck: told within this (s), a broadside's harm together. */
export const SEEN_S = 5;
/** A gun out of the captain's sight: the deck's lieutenant sends a midshipman aft (s; 30 to 90 s, ESTIMATE: docs/references/damage-reports.md, section 1). */
export const MESSENGER_S = 60;
/** Found by the carpenter on his rounds of the wings (water.ts): shot holes, a wounded mast. */
export { CARPENTER_S };
/** Holed canvas (not shot away) is told at most this often, all of it together (s; playtest 2026-12-11: every minute). */
export const HOLES_EVERY = 300;
/**
 * Cut braces and sheets are told at most this often, all of them together (s; T105, the user: "every two or three
 * minutes"; the boatswain told each as it was cut, ten lines a fight). A cut stay is told at once: it halves the mast.
 */
export const BRACES_EVERY = 150;
/**
 * The carpenter tells a mast struck (T105, the user's choice; ESTIMATES, docs/review/mast-hits-2026-12-18.md): for a
 * strike that takes MAST_TELL of its strength or more, never for a grape or canister ball; or when the strikes between
 * them bring it to a worse grade. His word is graded by the strength left (`mastGrade`).
 */
export const MAST_TELL = 0.05;
/** The first lieutenant asks hands to fish a mast only below this share of its strength (T105, the user's choice; ESTIMATE). */
export const FISH_BELOW = 0.8;

/** A mast's grade by the strength left (ESTIMATES): struck above 0.85, wounded to 0.6, badly wounded to 0.35, then tottering. */
export type MastGrade = "struck" | "wounded" | "badly wounded" | "tottering";
export function mastGrade(left: number): MastGrade {
  return left > 0.85 ? "struck" : left > 0.6 ? "wounded" : left > 0.35 ? "badly wounded" : "tottering";
}
export const GRADES: readonly MastGrade[] = ["struck", "wounded", "badly wounded", "tottering"];

/** Whether the carpenter tells this strike on a mast standing: a large one, or one that leaves it a worse grade. */
export function mastTold(r: Ruling): boolean {
  if (r.took === undefined || r.left === undefined) return true; // a ruling made by hand, with no measure: told
  if (!r.small && r.took >= MAST_TELL - 1e-12) return true;
  return GRADES.indexOf(mastGrade(r.left)) > GRADES.indexOf(mastGrade(r.left + r.took));
}
/** Findings for one officer coming due within this of the first are told with it (s). */
const GATHER_S = 5;
/** Of men struck, the share killed outright (Blane's 1 to 3, the fleet returns' 26 per cent: damage-reports.md, section 4). */
export const KILLED_SHARE = 0.27;
/**
 * Each step of our surgeon's skill either side of par moves the share killed by this (the-ships-company-plan.md, K6b;
 * ESTIMATE): a good one saves some who would have died of their wounds, a poor one loses them.
 */
export const SURGEON_STEP = 0.05;
/** The action is over when no harm has come to her for this long (s; ESTIMATE): then the surgeon gives his count. */
export const QUIET_S = 300;
/** Men down in one broadside before the first lieutenant speaks of it (fewer go below unremarked; ESTIMATE). */
const ROUGH_MEN = 3;
/**
 * Another ship's captain knows of every man down on his own deck within this (s; T301), singly or not: the officers at the guns and the surgeon's mates send word aft, and in a
 * small vessel he sees his empty places for himself. ESTIMATE: twice as long as a midshipman takes to come aft (MESSENGER_S), and "within a few minutes".
 */
export const TALLY_S = 120;
/** "A good many" from this many (ESTIMATE). */
const MANY_MEN = 8;

/** The quarterdeck and forecastle reach this far (m) beyond their foremost and aftmost guns (ESTIMATE). */
const CASTLE_PAD = 2;

/** The stretches of her length (m forward of midships) that the quarterdeck and forecastle cover; all of her if she has neither. */
export function castles(cls: ShipClass): [number, number][] {
  const half = cls.hull.lwl / 2, arm = cls.armament ?? [];
  const xs = (d: string) => arm.filter((g) => g.deck === d).map((g) => g.x);
  const qd = xs("quarterdeck"), fc = xs("forecastle");
  if (!qd.length && !fc.length) return [[-half, half]];
  const out: [number, number][] = [];
  if (qd.length) out.push([-half, Math.max(...qd) + CASTLE_PAD]);
  if (fc.length) out.push([Math.min(...fc) - CASTLE_PAD, half]);
  return out;
}

/**
 * Whether the captain on his quarterdeck sees this gun: every gun on the quarterdeck and forecastle, and
 * every gun of a flush-decked vessel (a brig-sloop: all on the open deck); of a frigate's upper deck, only
 * those in the open waist, not those under the quarterdeck and forecastle.
 */
export function gunInSight(cls: ShipClass, id: string): boolean {
  const g = cls.armament?.find((x) => x.id === id);
  if (!g) return false;
  if (g.deck !== "upper") return true;
  const arm = cls.armament ?? [];
  if (!arm.some((x) => x.deck === "quarterdeck" || x.deck === "forecastle")) return true;
  return !castles(cls).some(([a, b]) => g.x >= a && g.x <= b);
}

/** Who tells a finding. */
export type FindingBy = "master" | "boatswain" | "first-lieutenant" | "deck-lieutenant" | "carpenter";

export interface Finding {
  what: "sail" | "braces" | "stay" | "wheel" | "gun" | "leak" | "mast" | "men" | "crews";
  by: FindingBy;
  /** How long after the harm it is told (s). */
  after: number;
  /** When it is told (s), once noted. */
  due?: number;
  sail?: string;
  away?: boolean;
  group?: string;
  mast?: string;
  gun?: string;
  /** Men down: the first lieutenant's rough word is by how many. */
  men?: number;
  /** A shot hole the carpenter cannot come at. */
  unreachable?: boolean;
  /** Gun crews too few to work their guns and not to be made up (T19), by the quarter bill's id. */
  crews?: string[];
  /** What would free men for them: the hands at the pumps, and those in other work parties. */
  free?: { pumps: number; other: number };
  /** A mast struck (T105): the section, the share of its strength left, and whether by a ball through her side below decks. */
  section?: string;
  left?: number;
  below?: true;
}

/** The findings of these rulings on a ship of this class, in order. */
export function findingsOf(cls: ShipClass, rulings: readonly Ruling[]): Finding[] {
  const out: Finding[] = [];
  const men = rulings.reduce((n, r) => n + r.men, 0);
  if (men >= ROUGH_MEN) out.push({ what: "men", by: "first-lieutenant", after: SEEN_S, men });
  for (const r of rulings) {
    if (r.kind === "sail" && r.sail) out.push({ what: "sail", by: "master", after: SEEN_S, sail: r.sail, away: !!r.away });
    if (r.cut) out.push({ what: "braces", by: "boatswain", after: SEEN_S, group: r.cut });
    if (r.stay) out.push({ what: "stay", by: "boatswain", after: SEEN_S, mast: r.stay });
    if (r.wheel) out.push({ what: "wheel", by: "master", after: SEEN_S });
    for (const g of r.guns ?? (r.gun ? [r.gun] : [])) {
      out.push(gunInSight(cls, g) ? { what: "gun", by: "first-lieutenant", after: SEEN_S, gun: g } : { what: "gun", by: "deck-lieutenant", after: MESSENGER_S, gun: g });
    }
    if (r.leak) out.push({ what: "leak", by: "carpenter", after: CARPENTER_S });
    // A mast struck aloft, or a lower mast below decks by a ball through her side (T105: that was never told).
    if ((r.kind === "mast" || r.kind === "through") && r.mast) {
      if (r.away) out.push({ what: "mast", by: "master", after: SEEN_S, mast: r.mast, away: true });
      else if (mastTold(r)) {
        out.push({ what: "mast", by: "carpenter", after: CARPENTER_S, mast: r.mast, away: false,
          ...(r.section ? { section: r.section } : {}), ...(r.left !== undefined ? { left: r.left } : {}), ...(r.kind === "through" ? { below: true as const } : {}) });
      }
    }
  }
  return out;
}

/**
 * Whether harm to her is found and not yet told (T81, the agent's UAT: the first lieutenant asked hands to fish the
 * mainmast before the carpenter had reported it wounded; the master offered to bend a sail before he said it was shot
 * away). No officer offers to mend what has not been reported.
 */
export function untold(v: Vessel, pred: (f: Finding) => boolean): boolean {
  return (v.rulings?.found ?? []).some(pred);
}

/** So many men struck: each killed or wounded, by her own dice, so that the umpires' are not moved. */
export function noteStruck(world: World, v: Vessel, men: number): void {
  const r = casualtiesOf(v), dice = ((world.casualtyDice ??= {})[v.id] ??= new Rng(seedFor(world.rng, `${v.id}:casualties`)));
  const share = KILLED_SHARE - (v === world.ships[0] ? (world.skills?.surgeon ?? 0) * SURGEON_STEP : 0);
  for (let i = 0; i < men; i++) {
    if (dice.next() < share) r.killed = (r.killed ?? 0) + 1;
    else r.wounded = (r.wounded ?? 0) + 1;
  }
  if (men > 0) r.harmed = world.t;
  // Ours is told in words, by her first lieutenant and her surgeon; another's captain has the tally of them (T301).
  if (men > 0 && v !== world.ships[0]) (r.tally ??= []).push({ due: world.t + TALLY_S, men: menOut(v) });
}

/** The tally of her men down come due: whatever her captain has not been told of already, he knows now. */
function tellTally(t: number, r: Rulings): void {
  while (r.tally?.length && r.tally[0]!.due <= t + 1e-9) {
    const men = r.tally.shift()!.men - toldOf(r).men;
    if (men > 0) (r.told ??= []).push({ t, items: [{ what: "men", by: "first-lieutenant", after: TALLY_S, men }] });
  }
}

/**
 * So many of her men lost out of a party (a boat's crew), counted out where they were drawn from, so that they do not come back
 * to it (T297). A boat manned by the watch has no party while she is away: they are taken from where most men are.
 */
export function loseFrom(v: Vessel, party: string, men: number): void {
  const out = casualtiesOf(v).out;
  for (let i = 0; i < men; i++) {
    if (strikeOf(partyOf(v, party), out)) continue;
    const most = billFor(v.cls).groups.reduce((a, b) => (menAt(v, b.id) > menAt(v, a.id) ? b : a));
    strikeMan(v, out, most.id);
  }
}

/** The rulings just made on her, noted as findings to be told. */
export function noteFindings(world: World, v: Vessel, rulings: readonly Ruling[]): void {
  const r = casualtiesOf(v);
  for (const f of findingsOf(v.cls, rulings)) (r.found ??= []).push({ ...f, due: world.t + f.after });
  noteStruck(world, v, rulings.reduce((n, x) => n + x.men, 0));
  // The holes she has taken, and whether the carpenter can come at each (water.ts): told with his finding.
  const holes = noteHoles(world, v, r, rulings.filter((x) => x.leak));
  const leaks = (r.found ?? []).filter((f) => f.what === "leak" && f.due === world.t + CARPENTER_S && f.unreachable === undefined);
  holes.forEach((h, i) => { if (leaks[i]) leaks[i]!.unreachable = !!h.unreachable; });
  noteHoles(world, v, r, rulings.filter((x) => !x.leak));
  if (rulings.length) r.harmed = world.t;
}

/** Her rulings, begun if she has none: the killed and the wounded are kept there (`killed`, `wounded`, `counted`). */
export function casualtiesOf(v: Vessel): Rulings & { killed: number; wounded: number } {
  const r = (v.rulings ??= { out: {}, dismounted: [], cut: [], leaks: 0, log: [], touched: { sails: [], sections: [] } }) as Rulings;
  r.killed ??= 0;
  r.wounded ??= 0;
  return r as Rulings & { killed: number; wounded: number };
}

/** The first lieutenant's rough word on men down in one broadside, or null for a man or two; `manned`, with the people at their guns. */
export function roughWords(men: number, manned = true): string | null {
  if (men < ROUGH_MEN) return null;
  if (!manned) return men < MANY_MEN ? "Several men down, sir: the wounded are being carried below." : "A good many men down, sir! The wounded are being carried below.";
  return men < MANY_MEN ? "Several men down at the guns, sir: the wounded are being carried below."
    : "A good many men down, sir! The guns are short-handed: I'm making up the crews from the others.";
}

const said = numberWords;

/** The surgeon's count: "Four killed, sir, and eleven wounded." */
export function surgeonWords(killed: number, wounded: number): string {
  const k = killed ? `${said(killed).charAt(0).toUpperCase()}${said(killed).slice(1)} killed, sir,` : "No man killed, sir,";
  return `${k} and ${wounded ? `${said(wounded)} wounded` : "none wounded"}. The wounded are in the cockpit, and I am doing what I can for them.`;
}

/**
 * Whether the action is over for her: harm came, none for QUIET_S since, and no armed enemy lies within her guns'
 * reach of her (ticket T30: the surgeon counted in a lull, the Vigilante two cables off and more men down after).
 */
function actionOver(world: World, r: Rulings, v: Vessel): boolean {
  if (r.harmed === undefined || world.t - r.harmed < QUIET_S - 1e-9) return false;
  return !world.ships.some((o) => armedEnemy(world, v, o) && Maths.hypot(o.ship.x - v.ship.x, o.ship.y - v.ship.y) <= reachOf(o.cls).long);
}

/**
 * "How many men have we lost?" In action, the first lieutenant's rough word (nobody counts the dead, who
 * go over the side); after it, the surgeon's count. Speaker first, as the session prints it.
 */
export function lossesAnswer(world: World, v: Vessel = world.ships[0]!): string[] {
  const s = v.soldiers, down = s ? s.killed + s.wounded : 0, own = [...crewLosses(world, v), ...(v === world.ships[0] ? raidOthers(world) : [])];
  // Soldiers carried in her are told by themselves (soldiers.ts): they are none of her company.
  return !s ? own : [...own, `First lieutenant: ${down ? `And ${said(down)} of the soldiers, sir, killed and hurt together` : "And none of the soldiers, sir"}.`];
}
/** Of a raid's party: those hit who are none of her company, the marines lent and the royalists; and those left ashore (raid-hands.ts). */
function raidOthers(world: World): string[] {
  const r = world.raid?.reckoned, of = [r?.marines ? `${said(r.marines)} of the marines` : "", r?.royalists ? `${said(r.royalists)} of the royalists` : ""].filter(Boolean);
  return [...(of.length ? [`First lieutenant: And ${of.join(" and ")}, sir, killed and hurt together.`] : []), ...(r?.taken ? [`First lieutenant: And ${said(r.taken)} of the party left ashore, sir.`] : [])];
}
function crewLosses(world: World, v: Vessel): string[] {
  // With the umpires, the men they have ruled out of action (ticket T30: "We've lost no men" with ten ruled out).
  if (world.damage !== "real") {
    const out = menOut(v);
    if (out) return [`First lieutenant: The umpires have ruled ${said(out)} of our people out of action, sir.`];
  }
  const r = casualtiesOf(v), men = r.killed + r.wounded;
  if (!men) return [raidOthers(world).length ? "First lieutenant: None of our own killed or hurt, sir." : "First lieutenant: We've lost no men, sir."];
  if (!actionOver(world, r, v)) {
    // The surgeon has counted already: that count, and whether more are down since (ticket T30).
    const c = r.countedAs;
    if (c) return [`First lieutenant: By the surgeon's count, ${said(c.killed)} killed and ${said(c.wounded)} wounded, sir${men > (r.counted ?? 0) ? ", and more are down since" : ""}.`];
    const how = men < ROUGH_MEN ? "a man or two" : men < MANY_MEN ? "several men" : "a good many men";
    return [`First lieutenant: I can't give you a count in the thick of it, sir: ${how} down, by what I've seen. The surgeon will know when it's over.`];
  }
  return [`Surgeon: ${surgeonWords(r.killed, r.wounded)}`];
}

/**
 * The findings come due on her, told: one report for each officer, gathering his findings due within
 * GATHER_S of his first, in the order the officers first have something to say.
 */
export function tellFindings(world: World, v: Vessel): GameEvent[] {
  const r = v.rulings;
  if (!r) return [];
  tellTally(world.t, r);
  // The action over, the surgeon's count of the men struck since he last gave one.
  const men = (r.killed ?? 0) + (r.wounded ?? 0);
  const count: GameEvent[] = men > (r.counted ?? 0) && actionOver(world, r, v)
    ? [{ t: world.t, type: "DamageReported", significance: 2, data: { on: v.id, name: v.ship.name, by: "surgeon", items: [{ what: "casualties", killed: r.killed, wounded: r.wounded }] } }]
    : [];
  if (count.length) { r.counted = men; r.countedAs = { killed: r.killed ?? 0, wounded: r.wounded ?? 0 }; (r.told ??= []).push({ t: world.t, items: [] }); }
  if (!r.found?.length) return count;
  const firstDue = new Map<FindingBy, number>();
  for (const f of r.found) if (f.due! <= world.t + 1e-9 && !firstDue.has(f.by)) firstDue.set(f.by, f.due!);
  if (!firstDue.size) return count;
  const told: GameEvent[] = [...count];
  const holed = (f: Finding) => f.what === "sail" && !f.away;
  for (const [by, due] of firstDue) {
    let items: Finding[] = r.found.filter((f: Finding) => f.by === by && f.due! <= due + GATHER_S + 1e-9);
    // Holed canvas: not again within HOLES_EVERY of the last; when told, all of it there is.
    if (items.some(holed)) {
      const next = (r.holesToldAt ?? -Infinity) + HOLES_EVERY;
      if (world.t + 1e-9 < next) { for (const f of items.filter(holed)) f.due = next; items = items.filter((f) => !holed(f)); }
      else { items = [...items, ...r.found.filter((f) => f.by === by && holed(f) && !items.includes(f))]; r.holesToldAt = world.t; }
    }
    // Cut braces and sheets (T105): not again within BRACES_EVERY of the last; when told, all of them there are.
    const braces = (f: Finding) => f.what === "braces";
    if (items.some(braces)) {
      const next = (r.bracesToldAt ?? -Infinity) + BRACES_EVERY;
      if (world.t + 1e-9 < next) { for (const f of items.filter(braces)) f.due = next; items = items.filter((f) => !braces(f)); }
      else { items = [...items, ...r.found.filter((f) => f.by === by && braces(f) && !items.includes(f))]; r.bracesToldAt = world.t; }
    }
    if (!items.length) continue;
    r.found = r.found.filter((f: Finding) => !items.includes(f));
    // Strikes on one section of a mast told together are said as one, by what is left after them all (T105).
    const struck = items.filter((f) => f.what === "mast" && !f.away && f.mast);
    for (const key of new Set(struck.map((f) => f.section ?? f.mast!))) {
      const same = struck.filter((f) => (f.section ?? f.mast) === key), last = same[same.length - 1]!;
      items = items.filter((f) => !same.includes(f) || f === last);
    }
    const heavy = items.some((f) => f.what === "wheel" || (f.what === "men" && (f.men ?? 0) >= MANY_MEN) || f.what === "gun" || (f.what === "mast" && f.away));
    (r.told ??= []).push({ t: world.t, items });
    told.push({ t: world.t, type: "DamageReported", significance: heavy ? 2 : 1, data: { on: v.id, name: v.ship.name, by, items: items.map(({ due: _d, after: _a, by: _b, ...rest }) => rest) } });
  }
  return told;
}
