/**
 * What is said on deck on the night of the cliff path (docs/design/the-cliff-path.md), for each `CliffNight` event: what the
 * watch sees, and what the first lieutenant makes of the time left. The order that would do a thing is in brackets.
 */
import { describeRelative } from "../core/angles.ts";
import { numberWords } from "../core/words.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Along the shore (m), as said: "three cables", "half a mile", "a mile". */
function far(m: number): string {
  const c = Math.max(1, Math.round(m / 185.2));
  return c >= 13 ? `a mile and ${numberWords(c - 10)} cables` : c >= 9 ? "a mile" : c === 5 ? "half a mile" : `${numberWords(c)} cable${c === 1 ? "" : "s"}`;
}
const minutes = (m: number) => { const n = Math.max(1, Math.round(m)); return `${numberWords(n)} minute${n === 1 ? "" : "s"}`; };
const lamps = (n: number) => (n === 1 ? "A lantern" : `${cap(numberWords(n))} lanterns together`);

export function cliffWords(d: Record<string, unknown>): string {
  const where = d.rel === undefined ? "" : describeRelative(Number(d.rel)), off = far(Number(d.off ?? 0)), side = `${d.side}ward`, one = Number(d.lanterns ?? 1) === 1, it = one ? "it" : "they";
  switch (d.what) {
    case "lantern": return `${lamps(Number(d.lanterns))} on the cliff, sir, ${where}: ${off} to the ${side} of the beach, and moving ${d.coming ? "toward it" : "away from it"}.${dueWords(d)}`;
    case "running": return `Lanterns on the cliff, sir, ${where}, going to the ${d.side}ward at a run.`;
    case "pace": return `${one ? "That lantern's" : "Those lanterns are"} coming on ${d.sure ? "at a good pace, sir: quicker than a man walks who walks that path every night" : d.fast ? "at a fair pace, sir: it may be quicker than the round, but I'd not swear to it" : "slowly, sir, at a stroll"}. ${cap(it)}'ll be at the head of the beach in about ${minutes(Number(d.mins))}.`;
    case "passed": return `${one ? "The lantern has" : "The lanterns have"} gone by the head of the beach, sir, and on to the ${d.side === "west" ? "westward" : "eastward"}.`;
    case "going-down": return `${one ? "The lantern's" : "The lanterns are"} going down on to the beach, sir!`;
    case "behind": return `The lantern's gone, sir, ${where}, ${off} from the beach. There's a shoulder of the land there that would shut it in.`;
    case "gone-out": return `The light on the cliff has gone out, sir, ${where}, ${off} from the beach. There's nothing between us and that path. It's been covered, or put out.`;
    case "overdue": return `That lantern should have shown clear of the land by now, sir, if it had come on as it was coming. They've stopped, or they've put it out.`;
    case "in-doors": return `The lantern's gone, sir, ${where}: ${d.side === "east" ? "at the watch-house on the point. He'll have gone in" : "where he first showed"}.`;
    case "drawn-off": return `The lantern's out of sight to the ${side}, sir.`;
    case "again": return `There's the lantern again, sir, ${where}, ${off} from the beach.`;
    case "on-sand": return "One flash from the beach, sir, low down. The cutter's on the sand.";
    case "all-out": return "Two flashes from the beach, sir. They're all out of her, and she's coming off.";
    case "shots": return "Musketry, sir, on the beach! I can see the flashes.";
    case "noise": return `There goes the jolly boat, sir: a blue light off the ${d.side} point, and muskets, and she's making noise enough for thirty.`;
    case "jolly-back": return "The jolly boat's back, sir, and all her people in her.";
    case "choices": return choicesWords(d);
    case "letter": return letterWords(d);
    default: return "";
  }
}

