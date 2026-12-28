/**
 * What is said on deck of the French fleet by night (docs/design/the-false-lights.md), for each `FleetNight` event, in the
 * officers' voices (docs/references/period-language.md); and the slate as Mr Hext reads it. An order that would do what
 * an officer speaks of is in brackets.
 */
import { compassWords, describeRelative, norm180 } from "../core/angles.ts";
import { numberWords, possessive } from "../core/words.ts";
import type { Meaning } from "../orders/night-fleet.ts";
import type { Astray } from "../orders/night-fleet-watch.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const guns = (n: number) => (n === 0 ? "no gun" : `${numberWords(n)} gun${n === 1 ? "" : "s"}`);

export function guess(nm: number): string {
  if (nm >= 1) return nm === 1 ? "a mile" : nm === 1.5 ? "a mile and a half" : `${numberWords(Math.floor(nm))} miles${nm % 1 ? " and a half" : ""}`;
  const c = Math.round(nm * 10);
  return c === 5 ? "half a mile" : `${numberWords(c)} cable${c === 1 ? "" : "s"}`;
}

/** Names in a line, as the midshipman says them: "the Candle, the Twins and the Widow". */
export function ships(names: readonly string[], most = 4): string {
  const n = names.map((x) => `the ${x}`);
  if (n.length > most) return `${n.slice(0, most - 1).join(", ")} and ${numberWords(n.length - most + 1)} more`;
  return n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
}

export const MEANS: Record<Meaning, string> = {
  hold: "keep your course and show a light", starboard: "four points to starboard together", larboard: "four points to larboard together", "bring-to": "bring to",
};

/** A meaning as he orders the signal for it made: those that would lead a ship astray. */
const TO_ORDER: Record<Exclude<Meaning, "hold">, string> = { starboard: "turn to starboard", larboard: "turn to larboard", "bring-to": "bring to" };

const callWords = (call: unknown) => (call === "rocket" ? "a rocket" : call === "lanterns" ? "two lanterns hoisted together" : "no light first that we could see");

