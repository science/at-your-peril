/**
 * Plot hooks (T217, docs/design/plot-hooks.md): what the captain does now that comes back later. A hook is a rule, and the career saves nothing for it: what begins
 * it is an event already in the log, and its coming back is written there as another ("found-out"). Where it comes back is drawn from the career's own seed, so
 * that one career always plays out the same. The player is never told that anything waits.
 *
 * The two here are things kept from Sir Edmund. One that he has been told of, by anybody, is not kept, and never comes back.
 */
import { derivedSeed, type Career, type Letter } from "./career.ts";
import { accountsTo, type CareerEvent } from "./career-log.ts";
import { paragraphs } from "./intro.ts";
import type { SceneId } from "./missions.ts";
import type { Beat, Choice, Effect } from "./scenes.ts";

const HE = "carrow";
/** Kept from him: he has an account of it, and every one leaves it out or denies it. */
export const keptFrom = (c: Career, who: string, e: CareerEvent): boolean => { const his = accountsTo(c, who, e.id); return his.length > 0 && his.every((a) => a.how === "leftout" || a.how === "denied"); };
const kept = (c: Career, ...kinds: string[]): CareerEvent[] => kinds.flatMap((k) => c.log.events.filter((e) => e.kind === k && keptFrom(c, HE, e)));

export interface Hook {
  id: string;
  /** The scenes where it may come back, the earliest first; scenes that stand in one another's place are together. It is certain by the last. */
  places: readonly (readonly SceneId[])[];
  /** What begins it: the events it is about, the one that is spoken of first. None, and there is no hook. */
  begins(c: Career): CareerEvent[];
  /** How it is told and answered there. */
  beat(c: Career, about: CareerEvent[], at: SceneId): Beat;
}
export interface Due { hook: Hook; event: CareerEvent; about: CareerEvent[] }

const surname = (c: Career) => c.name.split(" ").at(-1)!, vessel = (e: CareerEvent) => String(e.facts?.vessel ?? "");
/** What he said when Sir Edmund asked him, in his cabin, whether anything ought to be in the letter and was not. */
const toHisFace = (c: Career) => c.log.events.find((e) => e.when === "flagship" && e.kind === "said" && (e.facts?.act === "lies" || e.facts?.act === "hedges"))?.facts?.act;
const letterDenied = (c: Career, e: CareerEvent) => accountsTo(c, HE, e.id)[0]?.how === "denied";
const letter = (c: Career, date: string, words: string): Letter => ({ date, from: "Admiral Sir Edmund Carrow", to: c.name, lines: [words] });
const found = (about: CareerEvent[], by: string, cost: number): Effect => ({ found: { of: about.map((e) => e.id), to: HE, by, cost } });

/** The lesser things, by how soon a man making out a claim would come on them. */
const smallThing: Hook = {
  id: "small-thing", places: [["letters"]],
  begins: (c) => kept(c, "prize-retaken", "escort-not-possessed", "prize-ran").slice(0, 1),
  beat(c, about) {
    const e = about[0]!, v = vessel(e), face = toHisFace(c), lied = face === "lies", more = kept(c, "escort-got-away");
    const claim = ({
      "prize-ran": `he has put down the ${v}, which struck to you on the 18th; and now he is told that she made sail again the same day, and is lying at Roscoff with her cargo still in her`,
      "prize-retaken": `he has put down the ${v}, which you took on the 18th; and now he is told that the French had her back before dark, and that she is lying at Roscoff, with your prize crew in the prison there`,
      "escort-not-possessed": `he has put down the ${v}, which struck to you on the 18th; and he can find nobody who took possession of her, and is told that she has been seen since in Brest road`,
    } as Record<string, string>)[e.kind]!;
    const note = (letterDenied(c, e) ? `Mr Pratt has not found the ${v} where your letter puts her.` : `The ${v} is not in your letter as Mr Pratt has her.`)
      + (lied ? " I asked you whether there was anything, and you told me that it was all there." : face === "hedges" ? " You told me that there was nothing that would alter it. It is a small thing, and I find that it does." : " I had rather not learn my officers' business from a prize agent.");
    const cost = found([e], "pratt", lied ? 2 : 1), keep: Effect = { letter: letter(c, "November 1796", `${note} E. Carrow.`) };
    const own: Choice = more.length
      ? { label: `That you ought to have told him; and that the ${vessel(more[0]!)} got away from you besides.`, reply: paragraphs(`His answer comes by the same boat. "That is two. I am obliged to you for the second, which I did not know. We will say no more of either."`),
          effects: [cost, keep, { account: { of: more.map((x) => x.id), to: HE, how: "owned" } }, { regard: HE, by: 1 }] }
      : { label: "That you ought to have told him, and did not.", reply: paragraphs(`He sends your note back to you with one word written across the corner of it, which is "Quite."`), effects: [cost, keep, { regard: HE, by: 1 }] };
    return {
      title: "Mr Pratt's list", lines: paragraphs(
        `Mr Pratt writes again within the week. In making out his claim ${claim}. He has been to ask Sir Edmund's secretary what he is to put, supposing that Sir Edmund knew of it.`,
        `A note comes from the Cambridge the same evening, in Sir Edmund's own hand. "${note}"`),
      question: "What do you write back?",
      choices: [own,
        { label: "That it went out of your mind, in the press of that day.", reply: paragraphs("He does not answer."), effects: [cost, keep] },
        { label: "Nothing.", reply: paragraphs("You hear no more about it, which is not to say that it is forgotten."), effects: [cost, keep] }],
    };
  },
};