/** What the last lantern seen says of this one. */
function dueWords(d: Record<string, unknown>): string {
  if (Number(d.lanterns) > 1) return " The round carries but one, by our orders.";
  if (d.lastMins === undefined) return " We've not seen the round go by yet, and it may be that.";
  const ago = minutes(Math.round(Number(d.lastMins) / 5) * 5);
  if (d.lastWay === d.way) return ` The last we saw went the same way, ${ago} ago, and it hasn't come back past us. So this isn't the same man.`;
  return ` One went to the ${d.lastWay}ward ${ago} ago, and this may be him coming back.`;
}

function choicesWords(d: Record<string, unknown>): string {
  const out = d.out === undefined ? undefined : Number(d.out), of = Number(d.of), sand = minutes(Number(d.sand));
  const walk = `and whoever is put ashore now wants ${sand} more to be off the sand`;
  const boat = d.loading ? "The passengers are still going down into the cutter, and we can keep her here till whoever it is has gone by. (call the boat off)" : d.allOut ? `They're all out of the cutter, ${walk}.`
    : out === undefined ? `The cutter's not on the sand yet, that we know of. Once she is she'll want twelve minutes to land the four of them, ${walk}.`
    : `By the clock ${out >= of ? "they should all be" : out === 0 ? "there's nobody" : `there ${out === 1 ? "is one" : `are ${numberWords(out)}`} of the ${numberWords(of)}`} out of the cutter, at three minutes for each, ${walk}.`;
  const decoy = d.decoy === undefined ? "" : Number(d.decoy) < 1 ? " The jolly boat's lying off the point, and would begin as soon as we showed her a light. (draw them off)" : ` The jolly boat would want ${minutes(Number(d.decoy))} to get to the ${d.side} point and begin. (draw them off)`;
  return `${d.dark ? "I don't like that, sir. If they're coming on in the dark, they'll" : "Whoever it is, sir, they'll"} be over the beach in ${minutes(Number(d.mins))}. ${boat}${d.loading ? "" : " One light calls her off, with whoever's in her; but it may be seen from the cliff. (show one light)"}${decoy} Or ${d.loading ? "let her go in" : "leave her to it"}.`;
}

const list = (who: string[]): string => (who.length < 2 ? who.join("") : `${who.slice(0, -1).join(", ")} and ${who.at(-1)}`);
const people = (n: number) => `${numberWords(n)} of them`;

/** The boat back with the landing broken off: what her officer did, and why, and who is ashore. */
export function cliffReport(d: Record<string, unknown>): string {
  const who = String(d.officer ?? "Her officer"), out = (d.out as string[] | undefined) ?? [], left = Number(d.count);
  const why = d.cut === "called" ? "saw our light, and came off" : d.cut === "coming" ? "saw men coming down on to the sand, and shoved off" : "was fired on from the shore, and shoved off";
  if (d.cut === "hailed") return `The passengers are out of the ${d.name} again, sir, and she's alongside.`;
  const ashore = out.length ? `${cap(list(out))} ${out.length === 1 ? "is" : "are"} ashore, and ${d.cut === "called" ? "went up with their friends" : `${out.length === 1 ? "was" : "were"} making for the rocks when he last saw them`}; the other${left === 1 ? " is" : ` ${numberWords(left)} are`} here with us` : "Nobody was landed: he has brought them all back";
  return `The ${d.name}'s back, sir. ${who} ${why}. ${ashore}.${hurtWords(Number(d.hurt ?? 0))}`;
}
export const hurtWords = (n: number): string => (n > 0 ? ` ${cap(numberWords(n))} of the boat's people ${n === 1 ? "is" : "are"} hurt.` : "");

