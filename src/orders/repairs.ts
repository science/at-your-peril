/**
 * Repairs by order (docs/design/the-convoy-orders.md, 7). The carpenter plugs the holes he can come at and
 * the boatswain's mates knot the rigging of themselves (water.ts, rulings.ts); this is the captain's part:
 *
 * - **"Repair ..."** asks after the work, answered by whoever's it is: the carpenter the holes, the leak and
 *   the masts, the boatswain the rigging, the sailmaker the sails. With nothing named, each who has work.
 * - **Fothering:** a sail drawn under her bottom over the holes the carpenter cannot come at, by a party of
 *   FOTHER_MEN in FOTHER_S; after it those holes let in FOTHERED of their water (water.ts).
 * - **Fishing a mast:** a wounded section fished with spars and woldings by the carpenter's crew and a party
 *   of FISH_MEN, in FISH_S (a lower mast; half for a topmast); fished, it has back half the strength it lost.
 * - **The men** come only by the captain's order, as work parties (parties.ts): at quarters the hands to
 *   spare first, which thins nothing; past them the after guns' crews (or the sail trimmers, if named); not
 *   at quarters, the watch. Done, they go back.
 * - **The carpenter begs for hands** through the first lieutenant (lieutenant.ts, "hands-wanted").
 * All the figures are ESTIMATES. No chance is drawn.
 */
import { sectionName } from "../ship/ship.ts";
export { sectionName };
import { takeFromGunsAsk } from "./water.ts";
import { drawIdlers, drawInOrder, drawParty, drawSurplus, gunsLeftWords, idlersLeft, madeUpOf, pairsLeftWords, partyMen, partyOf, planGuns, releaseParty, surplusLeft, trimmersFree, type Filled } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { aboutWords } from "../core/words.ts";
import type { GameEvent } from "./types.ts";
import { DT, type Vessel, type World } from "./world.ts";

export type RepairWhat = "holes" | "leak" | "rigging" | "sails" | "mast";
export interface RepairOrder { what?: RepairWhat; section?: string; men?: number; from?: "guns" | "trimmers" | "idlers" }

export const FOTHER_MEN = 12, FOTHER_S = 1200;
export const FISH_MEN = 12;
/** Hands lent the boatswain: so many double his mates' pace at the rigging (ESTIMATE). */
export const RIGGING_MEN = 6;

/** The pace of the boatswain's work with the hands lent him (rig-work.ts's factor): 1, or more with a party. */
export const rigFactor = (v: Vessel): number => 1 + partyMen(partyOf(v, "rigging")) / RIGGING_MEN;
const rigWork = (v: Vessel) => (v.rulings?.cut.length ?? 0) + (v.rulings?.stays?.length ?? 0);
export const FISH_S = { lower: 2400, top: 1200 } as const;
/** Hands lent the sailmaker: so many double his pace on the sails sent down to him (ticket T7; ESTIMATE). */
export const SAIL_MEN = 4;
/** The sails sent down to the sailmaker and waiting on him (crew/bending.ts). */
export const sailmakerQueue = (v: Vessel) => v.crew.bending?.sailmaker ?? [];
/** The pace of the sailmaker's work with the hands lent him. */
export const sailFactor = (v: Vessel): number => 1 + partyMen(partyOf(v, "sails")) / SAIL_MEN;

export interface RepairWork {
  /** The party's id: "fother", or "fish:<section>". */
  id: string;
  done: number;
  section?: string;
}

export type RepairResult =
  | { ok: true; work: string; men: number; idlers?: number; spare: number; guns: number; trimmers: number; watch: number; silenced: number; filled?: Filled; seconds: number }
  /**
   * The hands to spare and the sail trimmers too few (T131): nobody drawn; the first lieutenant asks before taking `short`
   * from the guns, the rest of the party past the `spare` hands to spare (yes: the order from the guns, which takes those).
   */
  | { ok: false; why: "short"; short: number; pairs: number; madeUp: number; spare: number }
  | { ok: false; why: "in hand"; left?: number }
  | { ok: false; why: "nothing" | "sound" | "fished" | "no such mast" | "no men" };

/** The holes she has that the carpenter cannot come at and no sail is fothered over. */
const unfothered = (v: Vessel) => (v.rulings?.holes ?? []).filter((h) => h.unreachable && h.fothered === undefined && h.plugged === undefined);

