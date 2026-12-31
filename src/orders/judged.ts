/**
 * The officers' choices that may be judged and not only ruled (docs/design/orders-as-aims.md, A7; T247): the places where two of
 * their rules pull apart, or where a matter may or may not be worth the captain's time. At each the coded rule has its answer. A
 * judge (Jev, `src/command/officer-mind.ts`) may be asked for his, which is drawn from the probabilities he gives.
 *
 * - **`gun`**: our signal to a boat has flown unread, and a gun would serve. Fire it, or ask the captain first?
 * - **`lantern`**: it has grown too dark for flags, and the service is a quiet one. Show the boat a light, or say what stands in the way?
 * - **`raise`**: an officer's matter about the boats, the signals or the sail has come due. Speak of it now, or leave it?
 * - **`first`**: two officers have a matter due at the same moment. Which speaks?
 *
 * **`World.judging` is absent unless the option is on**, and then every choice is the coded rule's and nothing here is kept. In
 * `note` mode the game goes by the coded rules, and each choice is written down as it comes, with its facts: the corpus is made so.
 * In `ask` mode a choice is raised and the officer holds his tongue for the one step; the clock stands still until the answer
 * has come (`src/cli/officer-desk.ts`), and a choice nobody has answered by the next step is the coded rule's.
 *
 * **What is settled is not asked.** The user's rule stands that nothing is done under a quiet order that is heard from far off,
 * and danger to the ship is always spoken of first. The corpus asks about these too, for the report; the game does not.
 *
 * The draws are made with dice of the officers' own, so that judging moves nothing else's chance.
 */
import * as Maths from "../core/maths.ts";
import { Rng, type RngState } from "../core/rng.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { boatName, boatVessel } from "./boats.ts";
import { lightNow, shipSees, vesselTarget } from "./clarity.ts";
import { specOf, type FindingKind, type Nature, type OfficerRole } from "./findings.ts";
import { ANCHORS, type KeptAim } from "./kept.ts";
import { knownRoused, quietWhy, type QuietWhy } from "./loudness.ts";
import { comingBackNow, unansweredTo } from "./seeing-done.ts";
import type { OrderSpec } from "./types.ts";
import { lightsShow } from "../weather/light.ts";
import { ours, type World } from "./world.ts";

export type Choice = "gun" | "lantern" | "raise" | "first";
export const CHOICES: readonly Choice[] = ["gun", "lantern", "raise", "first"];

/** A matter an officer has for the captain, as he would put it. */
export interface MatterFacts { role: OfficerRole; kind: FindingKind; nature: Nature; facts: Record<string, string>; proposal: OrderSpec | null; /** In his words (present/judged-words.ts, `sayMatters`). */ said?: string }

/** How an order in hand stands, so far as it is known aboard. `unseen`: she is out of our sight, and nobody can say. */
export type Standing = "unanswered" | "coming-to-read" | "about-it" | "coming" | "standing-by" | "no-nearer" | "unseen" | "cable-bending" | "launch-awaited" | "turning-her";

/** What the officer knows as he chooses. Nothing in it is what only the game knows: a boat out of sight has no distance, an alarm nobody aboard has seen or heard is not told. */
export interface JudgedFacts {
  aims: { want: Exclude<KeptAim["want"], "on-the-line">; name: string; owner: OfficerRole; ago: number; own?: true; stands: Standing; /** Seconds since she was last seen to gain on us. */ still?: number }[];
  /** Why the order or the service is a quiet one; null, a loud one. */
  quiet: QuietWhy | null;
  /** The enemy has the alarm, and our people know it. */
  roused: boolean;
  dark: boolean;
  boat?: { name: string; seen: boolean; /** Metres, only of a boat in sight. */ range?: number };
  /** What has been tried with the signal now flying, and how long since (s). */
  tried?: { means: "flags" | "lantern" | "gun"; ago: number }[];
  /** The captain's last order for the helm or the sails, and how long since (s). */
  last?: { spec: OrderSpec; ago: number };
  /** The last question he did not say yes to. */
  refused?: { kind: FindingKind; ago: number };
  way: number;
  hoveTo: boolean;
  /** The matter in question; for `first`, the two. `again`: he was told of it before, so long ago (s), and did not take it up. */
  matters?: MatterFacts[];
  again?: number;
}

export interface Judgement {
  id: number;
  key: string;
  choice: Choice;
  options: string[];
  coded: string;
  /** Settled by a rule of the user's, or for the ship's safety: never asked in play. */
  settled?: true;
  facts: JudgedFacts;
  raised: number;
}
/** An answer: a weight for each option; none, and the coded rule decides. */
export interface JudgedAnswer { probs: Record<string, number>; by: "jev" | "rules"; ms?: number }

export interface Judging {
  mode: "note" | "ask";
  next: number;
  dice: RngState;
  open: (Judgement & { answer?: JudgedAnswer })[];
  /** What was settled for each choice, and until when it stands (s). */
  settled: Record<string, { pick: string; until: number }>;
  /** Every choice made: in `note` mode the corpus, in `ask` mode what was answered. */
  made: (Judgement & { pick: string; by: "jev" | "rules"; ms?: number })[];
  refused?: { kind: FindingKind; at: number };
}

