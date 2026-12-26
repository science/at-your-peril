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
    case "pace": return `${one ? "That lantern's" : "Those lanterns are"} coming on ${d.fast ? "at a good pace: quicker than a man walks a path that he walks every night" : "slowly, sir, at a stroll"}. ${cap(it)}'ll be at the head of the beach in about ${minutes(Number(d.mins))}.`.replace("They'll", "They'll");
    case "passed": return `${one ? "The lantern has" : "The lanterns have"} gone by the head of the beach, sir, and on to the ${d.side === "west" ? "westward" : "eastward"}.`;
    case "going-down": return `${one ? "The lantern's" : "The lanterns are"} going down on to the beach, sir!`;
    case "behind": return `The lantern's gone, sir, ${where}, ${off} from the beach. There's a shoulder of the land there that would shut it in.`;
    case "gone-out": return `The light on the cliff has gone out, sir, ${where}, ${off} from the beach. There's nothing between us and that path. ${"It's been covered, or put out."}`;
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
    default: return "";
  }
}

/** What the last lantern seen says of this one. */
function dueWords(d: Record<string, unknown>): string {
  if (d.lastMins === undefined) return " We've not seen the round go by yet, and it may be that.";
  const ago = minutes(Math.round(Number(d.lastMins) / 5) * 5);
  if (d.lastWay === d.way) return ` The last we saw went the same way, ${ago} ago, and it hasn't come back past us. So this isn't the same man.`;
  return ` One went to the ${d.lastWay}ward ${ago} ago, and this may be him coming back.`;
}

function choicesWords(d: Record<string, unknown>): string {
  const boat = d.allOut ? "They're all out of the cutter" : d.out === undefined ? "The cutter's not on the sand yet, that we know of" : Number(d.out) >= Number(d.of) ? "They should all be out of the cutter by now" : `By the clock there ${Number(d.out) === 1 ? "is one" : `are ${Number(d.out) ? numberWords(Number(d.out)) : "none"}`} of the ${numberWords(Number(d.of))} out of the cutter`;
  const decoy = d.decoy === undefined ? "" : Number(d.decoy) < 1 ? " The jolly boat's lying off the point, and would begin as soon as we showed her a light. (draw them off)" : ` The jolly boat would want ${minutes(Number(d.decoy))} to get to the ${d.side} point and begin. (draw them off)`;
  return `${d.dark ? "I don't like that, sir. If they're coming on in the dark, they'll" : "Whoever it is, sir, they'll"} be over the beach in ${minutes(Number(d.mins))}. ${boat}, and she'll not see them till they're close. One light calls her off, with whoever's in her; three, and she lies close till they've gone by; and if they're near enough to see our light, they'll know that somebody's here. (show one light; or show three lights)${decoy} Or leave her to it.`;
}
