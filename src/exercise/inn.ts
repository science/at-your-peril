/** Mr Ashby at the inn on the night she is home, and the career (T210, the-flagships-offer.md): how he stood in the captain's letter, and the talk opened from it. The words are in inn-words.ts. Pure. */
import type { Career } from "./career.ts";
import { applyEffects } from "./scenes.ts";
import { startTalk, talkEffects, type Talk } from "./talk.ts";
import type { InLetter } from "./talk-words.ts";

/** How he stood in the letter. Anybody else credited, or nobody, is no injury to him: only the captain's crediting himself alone is, and blame. A day skipped has no letter of the captain's, and he counts as named. */
export function ashbyStood(c: Career): InLetter {
  const r = c.firstLetter?.reading, he = "first-lieutenant";
  if (!r) return "named";
  if (r.scolded?.includes(he)) return "blamed";
  if (r.praised.includes(he)) return "praised";
  if (r.asked === "ashby" || r.wants?.includes("ashby") || c.log.events.some((e) => e.kind === "letter-sent" && Array.isArray(e.facts?.named) && e.facts.named.includes(he))) return "named";
  return r.credit === "self" && !r.praised.length ? "alone" : "others";
}

export const innOpened = (c: Career): Talk => startTalk(c, { letter: ashbyStood(c), set: "october" });

/** What the captain lends him, in pounds (ESTIMATE). */
export const LENT = 40;
/** So much spent: from what he has been paid, then from his own means, and what is left over a debt. */
function spent(m: Career["money"], pounds: number): Career["money"] {
  const paid = Math.min(m.paid, pounds), own = Math.min(m.private, pounds - paid);
  return { ...m, paid: m.paid - paid, private: m.private - own, debt: m.debt + pounds - paid - own };
}

/** The talk over: what its end does, written into the log as one event, and the step done. He is aboard still, however it ended: if he is to go, it is after Sir Edmund has heard of it. */
export function innWritten(c: Career): Career {
  const { talk, ...rest } = c;
  if (!talk?.end) return c;
  const out: Career = { ...applyEffects(rest, talkEffects(talk), "inn", { kind: "inn", facts: { end: talk.end, letter: talk.letter } }), ashby: talk.end, path: c.path.slice(1) };
  if (talk.lent && talk.end === "flag") out.money = spent(out.money, LENT);
  return out;
}
