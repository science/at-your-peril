/**
 * The pilot's words (T219): Jean Renouf of Jersey, a free trader of fifty, plain and short. He says "Captain", as a man who is
 * not of the ship, and never "sir"; the fact first, then what he would do, and leaves it there
 * (docs/references/period-language.md, sections 1 to 3). Every line is invented.
 */
import * as Maths from "../core/maths.ts";
import { onSandWords } from "./sand-words.ts";
import { compassWords } from "../core/angles.ts";
import { aboutTimeWords, tillWords } from "../core/clock.ts";
import { byEye, rangeWords } from "../core/distance.ts";
import { aboutWords, numberWords, withinWords } from "../core/words.ts";
import { orderedDistanceWords } from "../orders/bearing-words.ts";
import type { FindingKind } from "../orders/findings.ts";
import type { OrderSpec } from "../orders/types.ts";
import type { PilotNow } from "../orders/pilot-counsel.ts";
import { fathomWords } from "../orders/lead.ts";
import { rateWords, setTowards } from "../orders/tide-set.ts";
/** So many minutes behind it, she comes to the bar as the water does. ESTIMATE. */
const AS_IT_COMES = 8;
const minutesWords = (n: number): string => (n <= 1 ? "a minute" : `${numberWords(n)} minutes`);

type Facts = Record<string, string>;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const away = (f: Facts) => `${rangeWords(byEye(Number(f.nm)))} ${compassWords(Number(f.bearing))} of us`;

/** "a hundred", "a hundred and forty", "a thousand and twenty", "twelve hundred": past what `numberWords` says in words. */
/** How wide the wet sand, as he says it: by the fathom, and past half a mile (507 fathoms) by the mile. */
export const sandOff = (fathoms: number): string => fathoms < 460 ? `${hundreds(fathoms)} fathoms` : fathoms < 700 ? "half a mile" : fathoms < 900 ? "three quarters of a mile" : fathoms < 1150 ? "a mile" : "more than a mile";
const hundreds = (n: number): string => {
  const h = Math.floor(n / 100), rest = n % 100 ? ` and ${numberWords(n % 100)}` : "";
  return h === 0 ? numberWords(n) : `${h === 1 ? "a hundred" : h === 10 ? "a thousand" : `${numberWords(h)} hundred`}${rest}`;
};

/** The water and the ground he would let go in: "There's nine fathoms here, and sand". */
export const holdingWords = (f: Facts): string => `There's ${numberWords(Number(f.fathoms))} fathoms here${f.bottom === "unknown" ? "" : `, and ${f.bottom}`}`;

/** What he would have done about a danger, put to the captain. */
function hisAsk(p: OrderSpec | null | undefined, f: Facts): string {
  if (!p) return "";
  if (p.kind === "steer" && f.alter) return ` I'd come ${f.alter}. Shall we?`;
  if (p.kind === "steer") return ` I'd steer ${compassWords(p.heading)}. Shall we?`;
  if (p.kind === "heave-to") return " I'd heave her to. Shall we?";
  if (p.kind === "under-way") return " I'd fill and stand off. Shall we?";
  return " Shall we see to it?";
}

