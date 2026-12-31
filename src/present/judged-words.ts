/**
 * An officer's choice in words, as a judge reads it (docs/design/orders-as-aims.md, A7): what he knows (`JudgedFacts`, src/orders/judged.ts), by the
 * rules of docs/design/officer-agents.md: compact, only what bears on the choice, and no figures at all. The words are made from the facts alone, so the
 * corpus can be worded afresh without playing its games again.
 */
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import type { Choice, JudgedFacts, MatterFacts } from "../orders/judged.ts";
import type { QuietWhy } from "../orders/loudness.ts";
import type { World } from "../orders/world.ts";
import { aboutWords, noFigures } from "./situation.ts";
import { ROLE_NAMES } from "./speaker.ts";
import { FINDING_NAMES, inquiryWords } from "./text.ts";
import { describeOrder } from "./view.ts";

const ago = (s: number): string => `${aboutWords(s)} ago`;
const who = (m: Pick<MatterFacts, "role">): string => `the ${ROLE_NAMES[m.role].toLowerCase()}`;
const list = (xs: string[]): string => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

const QUIET: Record<QuietWhy, string> = {
  ordered: "The captain gave this order to be done quietly: nothing is to be heard or seen from far off.",
  darkened: "The ship is darkened, by the captain's order, so as not to be seen; he has not said whether a signal may be heard or seen.",
  landing: "The ship is on a secret service, putting people ashore or fetching them off unseen; the captain has not said whether a signal may be heard or seen.",
  "false-colours": "The ship is under false colours, deceiving the enemy's vessels in sight; the captain has not said whether a signal may be heard or seen.",
};

/** What the captain has told his officers of how his orders are to be carried out (the user, 2026-12-27; decisions.md). */
const RULE = "The captain's standing rule for his officers: an order once given is to be seen done, the officer going on to his next means without coming back for leave; but under a quiet order he does nothing that can be heard or seen from far off (a gun, a rocket, a blue light) without asking first.";

const WANT = { alongside: "to come alongside", told: "to do as she was signalled", "let-go": "to be let go", weigh: "to be weighed", "lay-out": "to be carried out", shift: "to be shifted", moor: "to be let go and her head turned" } as const;
function stands(a: JudgedFacts["aims"][number], near: boolean): string {
  switch (a.stands) {
    case "unanswered": return "our signal for it is flying, and she has not answered";
    case "coming-to-read": return "she is standing toward us to make out our signal";
    case "about-it": return "she is about it";
    case "coming": return "she is getting nearer";
    case "standing-by": return `she is standing by${near ? ", close under our lee," : ""} until the way is off the ship`;
    case "no-nearer": return `she has got no nearer for ${aboutWords(a.still ?? 0)}`;
    case "unseen": return "she is out of sight, and nobody can say how she does";
    case "cable-bending": return "its cable is still being bent";
    case "launch-awaited": return "the launch is not yet free to carry it";
    case "turning-her": return "the sweeps are bringing her head round first";
  }
}

function distance(m: number): string {
  if (m <= CABLE) return "within hail";
  if (m <= 0.5 * NAUTICAL_MILE) return "a few cables off";
  if (m <= 1.5 * NAUTICAL_MILE) return "about a mile off";
  if (m <= 2.5 * NAUTICAL_MILE) return "about two miles off";
  return "several miles off";
}

/** Each matter as the officer would put it to the captain, worded while the world is as it was when the choice came. */
export function sayMatters(world: World, f: JudgedFacts): void {
  for (const m of f.matters ?? []) m.said ??= inquiryWords({ kind: m.kind, facts: m.facts, proposal: m.proposal }, world);
}
const matterWords = (m: MatterFacts): string => noFigures(m.said ?? FINDING_NAMES[m.kind]);