/** The escort that got away. */
const escort: Hook = {
  id: "escort", places: [["dockyard"], ["carrow-answer", "gold-lost"]],
  begins: (c) => kept(c, "escort-got-away"),
  beat(c, about, at) {
    const e = about[0]!, v = vessel(e), face = toHisFace(c), denied = letterDenied(c, e), early = at === "dockyard", printed = c.firstLetter && c.firstLetter.printed !== "not";
    const words = [
      early ? `Sir, the Phaeton fell in with the ${v} off the Isle of Bas on the 26th of October, eight days after you had done with her, and found her in very good order.`
        : `Sir, the Phaeton has sent in the ${v}, which she took last week off the Isle of Bas. Her captain says that he saw you last on the 18th of October, and is surprised that I did not know it.`,
      denied ? "Your letter of that day has it otherwise." : "Your letter of that day does not mention her.",
      face === "lies" ? "I asked you, in this cabin, whether there was anything that ought to be in it, and you told me that it was all there." : face === "hedges" ? "You told me, in this cabin, that there was nothing that would alter it." : "",
      printed ? "It has been printed, and I cannot have that back." : "",
      denied ? "I have put it in a drawer. We neither of us want it taken out." : `I had rather have had it from you, Captain ${surname(c)}.`,
      "E. Carrow.",
    ].filter(Boolean).join(" ");
    const cost = (denied ? 2 : 1) + (face === "lies" && !denied ? 1 : 0);
    const all: Effect[] = [found(about, "phaeton", cost), { letter: letter(c, early ? "November 1796" : "December 1796", words) }];
    if (denied) all.push({ ledger: { who: HE, kind: "grudge", cause: "he has a letter of yours in a drawer, which said what did not happen" } });
    return {
      title: early ? "A letter from the Cambridge" : "The third paper", lines: paragraphs(
        early ? `The day before you are to sail a boat comes off from the Cambridge with a letter, and the midshipman who brings it does not wait for an answer.`
          : `There is a third paper in the packet, folded small and sealed by itself, which the clerk who made up the rest has not seen.`,
        `"${words}"`),
      question: "What do you write back?",
      choices: [
        { label: "That he is right, and that you have no excuse to offer.", reply: paragraphs(`There is an answer, some days after, and it is one line long. "That is the first letter of yours that I have not had to look into."`), effects: [...all, { regard: HE, by: 1 }] },
        { label: "That there were reasons, and what they were.", reply: paragraphs("He does not answer that one."), effects: all },
        { label: "Nothing.", reply: paragraphs("You lock it up by itself, where Mr Kitto will not come on it, and there is nobody aboard whom you can tell."), effects: all },
      ],
    };
  },
};

/** The most pressing last: at most one comes back in a scene, and the first of these that is due is the one. */
export const HOOKS: readonly Hook[] = [smallThing, escort];

/** Where it comes back, by the career's seed: the number of its place, from 0. */
export const comesOutAt = (c: Career, h: Hook): number => (derivedSeed(c.seed ?? 0, 1000 + HOOKS.indexOf(h)) >> 3) % h.places.length;

/** What comes back in this scene, if anything does. */
export function dueAt(c: Career, step: SceneId): Due | null {
  for (const hook of HOOKS) {
    const here = hook.places.findIndex((p) => p.includes(step));
    if (here < 0 || here < comesOutAt(c, hook)) continue;
    const about = hook.begins(c);
    if (about.length) return { hook, event: about[0]!, about };
  }
  return null;
}
/** The page in which it does, for the scene to put in its place. */
export function comesBack(c: Career, step: SceneId): Beat[] { const d = dueAt(c, step); return d ? [d.hook.beat(c, d.about, step)] : []; }

/** Everything that waits in this career, for UAT. */
export const waiting = (c: Career): (Due & { at: number })[] => HOOKS.flatMap((hook) => { const about = hook.begins(c); return about.length ? [{ hook, event: about[0]!, about, at: comesOutAt(c, hook) }] : []; });