/** A finding as he says it: his own kinds, and those of the master's he speaks for (`PILOTS_MATTERS`). */
export function pilotWords(kind: FindingKind, f: Facts, proposal?: OrderSpec | null): string {
  switch (kind) {
    case "shoal-water": {
      const fm = Number(f.fathoms), water = fm <= 0 ? "it dries" : `no more than ${fathomWords(fm).toLowerCase()}`;
      return `${f.known ? `That's ${f.known} ahead` : "Shoal water ahead"}, Captain: ${water}, and ${rangeWords(Number(f.metres) / 1852)} off.${hisAsk(proposal, f)}`;
    }
    case "setting-down":
      return `She's setting down on ${f.ground === "land" ? "the land" : "the shoal"}, Captain, and she'll be on it in ${aboutWords(Number(f.seconds))}.${f.how === "anchor" ? ` ${holdingWords(f)}: I'd let go the anchor, with the boat to ${f.boat}${f.boat === "wait" ? " for" : ""}. Shall we?` : hisAsk(proposal, f)}`;
    case "losing-water":
      return `This water won't stay for you, Captain: ${f.stern ? "her stern may be on the bank" : "she'll sit down here"} in ${aboutWords(Number(f.seconds))}.`;
    case "pilot-chart": {
      if (f.cove === "yes") return `I've pencilled your chart, Captain: the ledge off the west point${f.mended === "yes" ? ", which runs farther than he drew it" : ""}; the rock to the east, that covers at half tide; how far the beach dries; and the clear water up the middle.`;
      const put = Number(f.put), gone = Number(f.gone), rocks = (n: number) => `${numberWords(n)} rock${n === 1 ? "" : "s"}`;
      return `I've pencilled your chart, Captain: ${[put ? `${rocks(put)} put where ${put === 1 ? "it is" : "they are"}` : "", gone ? `${rocks(gone)} rubbed out that ${gone === 1 ? "is" : "are"} not there` : ""].filter(Boolean).join(", and ")}.`;
    }
    case "pilots-ground": {
      const water = Number(f.fathoms) <= 0 ? (f.covered === "yes" ? "It's covered now, and you'll not see it" : "It shows now") : `There's ${fathomWords(Number(f.fathoms)).toLowerCase()} on it at low water, and nothing to see`;
      return `${upper(f.name!)} is ${away(f)}, Captain, or near it. ${water}. I'd give it room.`;
    }
    case "set-off-course": {
      const set = `The tide sets ${setTowards(Number(f.toward))} here, Captain, ${rateWords(Number(f.kn))}`;
      const good = `steering ${compassWords(Number(f.course))} she'll go ${compassWords(Number(f.good))}`;
      return `${set}: ${good}. ${f.steer ? `Steer ${compassWords(Number(f.steer))}, if you want to go ${compassWords(Number(f.course))}.` : "She can't lie high enough to stem it."}`;
    }
    case "tide-against":
      if (f.sand) return `It's near the top of the tide, Captain. By ${aboutTimeWords(Number(f.by))} there'll be ${sandOff(Number(f.sand))} of wet sand ${f.off === "yes" ? "between them and the boat" : "to carry them over"}. I'd ${f.off === "yes" ? "have them off" : "put them in"} before the most of it goes.`;
      return `The tide turns against you in ${aboutWords(Number(f.seconds))}, Captain, and then it sets ${setTowards(Number(f.toward))}, ${rateWords(Number(f.kn))}. You're ${aboutWords(Number(f.pull))} from ${f.place} as she goes: more sail, or anchor and wait for the next.`;
    // The nearer mark is the one to follow (the-pilots-channel.md): he says what he sees, and which way that sends her.
    case "off-the-line": {
      if (f.dark) return `I've lost the marks, Captain. The pool was ${rangeWords(Number(f.m) / 1852)} on when I had them last, and ${f.go ? `the rock was out to the ${f.go} of the mill` : "they were in one"}. Go on by the compass: steer ${compassWords(Number(f.steer))}. I can't tell you more than that. Keep the lead going: the deeper water is the channel.`;
      const out = `the rock's out to the ${f.go} of the mill`, steer = f.by ? `her full and by on the ${f.by} tack` : compassWords(Number(f.steer)), have = f.by ? "keep" : "steer", sand = f.near ? `, and the sand's close to the ${f.toward === "east" ? "west" : "east"} of you` : "";
      if (f.late) return `They're open, Captain: ${out}, and they're too wide open for her to win back to the line before the sand. Put her about and stand out, and come at it again from the ${f.toward}ward.`;
      // As near as she will lie to where he wants her (T284: he called for a course that the master said she'd not lie).
      if (f.by && f.away) return `They're open yet, Captain: ${out}${sand}. More to the ${f.toward}, as near as she'll lie: ${have} ${steer} till they're ${f.toward === "east" ? "near one" : "in one"}, and then come to the line.`;
      if (f.away) return `${compassWords(Number(f.away)).replace(/^./, (x) => x.toUpperCase())} won't bring them together, Captain: ${out} yet${sand}. Steer ${steer} till they're ${f.toward === "east" ? "near one" : "in one"}, and then come to the line.`;
      if (f.near) return `They're open yet, Captain: ${out}${sand}. More to the ${f.toward}, and now: ${have} ${steer} till they're ${f.toward === "east" ? "near one" : "in one"}.`;
      if (f.toward === "east") return `They're opening, Captain: ${out}. The west is the side to be on, but that's far enough. A little more to the east: ${have} ${steer} till they're near one.`;
      return `They're opening, Captain: ${out}. That's the bank she'd not come off, with the wind on to it. Follow the rock: more to the ${f.toward}. ${upper(have)} ${steer} till they're in one.`;
    }
    case "near-entry": return `We're not far off the entry now, Captain, by my eye, and I can't put it nearer than that. Set the sextant to ${f.deg} degrees, and bring the spire to the tree in it. When they meet, look at the rock and the mill: if those are in one as well, that's the place. (Alt+X for the sextant)`;
    case "coming-in-one": return `They're coming in one, Captain: ${f.by ? `keep her full and by on the ${f.by} tack` : `steer ${compassWords(Number(f.steer))}`} now, and hold them so.`;
    case "pool-near":
      // The reading and the moment are the captain's (T270), and nobody names the place (the user, 2026-12-29).
      if (f.near) return `We're nearing the pool, Captain, by my eye, and I can't put it closer. The sextant will show it: ${f.want} degrees from the spire to the mill, with the white rock and the mill in one. That's the place to let go.${f.way ? " Have the sail off her now: let go with this way on her and the cable'll part. (take in all sail)" : ""} (Alt+X for the sextant)`;
      if (f.past) return `We're through the middle of the pool, Captain, and she has way on her yet: the spire's ${f.now} degrees from the mill, and it shoals fast from here. Let go now, or she'll be on the beach. (let go the anchor)`;
      if (f.stopped) return `She's lost her way, Captain, and the wind will have her on the bank if she lies so. Look to the sextant. If the spire's between ${Number(f.want) - 4} degrees and ${Number(f.want) + 4} from the mill, let go here. If it's less, get sail on her and stand on: there's no room to turn her here. (let go the anchor; or set the topsails)`;
      // In the dark, by the log.
      if (f.there && f.log) return `By the log we should be in the pool, Captain. ${f.way ? "Get the sail off her (take in all sail), and let go (let go the anchor)." : f.told ? "Let go the anchor now. (let go the anchor)" : "Shall we let go the anchor?"}`;
      return `By the log the pool's ${rangeWords(Number(f.m) / 1852)} on, Captain. I'd have the sail off her now: let go with this way on her and the cable'll part, or she'll run through on to the beach. (take in all sail)`;
    case "on-the-bar":
      if (f.out === "log") return "By the log you're over the bar, Captain, and well clear of it, though I've no cast of the lead to prove it by.";
      if (f.out) return `You're over the bar, Captain, and clear of it: ${f.fathoms ? `the lead gives ${fathomWords(Number(f.fathoms)).toLowerCase()}` : "the lead finds no bottom"}. It deepens all the way from here.`;
      return `You're coming over the bar, Captain, and it's the least water you'll have. The pool's ${rangeWords(Number(f.m) / 1852)} on yet, where the spire's ${f.want} degrees from the mill.`;
    case "short-of-pool": return `${f.bar ? "This is the bar, Captain, and not the pool. It's the least water in the channel, and there's no room to turn her" : "We're short of the pool, Captain. There's near as much water here, but there's no room: at anchor she'd lie with her stern to the bank, and you'd have hard work to turn her head out again. The pool is wide enough to turn her in, and the boats have less far to pull"}. The pool's ${rangeWords(Number(f.m) / 1852)} on. The spire's ${f.now} degrees from the mill, and it's ${f.want} you want. Will you let go the anchor all the same? (yes; or no, to stand on)`;
    case "on-the-sand": return onSandWords(f);
    case "bar-water":
      if (f.early) return `There's no water on the bar for her yet, Captain, nor will be till ${aboutTimeWords(Number(f.early))}: stand on, and you'll put her on it. Put her about and stand out, and come back to the entry then.${f.standOff ? ` (${f.standOff})` : ""}`;
      if (f.weigh) return `There'll be water on the bar for her by the time she's under way and up to it, Captain, and the light will show us the marks till ${aboutTimeWords(Number(f.light))}. Shall we weigh, and stand in for the entry?`;
      if (f.open) {
        const light = `the light will show us the marks till ${aboutTimeWords(Number(f.light))}`, back = Number(f.back), wet = Number(f.wet);
        if (f.now) return `There's water on the bar for her now, Captain, and ${light}. Shall we stand in for the entry?`;
        // The hour first, by the clock, and then why he speaks before it: twice a captain with another hour in his head took the call for far too early (T267).
        return `There'll be water on the bar for her at ${aboutTimeWords(Number(f.open))}, Captain, and ${f.lies ? "once she has filled, and has her way on her, " : ""}it will take about ${minutesWords(back)} to work her back to it by the entry. If we ${f.lies ? "fill" : "go"} now, ${back - wet <= AS_IT_COMES ? "she'll come to the bar as the water does" : "the water will be there before her"}, and ${light}. Shall we stand in for the entry?`;
      }
      return f.from ? `There's not the water on the bar for her yet, Captain. I'd not cross it before ${aboutTimeWords(Number(f.from))}. Stand off to windward again, and come back to it then: if she lies to, the tide will set her past it.${f.standOff ? ` (${f.standOff})` : ""}`
        : `Mind the bar, Captain. There's water on it for you till ${tillWords(Number(f.until))}, and after that you're here till morning.`;
    default: return "";
  }
}

