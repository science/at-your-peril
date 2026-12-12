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

/** The words that address another vessel, then her name. */
const ADDRESS = /^(?:make (?:a |the )?signal (?:to|for)|signal to|signal for|signal|tell|order|hail|call)\s+(?:the\s+)?/;
/** The intents that are orders for another vessel, or our signals to her. */
const FOR_HER = new Set(["boat", "signal", "signal-vessel"]);

export interface Addressee {
  id: string;
  name: string;
  kind: "boat" | "prize" | "other";
}

/** The vessel a line (as normalised) is addressed to, if it names one after "signal", "tell" and the like; else null. */
export function addressee(text: string, ctx: ParseContext): Addressee | null {
  const m = ADDRESS.exec(text);
  if (!m) return null;
  const rest = text.slice(m[0].length);
  const vessels = new Set(ctx.vessels ?? []);
  const names = ctx.marks.filter((x) => vessels.has(x.id))
    .flatMap((x) => [x.name, ...x.aliases].map((n) => ({ id: x.id, name: x.name, key: normalise(n).text.replace(/^the /, "") })))
    .filter((n) => n.key)
    .sort((a, b) => b.key.length - a.key.length);
  const hit = names.find((n) => rest === n.key || rest.startsWith(`${n.key} `));
  if (!hit) return null;
  const kind = ctx.ours?.boats.includes(hit.id) ? "boat" : ctx.ours?.prizes.includes(hit.id) ? "prize" : "other";
  return { id: hit.id, name: hit.name, kind };
}

/** The answer to an order addressed to a vessel that cannot be given her. */
function answerFor(a: Addressee): string {
  const name = `the ${a.name.replace(/^the /i, "")}`;
  if (a.kind === "boat") return `We've no signal to ${name} for that, sir. She can be sent to take possession of a struck vessel, or recalled.`;
  if (a.kind === "prize") return `We've no signal ${name}'s prize crew could read for that, sir: her orders have signals to heave to, close, follow, steer a course, make for port and keep her distance.`;
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} is not ours to order, sir.`;
}

/**
 * The reply, kept if the line is addressed to no other vessel, or if every order in it is for her; else the
 * answer that says it cannot be given her.
 */
export function guardAddressee(text: string, ctx: ParseContext, reply: Reply): Reply | null {
  const a = addressee(text, ctx);
  if (!a) return null;
  if (reply.kind === "directive") {
    const intents: Intent[] = [];
    for (let d: typeof reply.directive | undefined = reply.directive; d; d = d.then) intents.push(d.intent);
    // A signal to prizes passes only when it is made to ours: an enemy or a stranger is not ours to signal.
    // With nothing known of what is ours (no game), the signal midshipman's answer decides.
    const ourSignal = (i: Intent) => i.kind !== "signal-vessel" || i.to === "prizes" || !ctx.ours || i.to.every((id) => ctx.ours!.prizes.includes(id));
    if (intents.every((i) => FOR_HER.has(i.kind) && ourSignal(i))) return null;
  }
  return { kind: "no-order", message: answerFor(a) };
}