/** The time a section takes to fish: a lower mast's, or half for any above it. */
function fishSeconds(v: Vessel, section: string): number {
  return (v.cls.sections.find((s) => s.id === section)?.level ?? 0) === 0 ? FISH_S.lower : FISH_S.top;
}

/**
 * The men for a piece of work: the watch not at quarters. At quarters the hands to spare first, then the guns' crews or
 * the sail trimmers as named; with neither named (T131, the user: "spare hands, and ask"), the sail trimmers she can spare,
 * and if they and the hands to spare are too few, nobody: `short` is what the guns would have to give, and he asks.
 */
function drawWork(world: World, v: Vessel, id: string, men: number, from?: "guns" | "trimmers" | "idlers") {
  if (!atQuarters(world, v)) {
    drawParty(world, v, id, men, "watch");
    return { men, spare: 0, guns: 0, trimmers: 0, watch: men, silenced: 0, short: 0, pairs: 0 };
  }
  // The idlers named (T138, the user): they first, then the rest as with none named. Too few with the hands to spare and the
  // trimmers, nobody is drawn and he asks, as with none named.
  if (from === "idlers") {
    const n = Math.min(men, idlersLeft(v)), rest = men - n;
    if (rest > 0 && surplusLeft(v) + trimmersFree(v) < rest) return drawWork(world, v, id, men);
    drawIdlers(world, v, id, n);
    const r = rest > 0 ? drawInOrder(world, v, id, rest) : { spare: 0, trimmers: 0 };
    return { men: n + r.spare + r.trimmers, idlers: n, spare: r.spare, guns: 0, trimmers: r.trimmers, watch: 0, silenced: 0, short: 0, pairs: 0 };
  }
  if (!from) {
    const spareNow = surplusLeft(v), free = trimmersFree(v);
    if (spareNow + free < men) {
      const short = men - spareNow;
      const plan = planGuns(v, short, undefined, false, spareNow);
      return { men: 0, spare: 0, guns: 0, trimmers: 0, watch: 0, silenced: 0, short, pairs: plan.silenced, madeUp: madeUpOf(plan.filled), spareNow };
    }
    const r = drawInOrder(world, v, id, men);
    return { men: r.spare + r.trimmers, spare: r.spare, guns: 0, trimmers: r.trimmers, watch: 0, silenced: 0, short: 0, pairs: 0 };
  }
  const spare = drawSurplus(world, v, id, men);
  const rest = men - spare;
  const more = rest > 0 ? drawParty(world, v, id, rest, from) : null;
  const got = more?.ok ? more.men : 0;
  return { men: spare + got, spare, guns: more?.ok && more.from === "guns" ? got : 0, trimmers: more?.ok && more.from === "trimmers" ? got : 0, watch: 0, silenced: more?.ok ? more.silenced : 0, ...(more?.ok && more.filled ? { filled: more.filled } : {}), short: 0, pairs: 0 };
}

/** The captain's order to repair: fother the leak or fish a mast, the men drawn; the rest is answered only. */
export function orderRepair(world: World, v: Vessel, o: RepairOrder): RepairResult {
  const r = ordered(world, v, o);
  (v.repairs ??= { work: [] }).last = r;
  return r;
}

function ordered(world: World, v: Vessel, o: RepairOrder): RepairResult {
  if (o.what === "leak") {
    if (!unfothered(v).length) return { ok: false, why: "nothing" };
    if (partyOf(v, "fother")) return inHand(world, v, "fother");
    if (standing(v, "fother")) return resume(world, v, "fother", o.men ?? FOTHER_MEN, o.from);
    return begin(world, v, "fother", FOTHER_S, o.men ?? FOTHER_MEN, o.from);
  }
  if (o.what === "rigging") {
    if (!rigWork(v)) return { ok: false, why: "nothing" };
    if (partyOf(v, "rigging")) return { ok: false, why: "in hand" };
    const got = drawWork(world, v, "rigging", o.men ?? RIGGING_MEN, o.from);
    if (got.short) return shortOf(got);
    stoodDone(v, "rigging");
    if (!got.men) { releaseParty(v, "rigging"); return { ok: false, why: "no men" }; }
    return { ok: true, work: "rigging", ...got, seconds: 0 };
  }
  if (o.what === "sails") {
    if (!sailmakerQueue(v).length) return { ok: false, why: "nothing" };
    if (partyOf(v, "sails")) return { ok: false, why: "in hand" };
    const got = drawWork(world, v, "sails", o.men ?? SAIL_MEN, o.from);
    if (got.short) return shortOf(got);
    stoodDone(v, "sails");
    if (!got.men) { releaseParty(v, "sails"); return { ok: false, why: "no men" }; }
    return { ok: true, work: "sails", ...got, seconds: 0 };
  }
  if (o.what === "mast" && o.section) {
    if (!v.cls.sections.some((s) => s.id === o.section)) return { ok: false, why: "no such mast" };
    if (v.repairs?.fished?.includes(o.section)) return { ok: false, why: "fished" };
    if (v.ship.wounded?.[o.section] === undefined) return { ok: false, why: "sound" };
    if (partyOf(v, `fish:${o.section}`)) return inHand(world, v, `fish:${o.section}`);
    if (standing(v, `fish:${o.section}`)) return resume(world, v, `fish:${o.section}`, o.men ?? FISH_MEN, o.from);
    return begin(world, v, `fish:${o.section}`, fishSeconds(v, o.section), o.men ?? FISH_MEN, o.from, o.section);
  }
  return { ok: false, why: "nothing" };
}