/** How the tide sets and till when, as he has it. */
export function pilotTideWords(n: PilotNow): string {
  if (n.set.kn < 0.25) return "There's no stream to speak of here now.";
  return `The tide sets ${setTowards(n.set.toward)}, ${rateWords(n.set.kn)}${n.set.turns !== undefined ? `, till ${aboutTimeWords(n.set.turns)}` : ""}.`;
}

/** Hove to in a stream that carries her (tide-set.ts, `SetHoveTo`), or beating against one and gaining nothing (`SetStemsUs`). */
export function pilotSetWords(type: "SetHoveTo" | "SetStemsUs", d: Record<string, unknown>, turnsAt?: number): string {
  if (type === "SetHoveTo") return `She'll not lie here, Captain: the tide will take her ${orderedDistanceWords(Number(d.kn))} ${setTowards(Number(d.toward))} in the hour.`;
  const wait = turnsAt === undefined ? "anchor, and wait for it to turn" : `anchor, and wait for it to turn, ${aboutTimeWords(turnsAt)}`;
  return `You're gaining nothing against this tide, Captain. ${d.more ? `More sail, or ${wait}.` : `I'd ${wait}.`}`;
}

/** The master, asked for a pilot she has not. */
export const NO_PILOT = "We've no pilot aboard, sir: I can give you what the chart and the lead say.";

