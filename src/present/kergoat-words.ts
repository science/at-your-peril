/**
 * What passes between M. de Kergoat and the captain at the side (docs/design/the-wounded-first.md, "The captain's leave"; orders/kergoat-leave.ts), and what is told afterwards of the men who were sent back. Speech by
 * docs/references/period-language.md, the scene by narrator-style-guide.md. Invented.
 */
import { countWords, listWords, upperFirst } from "../core/words.ts";
import { boatInPlace, boatName } from "../orders/boats.ts";
import { shuttleOf, shuttles, SOLDIERS, soldiersOf } from "../orders/ferry.ts";
import { answerLeave, leaveWanted, mayRelent, refusedAll, takeHisMen, type LeaveAnswer } from "../orders/kergoat-leave.ts";
import { ours, type World } from "../orders/world.ts";

const DOCTOR = "The doctor comes up first, a big man with a red beard and a leather case, and after him three women in plain grey gowns, and then they begin to lift out the hurt.";
/** What he does next, and what becomes of those who are not fetched: said when he has his leave. */
export const goesBack = (last: boolean): string => `"${last ? "If you have another boat to send in, I shall go back to my men in her" : "I shall go back to my men in your next boat"}. At midnight those who are left must scatter and hide, for the French walk the sands at low water."`;
/** What an order would do for them yet. */
const TELL_HIM = " (tell M. de Kergoat I'll take them as he pleases)";

/** Up the side alone, with the first load of them in the boat below. */
export function asksWords(count: number, hurt: number): string {
  return "M. de Kergoat comes up the side alone, in a countryman's coat that is wet to the pockets, while his men sit where they are in the boat, and asks which of you is the captain. "
    + `"I beg your pardon, Captain. My name is de Kergoat, and those are my men. You were promised ${countWords(SOLDIERS)} sound men, and that was true when Captain d'Auvergne had it from me. A column found us ten days ago, and since then other bands have carried their hurt to this beach, because they had heard that a ship would come. We are ${countWords(count)} now. ${upperFirst(countWords(hurt))} of us are hurt or sick, and the other ${countWords(count - hurt)} are as good men as I told him. `
    + `I have with me in the boat an army surgeon, and three sisters from a hospital which was closed in '92. Nobody will leave the boat without your order. Have I your leave to bring them aboard, the hurt first?"`;
}
/** Put again, in full and in short. */
export const STILL_ASKS = 'M. de Kergoat is standing at the gangway, and waits for your answer. "Have I your leave to bring my men aboard, Captain, the hurt first?"';
export const ASKS_IN_SHORT = 'M. de Kergoat asks: "Have I your leave to bring my men aboard, Captain, the hurt first?"';

/** The captain has answered him. */
export function answeredWords(world: World, how: LeaveAnswer | "turns"): string {
  const last = !!soldiersOf(world)?.ferried?.leave?.last;
  switch (how) {
    case "thanks": return `M. de Kergoat takes off his hat. "I thank you, Captain," he says, and calls down to the boat in Breton. ${DOCTOR} ${goesBack(last)}`;
    case "turns": return `M. de Kergoat turns round at the side. "As you wish, Captain," he says, with his hat on his head, and calls down to the boat in Breton. ${DOCTOR} ${goesBack(last)}`;
    case "disputes": return 'M. de Kergoat looks down at the boat before he answers. "I cannot do it, Captain," he says. "It is the sound men who are carrying the others. They have settled it among themselves that the hurt go first, and they will not leave them. I could not order it if I would. I ask you again: have I your leave to bring them aboard?"';
    case "ashore": return 'M. de Kergoat bows. "Then put me on shore, Captain," he says, "and none of us shall leave with you." He goes to the side, and waits there while the boat\'s crew get their oars out again.';
  }
}