/** A choice stands so long, and is then judged again if it is still to be made (s). ESTIMATE. */
export const STANDS = 300;
/** A matter he was told no about may be judged worth saying again after this long (s), short of the coded rule's own wait. ESTIMATE. */
export const AGAIN_AFTER = 300;

export function startJudging(world: World, mode: Judging["mode"], seed = 1): Judging {
  return (world.judging = { mode, next: 0, dice: new Rng((seed ^ 0x6a657631) >>> 0).getState(), open: [], settled: {}, made: [] });
}

export interface Asked { choice: Choice; /** What it is about, so that one matter is judged once. */ about: string; options: string[]; coded: string; settled?: boolean; boat?: string; matters?: MatterFacts[]; again?: number; /** It stands for good. */ once?: true }

const keyOf = (q: Pick<Asked, "choice" | "about">): string => `${q.choice}|${q.about}`;

/** The choice made, by the coded rule or by a judge; null while a judge is being asked (the officer does nothing this step). */
export function judge(world: World, q: Asked): string | null {
  const j = world.judging;
  if (!j || world.forecast) return q.coded;
  const key = keyOf(q), had = j.settled[key];
  const stands = q.once ? Infinity : world.t + STANDS;
  const raised = (): Judgement => ({ id: ++j.next, key, choice: q.choice, options: q.options, coded: q.coded, ...(q.settled ? { settled: true as const } : {}), facts: factsFor(world, q), raised: world.t });
  if (j.mode === "note") {
    if (!had) { j.settled[key] = { pick: q.coded, until: Infinity }; j.made.push({ ...raised(), pick: q.coded, by: "rules" }); }
    return q.coded;
  }
  if (q.settled) return q.coded;
  if (had && world.t < had.until && q.options.includes(had.pick)) return had.pick;
  j.open = j.open.filter((o) => o.key === key || o.raised >= world.t); // one nobody came back for: the occasion has gone by
  const open = j.open.find((o) => o.key === key);
  if (!open) { j.open.push(raised()); return null; }
  if (!open.answer && world.t <= open.raised) return null;
  j.open = j.open.filter((o) => o !== open);
  const weights = q.options.map((o) => Math.max(0, open.answer?.probs[o] ?? 0));
  let pick = q.coded, by: "jev" | "rules" = "rules";
  if (open.answer?.by === "jev" && weights.some((w) => w > 0)) {
    const dice = Rng.fromState(j.dice);
    pick = q.options[dice.weighted(weights)]!;
    j.dice = dice.getState();
    by = "jev";
  }
  j.settled[key] = { pick, until: stands };
  const { answer, ...asked } = open;
  j.made.push({ ...asked, pick, by, ...(answer?.ms !== undefined ? { ms: answer.ms } : {}) });
  return pick;
}

/** What was settled of a choice, if a judge has settled it and it still stands. */
export function judgedPick(world: World, choice: Choice, about: string): string | undefined {
  const j = world.judging, had = j?.mode === "ask" ? j.settled[keyOf({ choice, about })] : undefined;
  return had && world.t < had.until ? had.pick : undefined;
}

/** The choices raised and not yet answered, for a judge to answer. */
export const openJudgements = (world: World): Judgement[] => (world.judging?.open ?? []).filter((o) => !o.answer);

/** Put an answer on a choice still open. False if it is open no longer. */
export function answerJudgement(world: World, id: number, answer: JudgedAnswer): boolean {
  const o = world.judging?.open.find((x) => x.id === id);
  if (!o || o.answer) return false;
  o.answer = answer;
  return true;
}