/** The night's end, by what is known aboard. */
export function cliffEndWords(d: Record<string, unknown>): string {
  const party = cap(String(d.party)), ashore = d.ashore as string[], aboard = d.aboard as string[], up = d.roused ? " But the coast is up." : "";
  switch (d.how) {
    case "landed": return `${party} are ashore, sir, all four, and the boat is back.${d.roused ? " But the coast is up, and we can't tell how they fare." : " No one has seen us, that I know of."}`;
    case "part-landed": return `${cap(people(ashore.length))} ${ashore.length === 1 ? "is" : "are"} ashore, sir, and ${numberWords(aboard.length)} still with us. Their friends have gone up with those that landed, and won't be back tonight. We must bring the rest another night.${up}`;
    case "boat-taken": return "The boat's taken, sir, and everyone who was in her. We must be clear of the land before it's light.";
    case "boat-out": return `Day's breaking, sir. ${party} are ashore, but the boat is not back.`;
    default: return d.day ? `Day's breaking, sir, and ${d.party} are still aboard. We must stand off before we're seen.` : `The coast is up, sir, and ${d.party} are still aboard. There's no landing them tonight.`;
  }
}

/** What was not known on board: who walked the cliff, and what became of those landed. From Jersey, some days after. */
function letterWords(d: Record<string, unknown>): string {
  const free = d.free as string[], hunted = d.hunted as string[], taken = d.taken as string[], out: string[] = [];
  const parties = d.parties as { kind: string; men: number; lanterns: number; covers?: true; down?: number; drawn?: true }[];
  const lights = (n: number) => `${numberWords(n)} lantern${n === 1 ? "" : "s"}`;
  for (const p of parties) {
    if (p.kind === "round") out.push(`One lantern was the coast's own round, four men, who walk that path every night${p.down !== undefined ? ", and went down to the beach to look at a light they had seen off it" : ""}.`);
    if (p.kind === "officer") out.push(`An officer went along the cliff with ${lights(p.lanterns)} to see that the posts were awake${p.covers ? ", and covered his light as he came near them" : ""}. ${p.down !== undefined ? "He went down to the beach to look at a light he had seen off it." : "He had no thought of the beach."}`);
    if (p.kind === "company") out.push(`A company of thirty was sent to the cove with ${lights(p.lanterns)}, somebody having seen the friends' light and told of it. ${p.drawn ? "They heard the noise along the shore, and went to it. " : ""}${p.down !== undefined ? "They went down on to the sand." : "They had not reached the beach when it was over."}`);
  }
  if (free.length) out.push(`${cap(list(free))} ${free.length === 1 ? "is" : "are"} safe inland.`);
  if (d.unmet) out.push(d.unmet === "driven" ? "Their friends had been driven off by the soldiers and had gone home, so nobody met them, and they found their own way in the dark." : "Nobody met them, and they found their own way in the dark.");
  if (hunted.length) out.push(`${cap(list(hunted))} had soldiers close behind, and nothing has been heard of ${hunted.length === 1 ? "that one" : "them"} since.`);
  if (taken.length) out.push(`${cap(list(taken))} ${taken.length === 1 ? "was" : "were"} taken${d.boatTaken ? " in the boat" : " on the beach"}.`);
  return `Some days after, a letter came from Captain d'Auvergne at Jersey. ${out.join(" ")}`;
}

/** The lanterns as our people have them now, in answer to a question: nearest the beach first. */
export function lanternsWords(now: { side: string; off: number; lanterns: number; coming: boolean; mins: number; judged: boolean; gone?: "out" | "behind" }[]): string {
  if (!now.length) return "No lantern on the cliff that we can see, sir.";
  return `${[...now].sort((a, b) => a.mins - b.mins).map((l) => {
    const what = `${lamps(l.lanterns)}${l.gone ? `, ${l.gone === "out" ? "gone out" : "gone behind the land"}` : ""}: ${far(l.off)} to the ${l.side}ward of the beach${l.gone ? " by now, if they came on" : ""}`;
    return l.coming ? `${what}, and over it in about ${minutes(l.mins)}${l.judged ? "" : " at a stroll"}.` : `${what}, and going away from it.`;
  }).join(" ")}`.replace(/\.$/, ", sir.");
}