/** Too few hands to spare and sail trimmers (T131): what the first lieutenant asks of the guns. */
const shortOf = (g: { short: number; pairs: number; madeUp?: number; spareNow?: number }): RepairResult => ({ ok: false, why: "short", short: g.short, pairs: g.pairs, madeUp: g.madeUp ?? 0, spare: g.spareNow ?? 0 });

/**
 * Work begun whose men were sent back to the guns (T96 item 4): it stands, its time not running, till it is ordered
 * again, when the men are drawn once more and it goes on from where it stood.
 */
const standing = (v: Vessel, id: string): RepairWork | undefined => (partyOf(v, id) ? undefined : v.repairs?.work.find((w) => w.id === id));

/** The work no longer stood by the captain's order: the first lieutenant may offer it again. */
function stoodDone(v: Vessel, id: string): void {
  const r = v.repairs;
  if (!r?.stood) return;
  r.stood = r.stood.filter((x) => x !== id);
  if (!r.stood.length) delete r.stood;
}

function resume(world: World, v: Vessel, id: string, men: number, from: RepairOrder["from"]): RepairResult {
  const w = standing(v, id)!;
  const got = drawWork(world, v, id, men, from);
  if (got.short) return shortOf(got);
  if (!got.men) { releaseParty(v, id); return { ok: false, why: "no men" }; }
  stoodDone(v, id);
  return { ok: true, work: id, ...got, seconds: Math.max(0, w.done - world.t) };
}

/** Work already in hand (T61): with the time it has still to go. */
function inHand(world: World, v: Vessel, id: string): RepairResult {
  const w = v.repairs?.work.find((x) => x.id === id);
  return w ? { ok: false, why: "in hand", left: w.done - world.t } : { ok: false, why: "in hand" };
}

function begin(world: World, v: Vessel, id: string, base: number, men: number, from: RepairOrder["from"], section?: string): RepairResult {
  const got = drawWork(world, v, id, men, from);
  if (got.short) return shortOf(got);
  if (!got.men) { releaseParty(v, id); return { ok: false, why: "no men" }; }
  // Fewer men than the work wants take longer, in proportion (ESTIMATE).
  const seconds = base * Math.max(1, (section ? FISH_MEN : FOTHER_MEN) / got.men);
  const r = (v.repairs ??= { work: [] });
  r.work.push({ id, done: world.t + seconds, ...(section ? { section } : {}) });
  return { ok: true, work: id, ...got, seconds };
}