/** What the officers know of things now, for one choice. */
function factsFor(world: World, q: Asked): JudgedFacts {
  const me = ours(world), t = world.t;
  const seen = (id: string): boolean => { const v = boatVessel(world, id); return !!v && shipSees(world, me, vesselTarget(v)); };
  const aims: JudgedFacts["aims"] = (world.kept ?? []).flatMap((a): JudgedFacts["aims"] => {
    if (a.want === "on-the-line") return []; // the ship's own, and none of a boat's or an anchor's
    const of = { want: a.want, name: a.want === "weigh" ? "anchor" : a.about === ANCHORS ? String(a.anchor) : boatName(me.cls, a.about), owner: a.owner, ago: t - a.at, ...(a.own ? { own: true as const } : {}) };
    if (a.about === ANCHORS) return [{ ...of, stands: a.want === "weigh" ? ("turning-her" as const) : a.want === "lay-out" ? ("launch-awaited" as const) : ("cable-bending" as const) }];
    if (unansweredTo(world, a.about)) return [{ ...of, stands: "unanswered" as const }];
    if (!seen(a.about)) return [{ ...of, stands: "unseen" as const }];
    if (boatOfficerOf(boatVessel(world, a.about))?.toRead !== undefined) return [{ ...of, stands: "coming-to-read" as const }];
    if (a.want === "told") return [{ ...of, stands: "about-it" as const }];
    const now = comingBackNow(world, a.about);
    return [{ ...of, stands: ({ moving: "coming", "standing-by": "standing-by", stuck: "no-nearer", unseen: "unseen" } as const)[now.state], ...(now.state === "stuck" ? { still: t - now.since } : {}) }];
  });
  const out: JudgedFacts = {
    aims, quiet: quietWhy(world, q.boat ? world.kept?.find((a) => a.about === q.boat) : undefined), roused: knownRoused(world), dark: lightsShow(lightNow(world)),
    way: Math.abs(me.ship.u), hoveTo: me.crew.manoeuvre?.kind === "heave-to",
  };
  const boat = q.boat ? boatVessel(world, q.boat) : undefined;
  if (boat) {
    const inView = seen(boat.id);
    out.boat = { name: boatName(me.cls, boat.id), seen: inView, ...(inView ? { range: Math.round(Maths.hypot(boat.ship.x - me.ship.x, boat.ship.y - me.ship.y)) } : {}) };
    const h = unansweredTo(world, boat.id);
    if (h) out.tried = [{ means: "flags", ago: t - h.up }, ...(h.lantern ? [{ means: "lantern" as const, ago: t - h.up }] : []), ...(h.gun !== undefined ? [{ means: "gun" as const, ago: t - h.gun }] : [])];
  }
  const helm = world.officers.lieutenant.helm, sail = me.sailOrder;
  const last = [helm && { spec: helm.spec, at: helm.at }, sail && { spec: sail.spec, at: sail.issuedAt }].filter((x) => !!x).sort((a, b) => b.at - a.at)[0];
  if (last) out.last = { spec: structuredClone(last.spec), ago: t - last.at };
  const no = world.judging!.refused;
  if (no) out.refused = { kind: no.kind, ago: t - no.at };
  if (q.matters) out.matters = structuredClone(q.matters);
  if (q.again !== undefined) out.again = q.again;
  return out;
}

/** The matters worth a judge's time: the boats, our signals and the sail, where nothing is in danger and nothing is being harmed. */
const RAISED_ABOUT: ReadonlySet<string> = new Set(["boats", "signals", "sail", "handling", "convoy"]);
export const judgedKind = (kind: FindingKind): boolean => { const s = specOf(kind); return (s.nature === "objective" || s.nature === "opportunity") && RAISED_ABOUT.has(s.about); };

/** A finding, as officers.ts has it when it has come due: its matter, how often he has raised it, and when last. */
export interface Due extends MatterFacts { matter: string; raises: number; at?: number; /** He may say it only the once, whatever anybody judges. */ onceOnly?: boolean }

const factsOf = ({ role, kind, nature, facts, proposal }: Due): MatterFacts => ({ role, kind, nature, facts, proposal });
/** The boat a matter is about: her id is the last word of it ("coming first-cutter", "first-cutter#3"). */
const boatOf = (world: World, matter: string): string | undefined => world.ships.slice(1).find((v) => boatOfficerOf(v) && matter.split(/[|\s#]/).includes(v.id))?.id;

/**
 * Which matter is spoken of this step, of those due (`due`, the coded rule's order, its first the one it would speak of) and of
 * those the captain has been told of before and did not take up (`again`, which the coded rule leaves). The matter, or null: nothing is said.
 */
export function judgedSpeech(world: World, due: readonly Due[], again: readonly Due[]): string | null {
  const about = (d: Due) => `${d.matter} ${d.raises}`;
  let f = due.find((d) => judgedPick(world, "raise", about(d)) !== "leave");
  const other = f && due.find((d) => d.role !== f!.role && d.proposal && judgedPick(world, "raise", about(d)) !== "leave");
  if (f?.proposal && other) {
    const two = [f, other], boat = boatOf(world, f.matter) ?? boatOf(world, other.matter);
    const pick = judge(world, { choice: "first", about: two.map(about).sort().join(" & "), options: two.map((d) => d.matter), coded: f.matter, settled: two.some((d) => d.nature === "danger"), matters: two.map(factsOf), ...(boat ? { boat } : {}) });
    if (pick === null) return null;
    f = two.find((d) => d.matter === pick)!;
  }
  if (f && !judgedKind(f.kind)) return f.matter;
  // One nobody would raise yet by the coded rule is judged only when there is nothing else to say.
  const x = f ?? again.find((d) => judgedKind(d.kind) && d.at !== undefined && world.t >= d.at + AGAIN_AFTER);
  if (!x) return null;
  const boat = boatOf(world, x.matter);
  const pick = judge(world, { choice: "raise", about: about(x), options: ["speak", "leave"], coded: f ? "speak" : "leave", settled: !f && !!x.onceOnly, matters: [factsOf(x)], ...(boat ? { boat } : {}), ...(x.raises && x.at !== undefined ? { again: world.t - x.at } : {}) });
  return pick === "speak" ? x.matter : null;
}
