/**
 * Promises (T214, E5): what the captain has given his word for. A promise is an event in the career's log, "promised": to whom it is owed (`who`), what, and by when. What became of it is another,
 * "promise-kept" or "promise-broken", which points back at the first (`of`). It is judged by a rule, from what the log says was done, at the end of the scene or the mission that settles it; and
 * until then it is owed. A man told of neither end does not know of it. Nothing here is shown to the player but what Sir Edmund writes of his marines (plot-hooks.md, H3).
 */
import { numberWords } from "../core/words.ts";
import { FLAGSHIP } from "./calendar.ts";
import type { Career } from "./career.ts";
import { happened, moveRegard, tell, type CareerEvent, type Facts } from "./career-log.ts";
import { LENT_MARINES } from "./interlude.ts";
import type { StepId } from "./missions.ts";

/** His word to Sir Edmund for the flag lieutenant's place; a sloop asked for; the letter put right with Sir Edmund, to his face; the flagship's marines brought back. */
export type Promised = "recommendation" | "sloop" | "amends" | "marines";
export interface Promise { to: string; what: Promised }

/** A sergeant's party: a sergeant, a corporal and ten privates (ESTIMATE). */
export const MARINES_LENT = 12;
/** The marines lost that cost the admiral who lent them one of his regard (ESTIMATE), at most two. So many lost, and his word to bring them back is broken (the smallest rule that agrees with it: ESTIMATE). */
const MARINES_PER_REGARD = 6;
export const marinesCost = (lost: number): number => Math.min(2, Math.floor(lost / MARINES_PER_REGARD));

interface Settled { kept: boolean; facts?: Facts; /** Who tells the man it was owed to how it came out; nobody, and he does not know. */ by?: string; cost?: number; /** Whom the captain told, in keeping it, that he had given his word. */ toldTo?: string }
/** By when each is owed, what is known of it when it is made, and how it stands when a step is over: kept, broken, or not yet settled. */
const RULES: Record<Promised, { by: StepId | null; facts?: Facts; settled(c: Career, promise: CareerEvent, step: StepId): Settled | null }> = {
  recommendation: {
    by: "flagship",
    settled: (c, _p, step) => (step !== "flagship" ? null : saidOfAshby(c, "recommends", "vouches", "belated") ? { kept: true, by: "carrow", ...(saidOfAshby(c, "vouches") ? { toldTo: "carrow" } : {}) } : { kept: false }),
  },
  // With no day named it is never late. He is as good as his word when he tells Sir Edmund that the man is fit for one.
  sloop: { by: null, settled: (c, _p, step) => (step === "flagship" && saidOfAshby(c, "forward") ? { kept: true } : null) },
  // Sir Edmund lets Mr Ashby hear of it, as he says that he will.
  amends: { by: "flagship", settled: (c, _p, step) => (step !== "flagship" ? null : saidOfAshby(c, "amends") ? { kept: true, by: "carrow" } : { kept: false }) },
  marines: {
    by: "a-particular-service", facts: { lent: MARINES_LENT },
    settled(c, _p, step) {
      if (step !== "a-particular-service") return null;
      const back = marinesLeft(c), cost = marinesCost(MARINES_LENT - back);
      return { kept: !cost, facts: { lent: MARINES_LENT, back }, by: "others", cost };
    },
  },
};
const saidOfAshby = (c: Career, ...acts: string[]): boolean => c.log.events.some((e) => e.kind === "said" && e.when === "flagship" && e.choice?.moment === "ashby" && acts.includes(String(e.facts?.act)));

/** A promise made, written into the career given, which is changed; he to whom it is made was there. */
export function promise(c: Career, { to, what }: Promise, when: string): void {
  const { by, facts } = RULES[what];
  tell(c, happened(c, { when, kind: "promised", who: [to], facts: { what, by: by ?? "no day named", ...facts } }), to, "saw");
}

/** The last promise of this kind that he made; and how it came out, if it has. */
export const promised = (c: Pick<Career, "log">, what: Promised): CareerEvent | undefined => c.log.events.filter((e) => e.kind === "promised" && e.facts?.what === what).at(-1);
const outcomeOf = (c: Career, p: CareerEvent): CareerEvent | undefined => c.log.events.find((e) => e.of === p.id && (e.kind === "promise-kept" || e.kind === "promise-broken"));
/** Every promise not yet kept or broken. */
export const owed = (c: Career): CareerEvent[] => c.log.events.filter((e) => e.kind === "promised" && !outcomeOf(c, e));

/** The raids in which men were lost since the marines came aboard: since he promised them back, or, in a career from before there were promises, all of them. */
const raidsSince = (c: Pick<Career, "log">): CareerEvent[] => { const p = promised(c, "marines"); return c.log.events.slice(p ? c.log.events.indexOf(p) : 0).filter((e) => e.kind === "men-lost-ashore"); };
/** How many of the lent marines are still with her, neither killed nor left on shore, their sergeant counted; none, if none were lent. */
export function marinesLeft(c: Pick<Career, "fittings"> & Partial<Pick<Career, "log">>): number {
  if (!c.fittings.includes(LENT_MARINES)) return 0;
  return Math.max(0, MARINES_LENT - (c.log ? raidsSince({ log: c.log }) : []).reduce((n, e) => n + Number(e.facts?.marines ?? 0) + (e.who?.includes("sergeant") ? 1 : 0), 0));
}
/** Whether their sergeant is lost. */
export const sergeantLost = (c: Pick<Career, "log">): boolean => raidsSince(c).some((e) => e.who?.includes("sergeant"));

/** A step of the career over: what he had promised and this settles, kept or broken, in the career given, which is changed. */
export function settlePromises(c: Career, step: StepId): void {
  for (const p of owed(c)) {
    const what = p.facts!.what as Promised, s = RULES[what].settled(c, p, step), to = p.who![0]!;
    if (!s) continue;
    const id = happened(c, { when: step, kind: s.kept ? "promise-kept" : "promise-broken", of: p.id, who: [to], facts: { what, ...s.facts } });
    if (s.by) tell(c, id, to, "heard", { by: s.by });
    if (s.toldTo) tell(c, p.id, s.toldTo, "told", { by: "captain" });
    if (s.cost) moveRegard(c, to, -s.cost, id, "heard");
  }
}

/** What Sir Edmund writes of the marines that he lent, once the service is over (plot-hooks.md, H3): he asks for them, and knows how many there are. Nothing, if he lent none. */
export function asksForMarines(c: Career): string {
  const p = promised(c, "marines"), end = p && outcomeOf(c, p);
  if (!end) return "";
  const lent = Number(end.facts!.lent), back = Number(end.facts!.back), home = `aboard the ${FLAGSHIP} when you are next at Plymouth`;
  if (back === lent) return ` You have ${numberWords(lent)} marines of mine still, and I hear that you will bring back every one of them. They are to come ${home}.`;
  const had = ` You had ${numberWords(lent)} marines of me, and I hear that there ${back === 1 ? "is one" : back ? `are ${numberWords(back)}` : "is not one"} of them to come back.`;
  if (end.kind === "promise-kept") return `${had} Send them ${home}, and send me the ${lent - back === 1 ? "name of the other" : "names of the others"}.`;
  return `${had} I do not say that it could have been helped. But I lent them to be brought back, and it is I who must tell their captain.`;
}