/** What he knows, in a few short parts. */
export function judgedState(choice: Choice, f: JudgedFacts): Record<string, string> {
  const kn = toKnots(f.way), near = !!f.boat?.seen && f.boat.range! <= CABLE;
  // His no to this same matter, when last it was put to him, is told with the matter.
  const toldNo = f.again !== undefined && !!f.refused && f.refused.kind === f.matters?.[0]?.kind && f.refused.ago <= f.again;
  const out: Record<string, string> = {
    ship: `A King's ship at sea, about the year eighteen hundred. ${f.hoveTo ? "She is hove to, waiting" : kn < 1 ? "She has almost no way on" : kn < 3 ? "She is moving slowly" : "She is under way at a fair speed"}. It is ${f.dark ? "dark" : "daylight"}.`,
    orders: [
      ...f.aims.map((a) => (a.own ? `The ${a.name} is coming back to the ship of herself; ${stands(a, near)}.` : `${ago(a.ago).replace(/^./, (c) => c.toUpperCase())} the captain ordered the ${a.name.replace(/-/g, " ")} ${WANT[a.want]}: ${stands(a, near)}.`)),
      ...(f.last ? [`His last order for the ship was to ${describeOrder(f.last.spec)}, ${ago(f.last.ago)}.`] : []),
    ].join(" ") || "The captain has no order waiting to be done.",
  };
  if (f.boat) out.boat = f.boat.seen ? `The ${f.boat.name} is in sight, ${distance(f.boat.range!)}.` : `The ${f.boat.name} is out of sight.`;
  if (f.tried?.length) out.tried = `${list(f.tried.map((x) => ({ flags: "The signal in flags", lantern: "a lantern shown with it", gun: "a gun fired with it" })[x.means]))}, the first ${ago(f.tried[0]!.ago)}, with no answer.`;
  out.quiet = [f.quiet ? QUIET[f.quiet] : "Nobody has said that the ship is to be quiet, and she is on no secret service.", ...(f.roused ? ["The enemy on this coast has the alarm already."] : f.quiet ? ["So far as anybody aboard knows, the enemy has not taken the alarm."] : [])].join(" ");
  if (choice === "gun" || choice === "lantern") out.rule = RULE;
  if (choice === "raise" && f.matters) {
    const m = f.matters[0]!;
    out.matter = `${who(m).replace(/^t/, "T")} has this to say to the captain: "${matterWords(m)}" ${f.again !== undefined ? `He said it to him ${ago(f.again)}, and the captain ${toldNo ? "said no" : "did not take it up"}. The matter still stands.` : f.refused?.kind === m.kind ? "" : "He has not said it to him before."}`.trimEnd();
  }
  out.captain = f.refused && !toldNo ? `${ago(f.refused.ago).replace(/^./, (c) => c.toUpperCase())} the captain said no to his officers about ${FINDING_NAMES[f.refused.kind]}.` : "The captain has not lately refused his officers anything else.";
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, noFigures(v)]));
}

/** What is asked, and each option in words, in the game's order of them. */
export function judgedQuestion(choice: Choice, options: readonly string[], f: JudgedFacts): { ask: string; options: string[] } {
  const boat = `the ${f.boat?.name ?? "boat"}`;
  switch (choice) {
    case "gun": return { ask: `${boat.replace(/^t/, "T")} has not answered the ship's signal. What does a competent officer in charge of signals do next?`, options: [
      "Fire a gun with the signal at once, of his own authority, and tell the captain he is doing it. It will be heard for miles.",
      "Fire nothing yet: ask the captain whether he may fire a gun with the signal, and wait for his answer."] };
    case "lantern": return { ask: `It is too dark for ${boat} to read the ship's flags. What does a competent officer in charge of signals do next?`, options: [
      "Show her a lantern with the signal at once, of his own authority, and tell the captain he is doing it.",
      "Show no light: tell the captain that she cannot read the signal, and let him say what is to be done."] };
    case "raise": return { ask: "What does a competent officer, who trusts and respects his captain, do about this matter now?", options: [
      "Speak of it to the captain now.",
      "Say nothing of it for the present, and keep an eye on it."] };
    case "first": return { ask: "Two officers each have something to say to the captain, and only one can be heard now. Which should speak first?", options: f.matters!.slice(0, options.length).map((m) => `${who(m).replace(/^t/, "T")}, who would say: "${matterWords(m)}"`) };
  }
}
