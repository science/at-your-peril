/**
 * The ship's company aboard (docs/design/the-ships-company-plan.md, K1): her groups' tempers, read from the vessel or
 * par, and told by the first lieutenant in words ("how are the people?"). The model is src/crew/company.ts.
 */
import { companyFor, standingOf, type Company, type Temper } from "../crew/company.ts";
import { brokenShare, whereOf } from "./nerve.ts";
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

/** How the first lieutenant stands with the captain (the career's regard), where it is known. Below this he keeps the mood to himself. */
export const KEEPS_IT_BELOW = -2;

/**
 * "How are the people?": the first lieutenant's word of the company, its quality and its belief in the captain, never a
 * number (ships-company.md, decided 4). A first lieutenant who stands ill with the captain says only that they are well
 * enough: the captain hears it late, as the plan has it.
 */
export function peopleAnswer(world: World, o: { regard?: number } = {}, v: Vessel = world.ships[0]!): string[] {
  // At quarters with nerve aboard (K2): how the groups stand, what he sees, the rest holding.
  if (v.nerve) return [`First lieutenant: ${atQuartersWords(world, v)}`];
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
  return [`First lieutenant: ${quality} ${mood}`];
}

/** Her standing on the whole, in points of quality (crew/company.ts): for the god view. */
export function companyStanding(v: Vessel): number {
  return standingOf(companyTemper(companyOf(v)));
}

/** How the groups stand at quarters, in his words: the worst first; all holding, "they're standing to their guns". */
export function atQuartersWords(world: World, v: Vessel): string {
  const by = (state: string) => Object.entries(v.nerve?.groups ?? {}).filter(([, g]) => g.state === state).map(([id]) => id);
  const parts: string[] = [];
  const broken = [...by("broken"), ...by("breaking")], flagging = by("flagging");
  if (broken.length) parts.push(`${cap(whereOf(v, broken))} ${broken.length > 1 || /guns|trimmers|marines/.test(whereOf(v, broken)) ? "have" : "has"} gone below, sir.`);
  if (flagging.length) parts.push(`${cap(whereOf(v, flagging))} ${/guns|trimmers|marines/.test(whereOf(v, flagging)) ? "are" : "is"} flagging.`);
  if (!parts.length) return "They're standing to their guns, sir.";
  parts.push(brokenShare(v) >= 0.5 ? "The rest are looking aft, sir." : "The rest are standing to it.");
  return parts.join(" ");
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
