/** How the talk with Sir Edmund moves (docs/design/the-admirals-cabin.md): his opinion of the captain, his patience, and what he will give. Pure; the trial page's own. */
import { LAST, MOMENTS, ORDERS, REPLIES, type Act, type Look, type Saying, type Temper, type Way } from "./words.ts";

export type { Act, Way } from "./words.ts";
type Stage = keyof typeof MOMENTS | "orders";
export type Gift = "marines" | "yard" | "regard";
export type End = "well" | "sent" | "want";
export interface Talk {
  way: Way; opinion: number; patience: number; stage: Stage; passed: Stage[]; gifts: Gift[]; offered: readonly Saying[];
  /** What was made of Mr Ashby: named to the flagship, put forward for his step, or kept back a year. */
  ashby?: "offer" | "step" | "year";
  reply?: { words: string; look: Look }; short?: boolean; owned?: boolean;
}
export interface Frame { /** Everything told and said, in its order; the first `answer` of them are his answer to what was said last. */ lines: string[]; answer: number; look: Look; /** And when he has said it. */ then: Look; /** How he looked as he answered, before he went on. */ first?: Look; told: string[]; said: string[]; choices: string[]; end?: End }

const FROM: Record<Way["day"], number> = { notable: 2, creditable: 1, none: 0, lost: 0, poor: -1, false: -3 };
/** What each thing said does to his opinion, and takes of his patience. */
const DOES: Record<Act, [number, number]> = {
  waits: [0, 0], speaks: [0, 1], sits: [-1, 0], owns: [1, 1], reasons: [0, 1], excuses: [-1, 2], credits: [1, 1], forward: [0, 1], holds: [0, 1],
  little: [0, 1], curious: [0, 2], ship: [1, 1], yard: [0, 1], himself: [-1, 1], nothing: [1, 1], boasts: [-1, 2],
};
const ASHBY: Partial<Record<Act, Talk["ashby"]>> = { credits: "offer", forward: "step", holds: "year" };
const temper = (t: Talk): Temper => (t.opinion >= 1 ? "well" : t.opinion === 0 ? "civil" : "displeased");
const order = (w: Way): Stage[] => ["page", "letter", ...(w.ashby && !["none", "lost", "false"].includes(w.day) ? (["ashby"] as const) : []), "service", "wants", "orders"];

export function begin(way: Way): Talk {
  return { way, opinion: FROM[way.day], patience: 5, stage: "page", passed: ["page"], gifts: [], offered: MOMENTS.page(way).says };
}

/** He says the nth of what he is offered. */
export function say(t: Talk, n: number): Talk {
  const act = t.offered[n - 1]?.act;
  if (!act) return t;
  const how = temper(t), [better, costs] = DOES[act], gifts = [...t.gifts];
  // What he gives is by what he thought of the captain when he was asked; and no more than two things.
  const give = (g: Gift): void => { if (how !== "displeased" && gifts.length < 2 && !gifts.includes(g)) gifts.push(g); };
  if (act === "ship") give("marines");
  if (act === "yard" || (act === "nothing" && how === "well")) give("yard");
  // To ask is well enough in a captain he thinks something of; one he does not is no better for having asked. Nor is a fault owned twice worth more than once.
  const moved = (better > 0 && how === "displeased" && act !== "owns" && act !== "credits") || (act === "owns" && t.owned) ? 0 : better;
  const opinion = Math.max(-3, Math.min(3, t.opinion + moved)), patience = t.patience - costs, all = order(t.way), next = all[all.indexOf(t.stage) + 1]!, short = patience <= 0 && next !== "orders", stage = short ? "orders" : next;
  if (stage === "orders" && opinion >= 3 && gifts.length < 2) gifts.push("regard");
  return { ...t, opinion, patience, gifts, stage, short, owned: t.owned || act === "owns", ashby: ASHBY[act] ?? t.ashby, passed: [...t.passed, stage], reply: REPLIES[act][how], offered: stage === "orders" ? [] : MOMENTS[stage](t.way).says };
}

export function endOf(t: Talk): End { return t.opinion >= 2 && t.gifts.length ? "well" : t.opinion <= -1 && !t.gifts.length ? "want" : "sent"; }

export function frameOf(t: Talk): Frame {
  const orders = t.stage === "orders", m = orders ? null : MOMENTS[t.stage as keyof typeof MOMENTS](t.way), end = orders ? endOf(t) : undefined;
  const lines = [...(t.reply ? [t.reply.words] : []), ...(m ? m.lines : [...ORDERS(!!t.short), LAST[end === "want" && t.way.day === "false" ? "kept" : end!]])], spoken = (s: string) => s.includes("\"");
  return { lines, answer: t.reply ? 1 : 0, look: m ? m.look : "up", then: m ? m.then ?? m.look : "bent", ...(t.reply ? { first: t.reply.look } : {}), told: lines.filter((s) => !spoken(s)), said: lines.filter(spoken), choices: t.offered.map((s) => s.words), ...(end ? { end } : {}) };
}