function summed(d: Record<string, unknown>): string {
  const l = (k: string) => (d[k] as string[] | undefined) ?? [], said: string[] = [];
  const s = l("starboard"), p = l("larboard"), hove = l("hove"), lights = l("lights"), asked = l("asked"), on = l("on");
  if (s.length) said.push(`${ships(s)} ${s.length === 1 ? "has" : "have"} altered to starboard`);
  if (p.length) said.push(`${ships(p)} ${p.length === 1 ? "has" : "have"} altered to larboard`);
  if (hove.length) said.push(`${ships(hove)} ${hove.length === 1 ? "has" : "have"} brought to`);
  if (lights.length) said.push(`${ships(lights)} ${lights.length === 1 ? "has" : "have"} shown a light and ${lights.length === 1 ? "stands" : "stand"} on`);
  if (asked.length) said.push(`${ships(asked)} ${asked.length === 1 ? "asks" : "ask"} who we are, or what we mean`);
  const moved = s.length + p.length + hove.length + lights.length;
  if (on.length) said.push(moved || asked.length ? `${ships(on)} ${on.length === 1 ? "holds" : "hold"} on` : `they all hold on, ${ships(on)}, and take no notice of it`);
  const head = d.ours ? (moved ? `Our ${guns(Number(d.guns))}, sir: ` : `Nothing from our ${guns(Number(d.guns))}, sir: `) : `After ${d.added ? `his ${guns(Number(d.guns) - Number(d.added))} and our ${numberWords(Number(d.added))}` : `the admiral's ${guns(Number(d.guns))}`}, sir: `;
  if (d.mixed) return `After ${d.ours ? `our ${guns(Number(d.guns))}` : `the admiral's ${guns(Number(d.guns))}`}, sir, and ${d.ours ? "his" : "ours"} so near it: ${said.join("; ")}. I can't say which of the two they are at.`;
  const learned = d.learned ? ` ${cap(guns(Number(d.guns)))}, then, is ${MEANS[d.learned as Meaning]}. I have it on the slate.` : "";
  return `${head}${said.length ? said.join("; ") : "none of them is to be seen from here"}.${learned}`;
}

/** A turn of a dozen ways, as "the north-westward". */
const WAYS = ["northward", "north-eastward", "eastward", "south-eastward", "southward", "south-westward", "westward", "north-westward"];
const toward = (course: number) => `the ${WAYS[Math.round((((course % 360) + 360) % 360) / 45) % 8]}`;

function ended(d: Record<string, unknown>): string {
  const astray = d.astray as Astray[], company = Number(d.company), nearest = d.nearest as number | null, sent = Number(d.sent);
  const near = nearest === null ? "The corvette never came looking for us." : nearest < 0.3 ? `The corvette was within ${guess(Math.max(0.1, Math.round(nearest * 10) / 10))} of us at one time, sir, and I should not care to have her nearer.` : nearest < 1 ? `The corvette came within ${guess(Math.round(nearest * 10) / 10)} of us.` : "The corvette hunted for us, and never came within a mile.";
  if (d.why === "taken") return `She has the better of us, sir: ${d.by === "men" ? "we have not the hands left to fight the guns" : d.by === "guns" ? "there are not guns enough left to us to answer her" : d.by === "water" ? "the water gains on us, and she can't swim much longer" : "the wheel is gone, and the braces, and she lies under our stern and fires as she likes"}. We can neither fight her nor run. ${astray.length ? `${cap(numberWords(astray.length))} of them ${astray.length === 1 ? "is" : "are"} out of company for it.` : "Their fleet stands on together."} (The night is ended: the Pelican is taken.)`;
  const lying = astray.filter((a) => a.hove), going = astray.filter((a) => !a.hove);
  // Those that lie together and go together, told together.
  const bands: Astray[][] = [];
  for (const a of [...going].sort((x, y) => y.nm - x.nm)) {
    const with_ = bands.find((b) => Math.abs(norm180(b[0]!.bearing - a.bearing)) < 35 && Math.abs(b[0]!.nm - a.nm) < 2 && Math.abs(norm180(b[0]!.course - a.course)) < 40);
    if (with_) with_.push(a); else bands.push([a]);
  }
  const far = (nm: number) => guess(Math.max(1, Math.round(nm * 2) / 2));
  const each = bands.map((b) => `${ships(b.map((a) => a.name), 10)}, ${far(b[0]!.nm)} ${compassWords(b[0]!.bearing)} of him and standing${b.length > 1 ? " together" : ""} to ${toward(b[0]!.course)}`);
  const out = !astray.length ? "Every one of them is in company with their admiral" : `${cap(numberWords(company))} of the ten ${company === 1 ? "is" : "are"} in company with their admiral, and ${numberWords(astray.length)} ${astray.length === 1 ? "is" : "are"} not: ${[...each, ...lying.map((a) => `the ${a.name}, lying to by herself, ${far(a.nm)} ${compassWords(a.bearing)} of him`)].join("; ")}`;
  const k = Number(d.killed), w = Number(d.wounded), cost = k + w === 0 ? "" : ` It has cost us ${k ? `${numberWords(k)} killed` : ""}${k && w ? " and " : ""}${w ? `${numberWords(w)} wounded` : ""}.`;
  return `There is the moon, sir, and we may see what we have done. ${out}. ${sent ? near : "We have made no signal, and they have done nothing tonight but what he told them."}${cost} It's light enough now for them to see us: I should haul our wind. (The night's work is done. Quit, or sail on as you like.)`;
}

export function fleetNightWords(d: Record<string, unknown>): string {
  const where = d.rel === undefined ? "" : describeRelative(Number(d.rel)), range = guess(Number(d.range ?? 1));
  switch (d.what) {
    case "signal": return `Their admiral, sir, ${where}: ${callWords(d.call)}, and ${guns(Number(d.guns))}.${d.means ? ` That's ${MEANS[d.means as Meaning]}.` : d.first ? " I have it on the slate; we shall see what they do." : ""}${d.near ? " There are some would take one more from us for his, if we are quick. (fire another gun)" : ""}`;
    case "taken": return `She has taken it, sir! The ${d.name}, ${where}: she is altering to ${d.way}!`;
    case "answered": return `There's a second light aboard the ${d.name}, sir, ${where}. She answers us!`;
    case "summed": return summed(d);
    case "asks": {
      const who = d.names as string[], one = who.length === 1;
      return `${cap(ships(who))}, sir${one ? `, ${where}` : ""}: ${one ? "a second light, and a gun. She doesn't believe it, or she doesn't know whom to believe, and she is asking." : "second lights, and a gun from each. They don't believe it, or they don't know whom to believe, and they are asking."} (make their signal to hold their course)`;
    }
    case "between-there": return `She is ${d.name ? `between the ${d.name} and their admiral` : Number(d.n) > 1 ? `where ${numberWords(Number(d.n))} of them have us and him on much the same bearing` : "as well placed as I can put her, but none of them has us and him on one bearing from here"}, sir, and I'll keep her so.`;
    case "between-rejoin": return "None of them would have us on his bearing from anywhere I can come to yet, sir. I'm steering for where the body of them should be, astern of their admiral.";
    case "between-waits": return "We're too far ahead of the place, sir, and it would take longer to beat back to it. I'm lying by to let them come down to us.";
    case "between-lost": return `I've lost the ${d.name}'s light, sir. We're steering as we were.`;
    case "alarm": return `The ${d.name} is burning a blue light, sir, ${where}, ${range} off. She has seen us, and doesn't like a ship with no light so near her: the corvette will have the place from that.`;
    case "leaves-us": return `The corvette has ceased firing and hauled off, sir, ${where}. She has the fleet to look to, and it's going away from her.`;
    case "lost-us": return `She has lost us, sir. The corvette has ceased firing: ${where}, ${range} off, and casting about for us where we were.`;
    case "spoken": return `The corvette has gone close under the ${possessive(d.name)} stern, sir, ${where}. She'll have told her where to go.`;
    case "believers": {
      const names = d.names as string[];
      return `From where we lie now, sir, I should say ${ships(names)} would have us and their admiral on much the same bearing, and none of them near enough to see his three lanterns.${(d.learned as Meaning[]).length ? ` (${[...(d.learned as Meaning[]).flatMap((m) => (m === "hold" ? [] : [`make their signal to ${TO_ORDER[m]}`])), "what does the slate say"].join("; or ")})` : " We don't know yet what to say to them. (send up a rocket and fire two guns)"}`;
    }
    case "corvette": return `Two lights, sir, one over the other, ${where}: ${range}, by guess, and moving fast. That will be the corvette he keeps to whip them in.`;
    case "corvette-dark": return `The corvette has put her lights out, sir. She was ${where}, ${range} off, when I had her last.`;
    case "corvette-toward": return `${d.dark ? "The corvette, sir, with no light on her" : "The corvette"}, ${where}: ${range}, and standing for us: she'll be on us in ${Number(d.minutes) === 1 ? "a minute" : `${numberWords(Number(d.minutes))} minutes`} as we go now.${d.dark || d.lit || Number(d.range) < 0.6 ? "" : " She won't make out our hull much beyond half a mile, sir, with no light on us."}${d.lit ? " She can see our light, sir. (darken ship)" : ""}`;
    case "corvette-near": return `The corvette is only ${range} off, sir, ${where}, and standing to ${toward(Number(d.course))}. I don't believe she has seen us.${d.lit ? " (darken ship)" : ""}`;
    case "corvette-away": return d.casting ? `The corvette is casting about, sir, ${where}, ${range} off: she's looking for us where we were.` : `The corvette has gone by, sir: she is ${where}, ${range} off, and standing to ${toward(Number(d.course))}.`;
    case "cask-found": return `There goes the light on our cask, sir. The corvette is up with it, ${where}, ${range} off, and I should like to hear what they are saying.`;
    case "hail": return `The corvette is hailing us, sir, ${where}: what ship is that, and where are we bound?${d.fluent ? " Mr Lisle is ready with an answer, if you please. (hail her in French)" : ""}`;
    case "satisfied": return "She is content with that, sir. She says we are out of our station, and may go to the devil in our own way.";
    case "engages": return `She knows us, sir! The corvette is running out her guns, ${where}. We can fight her, or put her between us and the dark and run. (beat to quarters; or make all sail)`;
    case "moon-soon": return `The moon rises in ${d.minutes === 25 ? "five-and-twenty" : numberWords(Number(d.minutes))} minutes, sir. After that they will see one another, and us.`;
    case "ended": return ended(d);
    default: return "";
  }
}
