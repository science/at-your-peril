/**
 * The work in hand (ticket T61, the user's UAT of 2026-12-14): every party at work aboard, with its men, where
 * they came from and the time left, as the first lieutenant knows it. The damage report, the question "what work
 * is in hand?", "fish the mainmast" while they are at it, and `status` all read it here.
 *
 * - **Jobs** are the work parties (parties.ts) with their work: a mast fished and the leak fothered (repairs.ts),
 *   hands lent the boatswain and the sailmaker, the pumps (water.ts), a sail bent (spares.ts), the spare
 *   topsails got up or struck below, and the wreck cleared (wreck.ts). The boatswain's mates at the rigging and
 *   the sailmaker at his bench are work in hand too, with or without hands lent them.
 * - **The time left** is each job's own: a fishing or fothering's end, the rigging's pieces at their pace, the
 *   sailmaker's sails, a bend's stages, the wreck's clearing. The pumps and the spares have none.
 * All of it reads the world; nothing is drawn from the RNG.
 */
import { raidWork } from "./raid-ashore.ts";
import { bendLeft } from "../crew/bending.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { aboutWords, NUMBER_WORDS, numberWords } from "../core/words.ts";
import { toKnots } from "../core/units.ts";
import { sectionName } from "../ship/ship.ts";
import { partyMen, partyOf, type Party } from "./parties.ts";
import type { AskJob } from "./directive.ts";
import { FISH_MEN, FISH_S, rigFactor, sailFactor, sailmakerQueue } from "./repairs.ts";
import { rigWorkSeconds } from "./rig-work.ts";
import { wrecksOf } from "./wreck.ts";
import type { Vessel, World } from "./world.ts";

/** A job asked about: a mast (a section, or any), the leak, the rigging, the sails, the pumps. */
export type WorkJob = AskJob;

export type JobKind = "fish" | "fother" | "rigging" | "sails" | "pumps" | "bend" | "rouse" | "strike" | "wreck";

export interface Job {
  /** The party's id ("fish:main-lower", "pumps"), or the officer's own work with nobody lent ("rigging", "sails"). */
  id: string;
  kind: JobKind;
  section?: string;
  sail?: string;
  mast?: string;
  /** The men lent, by where they came from (the party's `from`); none for an officer's own people. */
  from: Record<string, number>;
  men: number;
  /** Seconds until it is done, where it has an end. */
  left?: number;
}

const sailName = (id: string) => id.replace(/-/g, " ");

/** The rigging's pieces still to knot, at the boatswain's pace with any hands lent him: the braces and the stays go on together. */
function riggingLeft(world: World, v: Vessel): number | undefined {
  const r = v.rulings;
  if (!r) return undefined;
  const windKn = toKnots(world.wind.meanSpeed), f = rigFactor(v);
  const queue = (items: { done: number }[], kind: "brace" | "stay") => {
    if (!items.length) return 0;
    const first = items[0]!.done > 0 ? Math.max(0, items[0]!.done - world.t) : rigWorkSeconds(v, kind, windKn, f);
    return first + (items.length - 1) * rigWorkSeconds(v, kind, windKn, f);
  };
  const left = Math.max(queue(r.cut, "brace"), queue(r.stays ?? [], "stay"));
  return left > 0 ? left : undefined;
}