/** "What does the pilot say?": the place, the tide, the ground about her, in that order. */
export function pilotNowWords(n: PilotNow): string {
  const said: string[] = [];
  const near = (p: { bearing: number; nm: number }) => `${rangeWords(byEye(p.nm))} ${compassWords(p.bearing)} of us`;
  if (n.place) said.push(`${upper(n.place.name)}'s ${near(n.place)}, Captain. I'd not swear to it within ${withinWords(n.doubt)}.`);
  else said.push(`I'd not swear to where she is within ${withinWords(n.doubt)}, Captain.`);
  said.push(pilotTideWords(n));
  if (n.ground) said.push(`Mind ${n.ground.name}: ${near(n.ground)}.`);
  return said.join(" ");
}

/** The land or a rock made out in the dark, or one mark by day, and her place by it. */
export function pilotFixWords(d: Record<string, unknown>): string {
  const how = d.how === "breaks" ? "I can hear the sea on it" : d.how === "dark" ? "against the sky" : "plain enough", marks = d.marks as string[];
  const dx = Number(d.dx ?? 0), dy = Number(d.dy ?? 0), nm = Maths.hypot(dx, dy) / 1852;
  const moved = nm > 0 ? ` That puts us ${rangeWords(nm)} ${compassWords((Maths.atan2(dx, dy) * 180) / Math.PI)} of where your master had her.` : "";
  if (marks.length > 1) return `That's ${marks[0]}, Captain, against the sky, and that's ${marks[1]}. I'd put us within ${withinWords(Number(d.doubt))} by the two.${moved}`;
  return `That's ${marks[0]}, Captain, ${how}, bearing ${compassWords(Number(d.bearing))}: ${rangeWords(byEye(Number(d.nm)))} off, or near it.${moved}`;
}
