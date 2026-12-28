/** What came of a run with the cutter, by degrees, and Mr Lisle's own account of what did it (docs/design/the-cutter-game.md). Pure, read from the `Run`. */
import { knots } from "../../core/units.ts";
import { ashoreCount, type Blow, type Run } from "./run.ts";

/** From the best to the worst. */
export type Degree = "dry" | "wet" | "seen" | "bag lost" | "hurt" | "not landed" | "capsized";
export interface Reckoning { degree: Degree; headline: string; /** His account, a sentence or two to each. */ account: string[]; /** The one thing that did it. */ cause: string; /** What he would do another time. */ another: string }

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen"];
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const about = (v: number): string => COUNT[Math.max(0, Math.round(v / knots(1)))] ?? "ten";
/** A height in feet, as it would be told. */
export const feetHigh = (m: number): string => { const n = Math.max(1, Math.round(m / 0.3048)); return `${COUNT[n]} ${n === 1 ? "foot" : "feet"}`; };

/** The sea that did the most harm before the end, or in the whole run. */
export function worstBlow(r: Run): Blow | null {
  const all = [...new Set([...r.blows, ...r.meeting.map((m) => m.blow)])], late = r.boat.over ? all.filter((w) => r.t - w.t < 14) : all;
  const harm = (w: Blow): number => w.slew / 30 + w.heel / 15 + Math.min(3, w.ran) + w.height;
  return (late.length ? late : all).sort((a, b) => harm(b) - harm(a))[0] ?? null;
}

function capsize(r: Run): { cause: string; another: string } {
  const w = worstBlow(r), out = r.left, deg = (d: number): string => (d > 70 ? "nearly beam-on" : d > 40 ? "half across it" : "a little across it");
  if (r.finish === "lost on the rocks") return { cause: "She was put upon the rocks three times, and the third opened her.", another: "Another time I should keep the two lights in one, and lay her head up against the set to do it." };
  if (!w) return { cause: "She filled under us by degrees.", another: "Another time I should have them bail sooner." };
  if (r.stage === "done" && r.grounded !== null && !out) return {
    cause: "She lay across the sea on the sand, where we had put her ashore, and they came in over her side one after another till she was full and could not be moved.",
    another: "Another time I should have the men walk her round, end on, before anybody thought of the passengers.",
  };
  const sea = `a sea of ${feetHigh(w.height)}`;
  if (!out && w.ran > 0.8 && w.seaward === "stern") {
    const pulled = w.stroke === "pull hard" || w.stroke === "give way";
    return {
      cause: `We were ${pulled ? `pulling ${w.stroke === "pull hard" ? "hard " : ""}for the beach, with ${about(w.toward)} knots on her,` : `still carrying ${about(w.toward)} knots toward the beach`} when ${sea} came up astern, and she went away with it instead of letting it by; with the water going along as fast as she did the steering oar had nothing to bite upon, her bow dug in, and she ${r.boat.over === "end over end" ? "went over it" : r.boat.over === "filled" ? "lay in the break of it till she filled" : "slewed across the sea and went over"}.`,
      another: pulled ? "Another time I should back the oars while the sea was still thirty yards off, let it go under us, and then pull in on the back of it." : "Another time I should give the order to back sooner; she carries her way for four or five seconds after it.",
    };
  }
  if (w.off > 30) return {
    cause: `She lay ${deg(w.off)} when ${sea} broke on her${out ? ", going out" : ""}, and it took her under the side and rolled her.`,
    another: out ? "Another time I should have her bow square to the sea before we shoved off, and keep it there before I thought of speed." : "Another time I should look astern sooner, and have her end on to them before anything else.",
  };
  if (out && w.slew > 45) return { cause: `She had not way enough to go through ${sea}; it stopped her, carried her bow back, and laid her across the next of it.`, another: "Another time I should save the men's breath on the beach and have her pulling hard to meet it." };
  const set = r.blows.concat(r.meeting.map((m) => m.blow)).filter((o, i, all) => o.heavy && r.t - o.t < 30 && all.indexOf(o) === i).length;
  if (r.boat.over === "filled" && out && set > 1) return {
    cause: `We came off into the middle of a set. ${cap(COUNT[Math.min(9, set)]!)} of them broke over the bow, one behind another, faster than we could bail, and the last filled her.`,
    another: "Another time I should lie inside of the break till the set has spent itself, and go out through it in the smooth.",
  };
  if (r.boat.over === "filled") return {
    cause: `She met them just where they break, and they came in over the ${w.seaward} faster than we could bail, till she was full to the thwarts.`,
    another: "Another time I should lie outside of the break or be well within it, and never stop her in the place where they fall.",
  };
  return { cause: `She was slewed by ${sea} until she lay across it, and it rolled her over.`, another: "Another time I should hold her square to it, and give up the way she had sooner than the square." };
}