/** What is told of it as it goes on; null if it is none of these. */
export function leaveTold(d: Record<string, unknown>): string | null {
  const by = upperFirst(String(d.by ?? "Her officer"));
  switch (d.what) {
    case "leave-waits": return "M. de Kergoat is waiting for your answer, sir, and his men are lying in the wet in the bottom of the boat.";
    case "leave-given": return "M. de Kergoat is aboard, sir, and asked leave to bring his men up, the hurt first. I've given it in your name.";
    case "leave-off": {
      const names = (d.names as string[]).map((n) => `the ${n}`), one = names.length === 1;
      return d.him ? `${upperFirst(listWords(names))} ${one ? "has" : "have"} shoved off, sir, with M. de Kergoat and his men in ${one ? "her" : "them"}.` : `${upperFirst(listWords(names))} had come off with more of them, sir, and I've sent ${one ? "her" : "them"} back as ${one ? "she was" : "they were"}.`;
    }
    case "leave-glass": return "I have the beach in the glass, sir. They're carrying the hurt back up under the trees.";
    case "leave-ashore": return `${by} has put ${d.him ? "M. de Kergoat and his men" : "the men who were in her"} ashore, sir. ${d.late ? "There was nobody on the beach, and they went up into the wood by themselves."
      : d.mud ? "There was no water for her at the beach. The men on shore laid branches and hurdles over the mud, and came out to her on them, and carried in the hurt." : "The men on the beach waded out to her for the hurt, and carried them up again, and nobody said a word to him."}`;
    case "leave-word": return `${by} gave M. de Kergoat your message, sir. He heard it to the end, and said, "Very well," and had the hurt brought down to the boat. The doctor and the three sisters are in her with them.`;
    default: return null;
  }
}

/** So many of them sit alongside, and in which boats. */
function alongside(world: World): string {
  const f = soldiersOf(world)!.ferried!, cls = ours(world).cls, there = boatInPlace(world);
  const all = [...(f.load && f.emptied !== undefined && there ? [{ id: there, n: f.load }] : []), ...shuttles(f).flatMap((id) => { const b = shuttleOf(f, id)!; return b.stage === "emptying" && b.load ? [{ id, n: b.load }] : []; })];
  const n = all.reduce((k, b) => k + b.n, 0);
  return n ? ` There are ${countWords(n)} of them alongside in ${listWords(all.map((b) => `the ${boatName(cls, b.id)}`))}, and none of them has come up.` : "";
}
/** How it stands with him, for whoever is asked of the soldiers, while they wait for his leave or are not to come; null when neither is so. */
export function leaveStands(world: World): string | null {
  if (leaveWanted(world)) return `M. de Kergoat is on deck, sir, and waits for your leave to bring his men aboard.${alongside(world)}`;
  if (!refusedAll(world)) return null;
  const l = soldiersOf(world)!.ferried!.leave!, tell = mayRelent(world) ? TELL_HIM : "";
  return l.ashore ? `M. de Kergoat has taken them back into the wood, sir, sound and hurt together. They won't come to us as things stand.${tell}` : `M. de Kergoat is going back to the beach with his men, sir, and none of the others will come off.${tell}`;
}
/** Boats ordered in for them, when they are not to come. */
export const wontCome = (world: World): string => `They won't come to us for that, sir. M. de Kergoat has your answer, and he won't send the sound men without the hurt.${mayRelent(world) ? TELL_HIM : ""}`;

/** The captain's answer to him in whatever words, as an order on deck. */
export const answerHim = (world: World, yes: boolean): string => answeredWords(world, answerLeave(world, yes));

/** "Tell M. de Kergoat I'll take them as he pleases". `send` has the boat go in with it, and says whether she goes: now, or when she is back; or, null, that she cannot. */
export function takeHisMenWords(world: World, send: (boat: string) => "now" | "later" | null): string {
  const r = takeHisMen(world);
  switch (r.is) {
    case "none": return "There's nobody on the beach to be told of it, sir.";
    case "all": return "They're all aboard, sir.";
    case "early": return "M. de Kergoat is ashore with his men yet, sir, and will speak for them himself when he comes.";
    case "given": return "They're coming as he sends them, sir, the hurt before the others.";
    case "thanks": return answeredWords(world, "thanks");
    case "turns": return answeredWords(world, "turns");
    case "hailed": return "They were within hail yet, sir, and I've called them back. M. de Kergoat has heard it.";
    case "sent already": return "The next boat in has your word for him, sir.";
    case "midnight": return "It's too late for that, sir. It's past midnight, and they'll have scattered.";
    case "late": return "It's too late for that, sir. There's too little water left for a boat to come to them.";
    case "word": {
      const goes = send(r.boat), name = boatName(ours(world).cls, r.boat);
      return goes ? `Aye aye, sir. The ${name} shall go in with your word for him${goes === "later" ? " as soon as she's ready" : ""}.` : `The ${name} can't go in with it now, sir. (what are the boats doing?)`;
    }
  }
}
