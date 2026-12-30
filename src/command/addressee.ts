/**
 * Whom an order is addressed to, when it names another vessel: "signal the cutter to heave to", "tell
 * the Marie-Jeanne to steer 150", "hail the cutter". Such an order is never carried out by our own ship
 * (UAT, 2026-12-11: Jev read "signal cutter to heave to" as heave-to, and the master hove the sloop to).
 * Only an order meant for her passes: a boat sent or recalled, or one of our own signals. Otherwise the
 * answer says what can be done. Crew roles ("tell the master to ...") are the normaliser's, not this.
 */
import type { Intent } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";
import { normalise } from "./normalise.ts";
import type { Reply } from "./reply.ts";
import { findPrizeSteps } from "./deck-lexicon.ts";

/** The words that address another vessel, then her name. */
const ADDRESS = /^(?:make (?:a |the )?signal (?:to|for)|signal to|signal for|signal|tell|order|hail|call)\s+(?:the\s+)?/;
/** The intents that are orders for another vessel, or our signals or hails to her (the hail for her boat, T62). */
const FOR_HER = new Set(["boat", "signal", "signal-vessel", "hail-boat"]);

export interface Addressee {
  id: string;
  name: string;
  kind: "boat" | "prize" | "other";
}

/** The vessel a line (as normalised) is addressed to, if it names one after "signal", "tell" and the like; else null. */
export function addressee(text: string, ctx: ParseContext): Addressee | null {
  // "Signal the hoy ...", "tell the hoy ...": addressed to her whatever follows. "Have the hoy lie to" and "the hoy
  // is to stand away north-east" address her only when what follows is a step a vessel can be signalled (the
  // re-record of 2026-12-11 read both as orders to our own ship); "have the hoy on our beam" is our own order.
  const m = ADDRESS.exec(text);
  const have = m ? null : /^have\s+(?:the\s+)?/.exec(text);
  const isTo = !m && !have;
  const rest = m ? text.slice(m[0].length) : have ? text.slice(have[0].length) : text.replace(/^the\s+/, "");
  const vessels = new Set(ctx.vessels ?? []);
  const names = ctx.marks.filter((x) => vessels.has(x.id))
    .flatMap((x) => [x.name, ...x.aliases].map((n) => ({ id: x.id, name: x.name, key: normalise(n).text.replace(/^the /, "") })))
    .filter((n) => n.key)
    .sort((a, b) => b.key.length - a.key.length);
  const hit = names.find((n) => rest === n.key || rest.startsWith(`${n.key} `));
  if (!hit) return null;
  if (isTo && !/^(?:is|are) to /.test(rest.slice(hit.key.length + 1))) return null;
  const kind = ctx.ours?.boats.includes(hit.id) ? "boat" : ctx.ours?.prizes.includes(hit.id) ? "prize" : "other";
  // "Have the cutter hoisted in" is our own work on our own boat.
  if (!m && (kind === "boat" || !findPrizeSteps(text, ctx))) return null;
  return { id: hit.id, name: hit.name, kind };
}

/** The answer to an order addressed to a vessel that cannot be given her. */
function answerFor(a: Addressee): string {
  const name = `the ${a.name.replace(/^the /i, "")}`;
  if (a.kind === "boat") return `We've no signal to ${name} for that, sir. She can be sent to take possession of a struck vessel, recalled, or signalled to heave to, steer a course, follow us, keep her distance, lie by a vessel, or the annul.`;
  if (a.kind === "prize") return `We've no signal ${name}'s prize crew could read for that, sir: her orders have signals to heave to, close, follow, steer a course, make for port and keep her distance.`;
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} is not ours to order, sir.`;
}

/**
 * The reply, kept if the line is addressed to no other vessel, or if every order in it is for her; else, to a
 * vessel that can be signalled (a prize of ours, or any vessel when nothing is known of what is ours), the
 * signal to her that the words make; else the answer that says it cannot be given her.
 */
export function guardAddressee(text: string, ctx: ParseContext, reply: Reply): Reply | null {
  const a = addressee(text, ctx);
  if (!a) return null;
  // Unsure of an order that is one for her ("Beg pardon, sir: hail her?"): his question stands.
  if (reply.kind === "clarify" && [reply.verb, ...(reply.options ?? [])].some((k) => k === "hail-boat")) return null;
  if (reply.kind === "directive") {
    const intents: Intent[] = [];
    for (let d: typeof reply.directive | undefined = reply.directive; d; d = d.then) intents.push(d.intent);
    // A signal to prizes passes only when it is made to ours: an enemy or a stranger is not ours to signal.
    // With nothing known of what is ours (no game), the signal midshipman's answer decides.
    // A struck vessel not yet manned (T174, item 3) passes too: the signal midshipman says there is no one to answer.
    const ourSignal = (i: Intent) => i.kind !== "signal-vessel" || i.to === "prizes" || !ctx.ours || i.to.every((id) => ctx.ours!.prizes.includes(id) || ctx.ours!.boats.includes(id) || !!ctx.struck?.includes(id));
    // A boat's order passes only when it is our boat addressed: "call the hoy down to us" never recalls the cutter.
    const herBoat = (i: Intent) => i.kind !== "boat" || a.kind === "boat" || i.boat === a.id;
    // A light shown to our boat is made to her (the user's play, 2026-12-27); and so is the word to meet us outside the bar, or to fetch the men (2026-12-29).
    if (intents.every((i) => (FOR_HER.has(i.kind) && ourSignal(i) && herBoat(i)) || ((i.kind === "show-light" || i.kind === "meet-outside" || i.kind === "take-off") && a.kind === "boat"))) return null;
  }
  // Read as an order for our own ship, though addressed to her: the signal to her, when she is one we can signal.
  if (a.kind === "prize" || a.kind === "boat" || (a.kind === "other" && (!ctx.ours || !!ctx.struck?.includes(a.id)))) {
    const found = findPrizeSteps(text, ctx);
    if (found) return { kind: "directive", directive: { intent: { kind: "signal-vessel", to: [a.id], steps: found.steps } } };
  }
  return { kind: "no-order", message: answerFor(a) };
}
