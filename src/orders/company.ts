/**
 * The ship's company aboard (docs/design/the-ships-company-plan.md, K1): her groups' tempers, read from the vessel or
 * par, and told by the first lieutenant in words ("how are the people?"). The model is src/crew/company.ts.
 */
import { companyFor, standingOf, type Company, type Temper } from "../crew/company.ts";
import { brokenShare, joinPlaces, placesOf } from "./nerve.ts";
import { atQuarters } from "./quarters.ts";
import type { Vessel, World } from "./world.ts";

/** Her company: as set on her (the career's spirits, a French crew's draw), or par. Reading it never sets it. */
export function companyOf(v: Vessel): Company {
  return v.company ?? companyFor(v.cls);
}

/** The company's temper on the whole, the mean of its groups' (each part separately). */
export function companyTemper(c: Company): Temper {
  const ts = Object.values(c.groups);
  const mean = (k: keyof Temper) => ts.reduce((n, t) => n + t[k], 0) / Math.max(1, ts.length);
  return { quality: mean("quality"), confidence: mean("confidence"), belief: mean("belief") };
}

/**
 * Why the people feel as they do, in the first lieutenant's words (K5d): the weightiest cause in the treatment ledger
 * when the mission began (exercise/treatment.ts, `told`), "They still talk of the prizes taken off the Breton coast".
 */
export function moodWords(m: { cause: string; by: number }): string {
  const c = toCaptain(m.cause);
  if (c.startsWith("they ")) return `T${c.slice(1)}`;
  // A cause told as what somebody did ("you had the beef condemned") wants its "how"; one named as a thing does not.
  const cause = /^(?:you |Mr \w+ |a man drunk on watch had )/.test(c) ? `how ${c}` : c;
  return m.by > 0 ? `They still talk of ${cause}` : `They have not forgotten ${cause}`;
}

/** The ledger writes of the captain as "he"; said to his face, or in his own papers, it is "you". A cause that is another man's keeps its "he". */
function toCaptain(cause: string): string {
  if (/^Mr /.test(cause)) return cause;
  return cause.replace(/\bhe was\b/g, "you were").replace(/\bhe is\b/g, "you are").replace(/\bhe\b/g, "you").replace(/\bhis\b/g, "your");
}

/** How the first lieutenant stands with the captain (the career's regard), where it is known. Below this he keeps the mood to himself. */
export const KEEPS_IT_BELOW = -2;

/**
 * "How are the people?": the first lieutenant's word of the company, its quality and its belief in the captain, never a
 * number (ships-company.md, decided 4). A first lieutenant who stands ill with the captain says only that they are well
 * enough: the captain hears it late, as the plan has it.
 */
export function peopleAnswer(world: World, o: { regard?: number } = {}, v: Vessel = world.ships[0]!): string[] {
  // At quarters with nerve aboard (K2): how the groups stand, what he sees, the rest holding.
  if (v.nerve && atQuarters(world, v)) return [`First lieutenant: ${atQuartersWords(world, v)}`];
  const t = companyTemper(companyOf(v));
  const q = t.quality;
  const quality = q >= 1 ? "A good company, sir: prime seamen most of them, and they know their work."
    : q <= -1 ? "A raw company, sir: too many landsmen and drafts from the receiving ship, and few prime seamen to leaven them."
    : "A fair company, sir: a good leaven of seamen, and the landsmen coming on.";
  if ((o.regard ?? 0) <= KEEPS_IT_BELOW) return [`First lieutenant: ${quality} They are well enough.`];
  const b = t.belief + t.confidence / 2;
  const mood = b >= 2 ? "They think the world of you, sir. They would follow you anywhere."
    : b >= 1 ? "They think well of you, sir, and of the ship."
    : b <= -2 ? "There's muttering on the lower deck, sir. They are sullen, and I would not count on them in a hot action."
    : b <= -1 ? "There's some grumbling, sir. They'll do their duty, but no more than that."
    : "They'll do their duty, sir.";
  const why = world.mood && v === world.ships[0] ? ` ${moodWords(world.mood)}, sir.` : "";
  return [`First lieutenant: ${quality} ${mood}${why}`];
}

/** Her standing on the whole, in points of quality (crew/company.ts): for the god view. */
export function companyStanding(v: Vessel): number {
  return standingOf(companyTemper(companyOf(v)));
}

/** How the groups stand at quarters, in his words: the worst first; all holding, "they're standing to their guns". */
export function atQuartersWords(world: World, v: Vessel): string {
  // Each place once, by the worst of its groups (the playtest, 2026-12-19: "the forward guns have gone below ... the
  // forward guns ... are flagging" read as two answers about one place).
  const rank: Record<string, number> = { holding: 0, flagging: 1, breaking: 2, broken: 3 };
  const worst = new Map<string, number>();
  for (const [id, g] of Object.entries(v.nerve?.groups ?? {})) {
    const p = placesOf(v, [id])[0]!;
    worst.set(p, Math.max(worst.get(p) ?? 0, rank[g.state] ?? 0));
  }
  const at = (r: number) => [...worst].filter(([, x]) => x === r).map(([p]) => p);
  const gone = at(3), leaving = at(2), flagging = at(1), holding = at(0);
  if (!gone.length && !leaving.length && !flagging.length) return "They're standing to their guns, sir.";
  if (!holding.length && !gone.length && !leaving.length) return "They're all flagging, sir, at every quarter.";
  if (!holding.length && !flagging.length && !leaving.length) return "Every quarter has gone below, sir. Only a handful stand by the guns, and they are looking aft.";
  const parts: string[] = [];
  const sir = () => (parts.length ? "" : ", sir");
  if (gone.length) parts.push(`${cap(joinPlaces(gone))} have gone below${sir()}.`);
  if (leaving.length) parts.push(`Men are leaving ${joinPlaces(leaving)}${sir()}.`);
  if (flagging.length) parts.push(`${cap(joinPlaces(flagging))} are flagging${sir()}.`);
  if (holding.length) parts.push(brokenShare(v) >= 0.5 ? "The rest are looking aft, sir." : "The rest are standing to it.");
  return parts.join(" ");
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