/** Every job in hand aboard her, in the order it was begun (the repairs ordered first, then the rest). */
export function jobsInHand(world: World, v: Vessel): Job[] {
  const out: Job[] = [];
  const of = (p: Party | undefined) => ({ from: { ...(p?.from ?? {}) }, men: partyMen(p) });
  for (const w of v.repairs?.work ?? []) {
    const p = partyOf(v, w.id);
    if (w.id === "fother") out.push({ id: w.id, kind: "fother", ...of(p), left: w.done - world.t });
    else if (w.section) out.push({ id: w.id, kind: "fish", section: w.section, ...of(p), left: w.done - world.t });
  }
  const rigging = (v.rulings?.cut.length ?? 0) + (v.rulings?.stays?.length ?? 0);
  if (rigging) out.push({ id: "rigging", kind: "rigging", ...of(partyOf(v, "rigging")), ...(riggingLeft(world, v) !== undefined ? { left: riggingLeft(world, v)! } : {}) });
  const queue = sailmakerQueue(v);
  if (queue.length) out.push({ id: "sails", kind: "sails", sail: queue[0]!.sail, ...of(partyOf(v, "sails")), left: queue.reduce((n, x) => n + x.left, 0) / sailFactor(v) });
  const pumps = partyOf(v, "pumps");
  if (partyMen(pumps)) out.push({ id: "pumps", kind: "pumps", ...of(pumps) });
  for (const p of v.parties ?? []) {
    if (!partyMen(p)) continue;
    if (p.id.startsWith("bend:")) {
      const sail = p.id.slice(5), job = v.crew.bending?.jobs.find((j) => j.sail === sail);
      out.push({ id: p.id, kind: "bend", sail, ...of(p), ...(job ? { left: bendLeft(job) } : {}) });
    } else if (p.id === "rouse-spares" || p.id === "strike-spares") {
      out.push({ id: p.id, kind: p.id === "rouse-spares" ? "rouse" : "strike", ...of(p) });
    } else if (p.id.startsWith("wreck:")) {
      const w = wrecksOf(v).find((x) => `wreck:${x.id}` === p.id);
      out.push({ id: p.id, kind: "wreck", ...(w ? { mast: w.mast, left: w.clearAt - world.t } : {}), ...of(p) });
    }
  }
  return out;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const menWords = (n: number) => `${NUMBER_WORDS[n] ?? numberWords(n)} ${n === 1 ? "man" : "men"}`;

/**
 * The sections of one mast as the carpenter knows them (T61): the one his crew is fishing, with its men and time
 * left; whether any is fished and any still wants it; and whether, fished, she may carry sail above the topsail on
 * it again (judgement.ts, spareWounded: a wounded mast not yet fished carries none).
 */
export function mastWork(world: World, v: Vessel, sections: string[]): { fishing?: { section: string; men: number; left: number }; fished: boolean; wanting: boolean; bearsMore: boolean } {
  const fished = v.repairs?.fished ?? [];
  const work = (v.repairs?.work ?? []).find((w) => w.section && sections.includes(w.section));
  const fishing = work ? { section: work.section!, men: partyMen(partyOf(v, work.id)), left: work.done - world.t } : undefined;
  const wanting = !sections.length || sections.some((id) => !fished.includes(id) && id !== work?.section);
  const masts = new Set(sections.map((id) => v.cls.sections.find((x) => x.id === id)?.mast));
  const bearsMore = v.cls.sails.some((s) => masts.has(s.mast) && (s.studding || (v.cls.sections.find((x) => x.id === s.section)?.level ?? 0) >= 2));
  return { ...(fishing ? { fishing } : {}), fished: sections.some((id) => fished.includes(id)), wanting, bearsMore };
}

/** Where a party's men came from: "of the hands to spare", "eight of the hands to spare and four from the after guns' crews". */
export function fromWords(v: Vessel, from: Record<string, number>): string {
  const kinds = new Map(billFor(v.cls).groups.map((g) => [g.id, g.kind]));
  const by: Record<string, number> = {};
  for (const [g, n] of Object.entries(from)) {
    if (!n) continue;
    const k = g === "surplus" ? "spare" : g === "watch" ? "watch" : kinds.get(g) === "gun-crew" ? "guns" : "trimmers";
    by[k] = (by[k] ?? 0) + n;
  }
  const PHRASE: Record<string, string> = { spare: "of the hands to spare", guns: "from the after guns' crews", trimmers: "from the sail trimmers", watch: "of the watch" };
  const parts = Object.entries(by);
  if (parts.length === 1) return PHRASE[parts[0]![0]]!;
  const each = parts.map(([k, n]) => `${numberWords(n)} ${PHRASE[k]!.replace(/^of /, "of ")}`);
  return `${each.slice(0, -1).join(", ")} and ${each.at(-1)}`;
}

/** What the job is, as the men are doing it: "fishing the mainmast", "at the pumps". */
function doingWords(j: Job): string {
  switch (j.kind) {
    case "fish": return `fishing the ${sectionName(j.section!)}`;
    case "fother": return "fothering a sail over the leak";
    case "rigging": return "knotting the rigging";
    case "sails": return `mending the ${sailName(j.sail!)}`;
    case "pumps": return "at the pumps";
    case "bend": return `bending a new ${sailName(j.sail!)}`;
    case "rouse": return "getting the spare topsails up";
    case "strike": return "striking the spare topsails below";
    case "wreck": return `clearing away the wreck${j.mast ? ` of the ${j.mast}mast` : ""}`;
  }
}

/** One job as the first lieutenant tells it, without its full stop: "Twelve men are fishing the mainmast with the carpenter's crew, of the hands to spare: about twenty minutes more". */
function jobSentence(v: Vessel, j: Job, sir: boolean): string {
  const left = j.left !== undefined ? `: ${aboutWords(j.left)} more` : "";
  const end = sir ? ", sir" : "";
  // The officers' own people at their work, with nobody lent them.
  if (!j.men && j.kind === "rigging") return `The boatswain's mates are knotting the rigging${left}${end}`;
  if (!j.men && j.kind === "sails") return `The sailmaker is mending the ${sailName(j.sail!)}${left}${end}`;
  // Its men sent back to the guns (T96 item 4): it stands till it is ordered again.
  if (!j.men && (j.kind === "fish" || j.kind === "fother")) return `${cap(doingWords(j))} stands${end}: its men are at the guns, ${aboutWords(j.left ?? 0)} of it still to do`;
  const with_ = j.kind === "fish" ? " with the carpenter's crew" : "";
  const doing = j.kind === "rigging" ? "helping the boatswain's mates at the rigging" : j.kind === "sails" ? `helping the sailmaker with the ${sailName(j.sail!)}` : doingWords(j);
  return `${cap(menWords(j.men))} ${j.men === 1 ? "is" : "are"} ${doing}${with_}, ${fromWords(v, j.from)}${left}${end}`;
}

/** Whether a job answers the one asked about. */
function answers(j: Job, ask: WorkJob): boolean {
  switch (ask.what) {
    case "mast": return j.kind === "fish" && (!ask.section || j.section === ask.section);
    case "leak": return j.kind === "fother";
    case "rigging": return j.kind === "rigging";
    case "sails": return j.kind === "sails" || j.kind === "bend";
    case "pumps": return j.kind === "pumps";
  }
}

/** The job asked about when nobody is at it: why not, and what it would take. */
function notInHand(v: Vessel, ask: WorkJob): string {
  if (ask.what === "mast") {
    const fished = v.repairs?.fished ?? [];
    if (ask.section) {
      const name = sectionName(ask.section);
      if (fished.includes(ask.section)) return `The ${name} is fished, sir.`;
      if (v.ship.wounded?.[ask.section] === undefined) return `The ${name} is sound, sir: there's nothing to fish.`;
      const s = (v.cls.sections.find((x) => x.id === ask.section)?.level ?? 0) === 0 ? FISH_S.lower : FISH_S.top;
      return `Nobody is fishing the ${name}, sir: it wants fishing, and ${numberWords(FISH_MEN)} men would do it in ${aboutWords(s).replace(/^about /, "")}.`;
    }
    const wanting = Object.keys(v.ship.wounded ?? {}).filter((id) => !fished.includes(id));
    if (!wanting.length) return fished.length ? `The ${fished.map(sectionName).join(" and the ")} ${fished.length === 1 ? "is" : "are"} fished, sir.` : "The masts are sound, sir: there's nothing to fish.";
    return `Nobody is fishing the masts, sir: the ${wanting.map(sectionName).join(" and the ")} ${wanting.length === 1 ? "wants" : "want"} fishing.`;
  }
  if (ask.what === "leak") return "Nobody is fothering the leak, sir.";
  if (ask.what === "rigging") return "The rigging's all sound, sir.";
  if (ask.what === "sails") return "The sailmaker has no sail in hand, sir.";
  return "Nobody is at the pumps, sir.";
}

/**
 * "What work is in hand?", "is a crew fishing the mainmast?", "how long until the mainmast is fished?": the first
 * lieutenant's answer, every job in hand with its men, where they came from and the time left; the job asked
 * about first, or why nobody is at it.
 */
export function workAnswer(world: World, v: Vessel, ask?: WorkJob): string {
  const jobs = jobsInHand(world, v);
  const first = ask ? jobs.filter((j) => answers(j, ask)) : [];
  const rest = jobs.filter((j) => !first.includes(j));
  const said: string[] = [];
  const raid = raidWork(world);
  if (raid) said.push(raid);
  if (ask && !first.length) said.push(notInHand(v, ask));
  [...first, ...rest].forEach((j, i) => said.push(`${jobSentence(v, j, i === 0 && !said.length)}.`));
  return said.length ? said.join(" ") : "There's no work in hand, sir: every man is at his station.";
}

/** For `status`: "Work: twelve men fishing the mainmast, twenty minutes more; eight men at the pumps." Null with no party at work. */
export function workStatus(world: World, v: Vessel): string | null {
  const jobs = jobsInHand(world, v).filter((j) => j.men > 0);
  if (!jobs.length) return null;
  const one = (j: Job) => {
    const doing = j.kind === "rigging" ? "at the rigging" : j.kind === "sails" ? "helping the sailmaker" : doingWords(j);
    return `${menWords(j.men)} ${doing}${j.left !== undefined ? `, ${aboutWords(j.left).replace(/^about /, "")} more` : ""}`;
  };
  return `Work: ${jobs.map(one).join("; ")}.`;
}