/** One step of the repairs in hand: each done in its time, its men sent back. */
export function stepRepairs(world: World, v: Vessel): GameEvent[] {
  // The rigging all knotted, the hands lent the boatswain go back.
  if (partyOf(v, "rigging") && !rigWork(v)) releaseParty(v, "rigging");
  // The hands lent the sailmaker speed the sail in his hands; the last done, they go back (ticket T7).
  if (partyOf(v, "sails")) {
    const at = sailmakerQueue(v)[0];
    if (!at) releaseParty(v, "sails");
    else at.left -= DT * (sailFactor(v) - 1);
  }
  const r = v.repairs;
  if (!r?.work.length) return [];
  const out: GameEvent[] = [];
  // Not at quarters, nothing is stood by the captain's order any longer: the first lieutenant may offer it again.
  if (r.stood && !atQuarters(world, v)) delete r.stood;
  for (const w of [...r.work]) {
    // Its men sent back to the guns: the work stands, its time not running.
    if (!partyOf(v, w.id)) { w.done += DT; continue; }
    if (world.t + 1e-9 < w.done) continue;
    r.work.splice(r.work.indexOf(w), 1);
    const quarters = atQuarters(world, v);
    releaseParty(v, w.id);
    if (w.id === "fother") {
      for (const h of unfothered(v)) h.fothered = world.t;
      out.push({ t: world.t, type: "Fothered", significance: 1, data: { on: v.id, quarters } });
    } else if (w.section) {
      const left = v.ship.wounded?.[w.section];
      if (left !== undefined) v.ship.wounded![w.section] = left + (1 - left) / 2;
      (r.fished ??= []).push(w.section);
      out.push({ t: world.t, type: "MastFished", significance: 1, data: { on: v.id, section: w.section, mast: sectionName(w.section), quarters } });
    }
  }
  return out;
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const MINUTES: Record<number, string> = { 20: "twenty", 30: "thirty", 40: "forty", 60: "sixty" };
const word = (n: number) => WORDS[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What a repair asked after comes to, each line in its speaker's name: whoever's work it is. */
export function repairAnswer(world: World, o: RepairOrder, v: Vessel = world.ships[0]!): string[] {
  const holes = v.rulings?.holes ?? [];
  const carpenter = (): string => {
    if (!holes.length) return "Carpenter: She's tight, sir: no shot holes below.";
    const plugged = holes.filter((h) => h.plugged !== undefined).length, out = unfothered(v).length, fothered = holes.filter((h) => h.fothered !== undefined).length;
    const waiting = holes.length - plugged - out - fothered;
    const parts = [`${word(plugged)} plugged`, ...(waiting ? [`${word(waiting)} still to find`] : []), ...(fothered ? [`${word(fothered)} fothered`] : []), ...(out ? [`${word(out)} I can't come at`] : [])];
    const offer = out && !partyOf(v, "fother") ? ` A sail fothered over ${out === 1 ? "it" : "them"} would stop most of it, with ${word(FOTHER_MEN)} men.` : "";
    return `Carpenter: I'm plugging them as I find them, sir: ${parts.join(", ")}.${offer}`;
  };
  const boatswain = (): string => {
    const cut = v.rulings?.cut.length ?? 0, stays = v.rulings?.stays?.length ?? 0;
    if (!cut && !stays) return "Boatswain: The rigging's all sound, sir.";
    const what = [...(cut ? [`${cap(word(cut))} ${cut === 1 ? "brace or sheet" : "braces and sheets"}`] : []), ...(stays ? [`${cut ? word(stays) : cap(word(stays))} ${stays === 1 ? "stay" : "stays"}`] : [])];
    const ask = cut + stays >= 2 && !partyOf(v, "rigging") ? ` ${cap(word(RIGGING_MEN))} more hands and it would go twice as fast.` : "";
    return `Boatswain: ${what.join(" and ")} cut, sir: my mates are knotting them one by one.${ask}`;
  };
  const sailmaker = (): string => {
    const shot = Object.entries(v.ship.sails).filter(([, s]) => (s.holes ?? 0) > 0 || s.split).map(([id]) => id.replace(/-/g, " "));
    const queue = sailmakerQueue(v);
    const down = queue.length ? `Sailmaker: ${cap(word(queue.length))} ${queue.length === 1 ? "sail" : "sails"} sent down to me, sir, the ${queue[0]!.sail.replace(/-/g, " ")} in hand.${queue.length >= 2 && !partyOf(v, "sails") ? ` ${cap(word(SAIL_MEN))} more hands would halve it.` : ""}` : "";
    if (!shot.length) return down || "Sailmaker: The sails are whole, sir.";
    if (down) return down;
    const named = shot.length === 1 ? `The ${shot[0]} is` : `The ${shot.slice(0, -1).join(", ")} and ${shot.at(-1)} are`;
    return `Sailmaker: ${named} shot through, sir. I'll patch ${shot.length === 1 ? "her" : "them"} when she's handed; to shift ${shot.length === 1 ? "her" : "them"}, bend a new one from the sail room.`;
  };
  const masts = (): string => {
    const wounded = Object.keys(v.ship.wounded ?? {}).filter((s) => !v.repairs?.fished?.includes(s));
    if (!wounded.length) return "Carpenter: The masts are sound, sir.";
    return `Carpenter: The ${wounded.map(sectionName).join(" and the ")} ${wounded.length === 1 ? "is" : "are"} wounded, sir. Give me ${word(FISH_MEN)} men and I'll fish ${wounded.length === 1 ? "it" : "them"}.`;
  };
  switch (o.what) {
    case "holes": return [carpenter()];
    case "rigging": return [boatswain()];
    case "sails": return [sailmaker()];
    case "leak": return [carpenter()];
    case "mast": return [masts()];
    default: return [carpenter(), masts(), boatswain(), sailmaker()];
  }
}

/** The first lieutenant's answer to men sent to a repair. */
export function repairWords(r: RepairResult, o: RepairOrder): string {
  const what = o.what === "leak" ? "fother the leak" : o.what === "rigging" ? "help the boatswain at the rigging" : o.what === "sails" ? "help the sailmaker" : `fish the ${sectionName(o.section ?? "")}`;
  if (!r.ok) {
    switch (r.why) {
      case "nothing": return o.what === "leak" ? "The carpenter has come at every hole, sir: there's nothing to fother." : o.what === "rigging" ? "The rigging's all sound, sir." : o.what === "sails" ? "The sailmaker has no sail in hand, sir." : "Aye aye, sir.";
      case "in hand": return r.left !== undefined && r.left > 0 ? `They're at it already, sir: ${aboutWords(r.left)} more.` : `They're at it already, sir.`;
      case "sound": return `The ${sectionName(o.section ?? "")} is sound, sir: there's nothing to fish.`;
      case "fished": return `The ${sectionName(o.section ?? "")} is fished already, sir.`;
      case "no such mast": return "She has no such mast, sir.";
      case "no men": return "There's nobody left to take, sir.";
      // T131: the question itself is the inquiry's (offerMenFromGuns), said with these words.
      case "short": return `${cap(what)}, sir: ${r.spare ? `there are only ${word(r.spare)} hands to spare` : "the hands to spare are all at work"}. ${takeFromGunsAsk(r.short, r.pairs, r.madeUp)}`;
    }
  }
  const mins = Math.round(r.seconds / 60), minutes = r.seconds ? `${cap(MINUTES[mins] ?? String(mins))} minutes.` : "";
  const to = o.what === "rigging" ? "the boatswain" : o.what === "sails" ? "the sailmaker" : "the carpenter";
  if (r.watch) return `${cap(o.what === "rigging" ? "repair the rigging" : o.what === "sails" ? "repair the sails" : what)}, aye aye, sir: ${word(r.men)} men of the watch to ${to}.${minutes ? ` ${minutes}` : ""}`;
  if (r.idlers !== undefined) {
    // The idlers named (T138): he says which men went.
    const parts = [r.idlers ? `${word(r.idlers)} of the idlers` : "", r.spare ? `${word(r.spare)} of the hands to spare` : "", r.trimmers ? `${word(r.trimmers)} from the sail trimmers` : ""].filter(Boolean);
    const said = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]!;
    return `${cap(word(r.men))} men to ${what}, aye aye, sir: ${said}.${r.trimmers ? " She'll be slower in stays and at the braces." : ""}${minutes ? ` ${minutes}` : ""}`;
  }
  const off = r.guns ? ` and ${word(r.guns)} from the after guns' crews` : r.trimmers ? ` and ${word(r.trimmers)} from the sail trimmers` : "";
  const of = r.spare ? (off ? `, ${word(r.spare)} of the hands to spare${off}` : ", of the hands to spare") : r.guns ? ", from the after guns' crews" : ", from the sail trimmers";
  const left = r.guns ? gunsLeftWords({ men: r.guns, silenced: r.silenced, filled: r.filled }) : pairsLeftWords(r.silenced);
  const slow = r.trimmers ? " She'll be slower in stays and at the braces." : "";
  return `${cap(word(r.men))} men to ${what}, aye aye, sir${of}.${left}${slow}${minutes ? ` ${minutes}` : ""}`;
}

/** The men at a repair now, for status. */
export const menAtRepairs = (v: Vessel): number => (v.repairs?.work ?? []).reduce((n, w) => n + partyMen(partyOf(v, w.id)), 0);

/** Whether the hands to spare would be enough for a party of `men` now. */
export const spareFor = (v: Vessel, men: number): boolean => surplusLeft(v) >= men;
