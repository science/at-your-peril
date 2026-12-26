/**
 * What is said of the patrol lugger on deck (docs/design/the-patrol-lugger.md), for each `NightPatrol` event: in the
 * officers' voices (docs/references/period-language.md). The order that would do what an officer proposes is in brackets.
 */
import { describeRelative } from "../core/angles.ts";
import { numberWords } from "../core/words.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A range by guess (nm), as said: "two miles and a half", "a mile", "six cables". */
function guess(nm: number): string {
  if (nm >= 1.25) return `${numberWords(Math.floor(nm))} mile${Math.floor(nm) === 1 ? "" : "s"}${nm % 1 ? " and a half" : ""}`;
  const cables = Math.round(nm * 10);
  return cables >= 9 ? "a mile" : cables === 5 ? "half a mile" : `${numberWords(cables)} cable${cables === 1 ? "" : "s"}`;
}

/** The compass point her course is nearest, of eight, as "the eastward". */
const WAYS = ["northward", "north-eastward", "eastward", "south-eastward", "southward", "south-westward", "westward", "north-westward"];
const toward = (course: number) => `the ${WAYS[Math.round((((course % 360) + 360) % 360) / 45) % 8]}`;

export function patrolWords(d: Record<string, unknown>): string {
  const where = d.rel === undefined ? "" : describeRelative(Number(d.rel)), range = guess(Number(d.range ?? 0));
  switch (d.what) {
    case "sighted": return `Two lights, sir, one over the other, ${where}. That will be the lugger they told us of: ${range} off, by guess, and standing to ${toward(Number(d.course))}.${d.boat ? " Three lights would tell the boat to lie close. (show three lights)" : ""}`;
    case "again": return d.dark ? `There she is again, sir, ${where}, and no light on her: ${range} off, and heading to ${toward(Number(d.course))}.` : `The lugger's lights again, sir, ${where}: ${range} off, by guess, and standing to ${toward(Number(d.course))}.`;
    case "hull": return `I can make out the lugger herself, sir, ${where}: she's dark, and no more than ${range} off.`;
    case "lights-gone": return d.near ? `The lugger's lights are gone, sir, ${where}. She has put them out, or the point has shut her in: I can't tell which.` : `I've lost the lugger's lights, sir. They were ${where}.`;
    case "drawn-off": return `The lugger's lights are out of sight, sir, ${where}.`;
    case "altered": return `The lugger has altered, sir: she's heading straight for us, ${range} off.`;
    case "by": return `The lugger's gone by, sir, and is drawing away ${where}. She was ${guess(Number(d.nearest))} off at the nearest${d.altered ? ", and came our way for a time, but I don't think she made us out." : ", and never altered: she has not seen us."}`;
    case "passing": return passing(d);
    case "challenge": return `The lugger's hove to ${where}, sir, and showing a light, once and twice and once again. That's the night's signal, and we haven't the answer. Any light might bring her closer to ask; none, and she'll know us. (show two lights${d.riding ? "; or slip the cable" : ""}; or beat to quarters)`;
    case "hail": return `She's hailing us in French, sir, ${where}, close to: what ship, and where from? (hail her in French; or beat to quarters)`;
    case "satisfied": return "She has taken it, sir. They bid us good night, and tell us to show a light another time. She's filling, and lighting her lanterns.";
    case "alarm": return `A gun, sir, ${where}! And a blue light, and there go two rockets. ${d.by === "boat" ? "They've seen the boat." : "They've seen us."} Every soul on this coast will be awake.`;
    case "boat-taken": return `Musketry, sir, ${where}, and shouting. It's the lugger, and I'm afraid she has our boat.`;
    case "boat-seen": return `Our boat, sir, ${where}: Mr Lisle's coming off.`;
    case "boat-light": return `A lantern, sir, low on the water, ${where}, and gone again. That's the ${d.name}, looking for us. (show one light)`;
    case "shifted": return `We're off the place where we put the ${d.name} in the water, sir. That's where she'll look for us, unless we show her a light when she comes.`;
    default: return "";
  }
}

function passing(d: Record<string, unknown>): string {
  const n = Number(d.minutes), when = n <= 2 ? "in a minute or two" : `in ${n < 8 ? numberWords(n) : `about ${numberWords(Math.round(n / 5) * 5)}`} minutes`;
  const lights = d.lights ? " And we've our lights showing. (darken ship)" : "";
  switch (d.band) {
    case "aboard": return `If the lugger holds on she'll be right on top of us, sir, ${when}. ${d.riding ? "We lie still, or we slip and get out of her road, and she may see our canvas against the sky. (slip the cable)" : "Shall we bear out of her road?"}${lights}`;
    case "close": return `The lugger will pass within two or three cables of us, sir, ${d.side === "inshore" ? "and inside us, with the open sea behind us" : "to seaward, and we've the land at our back"}, ${when}.${d.side === "inshore" ? " She'd see us plain enough from there, I think." : d.riding && d.sails === false ? " I think she'd make us out at that, dark as we are." : " She'd see our sails."}${lights}`;
    case "half-mile": return `The lugger should pass us half a mile off, sir, ${d.side === "inshore" ? "inside us" : "to seaward"}, ${when}.${d.riding && !d.lights && d.side !== "inshore" ? " Lying as we are, with the land at our back, I think she'd go by." : ""}${lights}`;
    default: return `The lugger will go well clear of us, sir, if she holds on.${lights}`;
  }
}