export function reckon(r: Run): Reckoning {
  const landed = ashoreCount(r), over = r.finish === "over" || r.finish === "lost on the rocks", account: string[] = [], w = worstBlow(r);
  const degree: Degree = over ? "capsized" : landed < 4 ? "not landed" : r.hurt.length > 0 || r.drowned > 0 ? "hurt" : r.bag === "lost" ? "bag lost" : r.seen !== null ? "seen" : r.passengers.some((p) => p.knocked) || r.soaked || r.worst.landing > 260 ? "wet" : "dry";
  const headline = { dry: "Landed dry, and nobody the wiser", wet: "Landed, and wet through", seen: "Landed, and seen", "bag lost": "Landed, and the bag lost", hurt: "Landed, and a man hurt", "not landed": landed === 0 ? "Not landed" : `Landed ${COUNT[landed]} of the four`, capsized: "The cutter lost" }[degree];
  let cause: string, another: string;
  if (over) {
    ({ cause, another } = capsize(r));
    account.push(cause);
    const men = r.drowned;
    account.push(`${men === 0 ? "Everybody who was in her came ashore" : `${cap(COUNT[men]!)} of those who were in her ${men === 1 ? "was" : "were"} drowned, and the rest of us came ashore`}${r.bag === "lost" ? ", but the abbé's bag is gone" : ""}, and we must lie among the rocks till the ship can send for us tomorrow night.`);
  } else if (r.finish === "gave up" && landed === 0) {
    cause = "I did not like the look of the surf, and brought them back."; another = "Another time I should lie longer off the break, and count two whole sets before I made up my mind.";
    account.push(`${cause} The friends will show their lights again tomorrow, if nobody has asked them what they were about tonight.`);
  } else {
    const knocked = r.passengers.filter((p) => p.knocked).length;
    cause = r.hurt.length ? `A man was ${r.hurt[0]!.how}.` : r.bag === "lost" ? "A sea took the abbé off his feet, and the bag out of his hand." : r.seen !== null ? "The man on the cliff saw our oars." : knocked ? `${cap(COUNT[knocked]!)} of them ${knocked === 1 ? "was" : "were"} knocked down in the shallows.` : r.worst.landing > 260 && w ? `She shipped a deal of water from a sea of ${feetHigh(w.height)}.` : "Every sea that mattered went under her with her oars backed or her bow to it.";
    account.push(landed === 4 ? `All four are ashore${knocked ? `, ${knocked === 4 ? "every one of them" : COUNT[knocked]} the wetter for being knocked down on the way` : r.worst.landing > 260 ? ", having sat to the waist in what we shipped coming in" : ", and dry above the knee"}, and the friends had them away up the path before we had the oars out.` : `${landed ? cap(COUNT[landed]!) : "None"} of the four ${landed === 1 ? "is" : "are"} ashore, and I have brought the others back.`);
    account.push(r.bag === "lost" ? "The abbé's bag is lost, with the letters in it, and I cannot say who may pick it up along the shore in the morning." : r.soaked ? "The abbé's bag went into the surf and was got out again, and he was drying the letters inside his shirt when I last saw him." : landed >= 3 ? "The abbé has his bag." : "The bag is still with us.");
    if (r.hurt.length) account.push(`${cap(COUNT[Math.min(14, r.hurt.length)]!)} hurt: ${r.hurt.map((h) => h.how).join("; ")}.`);
    if (r.seen !== null) account.push(`The man on the cliff made us out ${r.left && r.t - r.seen < 60 ? "as we were coming away" : "before we had done"} and gave the alarm, so that they will be looking along this shore for some days.`);
    if (!r.left) account.push("We were ten minutes about it, and the most of them upon the sand, before I had her afloat again.");
    if (r.cut || r.kedge) account.push("I left the kedge behind, and some fathoms of good line for them to find at low water.");
    const how = { dry: "I should not wish to do it better.", wet: !knocked && !r.soaked ? "Another time I should not stop her in the place where they fall, but lie outside of it or go on through." : "Another time I should send them over just after a sea has run up the sand, and not before one.", seen: "Another time they shall lie on their oars whenever the lantern stops, and be off the beach before it comes back.", "bag lost": "Another time the abbé goes over on the back of a sea, when the water is running out.", hurt: "Another time I should keep her end on to them, and nobody in the water on the shore side of her.", "not landed": "Another time I should have them over the side quicker.", capsized: "" }[degree];
    another = how;
  }
  if (r.struck.length && r.finish !== "lost on the rocks") account.push(`She struck ${r.struck.length === 1 ? "once" : "twice"} on the rocks, being out of the line of the lights, and the carpenter will want a day with her.`);
  account.push(another);
  return { degree, headline, account, cause, another };
}
