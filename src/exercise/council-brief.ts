/**
 * What is pencilled on the chart itself of a note of the council (docs/design/the-council.md, "On the chart"; T321): a few words, at the place that it is of, as it is said. They are read an hour later with nothing beside them, so each says by itself what it is about, and nothing that was not said. The note in full (council-notes.ts) is read when the place is
 * pointed at, and afterwards beside the place on the week's page. It is made from the note's name, and so nothing more is kept in a save, and the notes of an older one have it too.
 */
import { numberWords } from "../core/words.ts";
import type { CouncilNote } from "./council-notes.ts";
import type { Against } from "./council-plans.ts";

/** What each man has to say of each place, by its name there (council-notes.ts, OF_PLACES), in the fewest words that can be understood by themselves. `{miles}`: as many as the note has; `{who}`: the man. */
const BRIEF: Readonly<Record<string, readonly string[]>> = {
  "ground-brehat": ["rocks for a league, hard tide", "more rocks than we knew of"], "ground-saint-quay": ["a bank of rock: boats only", "safe water outside the bank"],
  "ground-saint-brieuc": ["sand: dries out for miles", "no water here half the day"], "ground-erquy": ["a flat runs two miles out", ""], "ground-frehel": ["deep water close to the land", "go close in, but for the castle"],
  "ground-saint-cast": ["good sand, open to the NE", "nothing to hurt her in the bay"],
  "lieutenant-brehat": ["they'd not expect us here", "{who} could ask the islanders"], "lieutenant-saint-quay": ["in and out between two and six", "a chapel light to steer by"], "lieutenant-saint-brieuc": ["on the road, Paris to Brest", "a regiment to send after us"],
  "lieutenant-erquy": ["beach known; leave it alone", ""], "lieutenant-frehel": ["the castle has a drawbridge", "might surrender if summoned"], "lieutenant-saint-cast": ["no guns here, by the chart", "only fishing boats, perhaps"],
  "lieutenant-been-erquy": ["{who} knows the way up", "they'd know us again"],
  "orders-brehat": ["{miles} miles from the cove", "a gun is heard along the coast"], "orders-saint-quay": ["{miles} miles from the cove", "on the post road: news travels"], "orders-saint-brieuc": ["the soldiers live here", "a garrison here"],
  "orders-erquy": ["too near the cove", "leave it quiet all the week"], "orders-frehel": ["only {miles} miles from the cove", "very strong: have we the men?"], "orders-saint-cast": ["{miles} miles beyond the cove", "they remember a landing here"],
  "orders-been-erquy": ["waked by us already", "let it go to sleep again"],
  "pilot-brehat": ["pilots all: spare their boats", ""], "pilot-saint-quay": ["Binic: ships laid up all winter", "bank on left, church over mole"], "pilot-saint-brieuc": ["Le Légué dries twice a day", ""],
  "pilot-erquy": ["new guns, and a new gunner", "Dahouët: a crack in the rocks"], "pilot-frehel": ["few men, but a thick wall", "red-hot shot in half an hour"], "pilot-saint-cast": ["the English landed here once", "a good beach, and one house"],
  "y-beaten": ["we found them awake"], "y-spiked": ["a smith is mending the guns"], "y-failed": ["she had her nettings up"], "y-aground": ["the tide lost her for us"],
};
type Brief = string | readonly (readonly [RegExp, string])[];
/** What is said against a thing, by why (council-plans.ts, `Objection`), and where that is not enough by what the note says of it. */
const AGAINST: Readonly<Record<Against, Brief>> = {
  "sitting-up": "they expect us here", "no-landing": "too much sea today", "lee-shore": "wind on the land", "near-the-cove": "too near the cove", awake: [[/horseman/, "they've been warned"], [/seen us off/, "they beat us off before"], [/soldiers/, "soldiers, it is said"], [/turned out/, "they turn out for us"], [/./, "a vessel guards it"]],
  late: "too late in the week", hurt: "we have men hurt", "long-way": [[/day would be gone/, "all day to get there"], [/./, "a long way to go"]], "all-night": "a day and a night off", "prize-crew": "needs a prize crew", forbidden: "against our orders", "wakes-them": "we'd be seen looking",
  "shoal-water": [[/shoal/, "shoal water for her"], [/./, "bad water by night"]], "nobody-looked": "not looked into yet", "only-paint": "a show breaks nothing", "a-day-lost": "a day lost", cable: "too near the cove", "men-on-a-beach": [[/long pull/, "a long pull by night"], [/./, "would cost us men"]],
  "for-nothing": "the week ends on nothing", "back-in-time": [[/leaves/, "leaves little time over"], [/promise/, "might be back too late"], [/./, "too late for the cove"]], "seen-already": "looked into already",
};
/** What a man proposes, by the name of his plan and by the note of it. */
const DOES: readonly (readonly [RegExp, string])[] = [[/^(feint-)?raid-/, "would raid the battery"], [/^look/, "would look in"], [/^(feint-|show)/, "would show her off it"], [/^stand/, "would stand here tonight"], [/^beach/, "would see the beach"], [/^speak/, "would send a man"], [/^(offing|anchorage)/, "would lie quiet first"]];
/** What was settled before, and how it stands now. */
const STANDS: readonly (readonly [RegExp, string])[] = [[/still stands/, "what we settled still stands"], [/only spoken of/, "spoken of for next, not settled"], [/with this wind\.$/, "must wait for another wind"], [/too much sea/, "must wait for the sea"], [/by dark/, "must wait: too far by dark"], [/corvette/, "the corvette was here"], [/hands left/, "too few hands left for it"], [/too late/, "too late for it now"], [/must wait/, "must wait for the weather"], [/./, "they expect us here now"]];
const first = (ways: readonly (readonly [RegExp, string])[], words: string): string | undefined => ways.find(([re]) => re.test(words))?.[1];

/** So many letters go into the room that is kept for a line. */
export const LINE_MOST = 32;
/** How a man is called in a note: with no "Mr", for want of room. */
const plain = (name: string): string => name.replace(/^(Mr|M\. de|the) /i, "").replace(/^./, (c) => c.toUpperCase());
const HOURS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** An hour as a note has it ("a quarter to eleven in the evening"), in figures: "10.45 pm". */
export function inFigures(words: string): string | undefined {
  const it = /(noon|midnight)|(?:(a quarter past|half past|a quarter to) )?(\w+)(?: o'clock)? (?:in the (morning|forenoon|afternoon|evening)|at night)/.exec(words); if (!it) return undefined; if (it[1]) return it[1];
  const n = HOURS.indexOf(it[3]!) + 1; if (!n) return undefined; const to = it[2] === "a quarter to", h = to ? ((n + 10) % 12) + 1 : n, part = it[4] === "morning" || it[4] === "forenoon" ? "am" : "pm";
  return `${h}${to ? ".45" : it[2] === "half past" ? ".30" : it[2] ? ".15" : ""} ${part}`;
}

/** What is pencilled of it, or undefined for a note of no one place. */
export function briefOf(n: Pick<CouncilNote, "id" | "at" | "by" | "words">): string | undefined {
  if (!n.at) return undefined;
  const [key, i] = n.id.split("#") as [string, string?], ways = BRIEF[key], who = plain(n.by);
  if (ways && i !== undefined) return ways[Number(i)]?.replace("{who}", who).replace("{miles}", () => /(\S+) miles/i.exec(n.words.replace(/^Only /, ""))?.[1]?.toLowerCase() ?? "some") || undefined;
  if (n.id === "overnight") return "off it at daylight if we go now";
  if (n.id === "stands") return first(STANDS, n.words);
  if (n.id === "farthest-brehat") return `${/: (.+) miles/.exec(n.words)?.[1] ?? numberWords(20)} miles from the cove`; if (n.id === "farthest-saint-cast") return "farthest beyond the cove";
  if (n.id.startsWith("beaten-")) return "they beat us off here"; if (n.id.startsWith("corvette-")) return "the corvette was off it";
  if (n.id.startsWith("told-")) { const vessel = /gun-boat/.test(n.words) ? "gun-boat" : "privateer", where = /was in (.+?) three weeks ago/.exec(n.words)?.[1]; return where && n.id !== `told-${n.at}` ? `${vessel} in ${where}, weeks ago` : `${vessel} here three weeks ago`; }
  if (n.id.startsWith("hours-of-")) { const boats = /boats in at (.+)/.exec(n.words)?.[1], at = inFigures(boats ?? /off it at (.+)/.exec(n.words)?.[1] ?? ""); return at ? `${who}: ${boats ? "boats in at" : "off it at"} ${at}` : `${who}: he gave his hours`; }
  const [, plan, does] = /^plan-([a-z]+)-(.+)$/.exec(n.id) ?? [], why = (Object.keys(AGAINST) as Against[]).filter((w) => n.id.startsWith(`against-${w}-`)).sort((a, b) => b.length - a.length)[0];
  if (plan && does) { const into = /^look/.test(does) && /look into ([^:.,]+)/.exec(n.words)?.[1], ship = /^take/.test(does) && /cut out the (?:\w+ )?(lugger|gun-boat|brig|chasse-marée)/.exec(n.words)?.[1], fuller = into ? `${who} would look into ${into}` : ship ? `${who} would cut out the ${ship}` : /^take/.test(does) ? `${who} would cut her out` : ""; return fuller && fuller.length <= LINE_MOST ? fuller : `${who} ${/^take/.test(does) ? "would cut her out" : first(DOES, does) ?? "would go there"}`; }
  const b = why && AGAINST[why]; return b ? `${who}: ${typeof b === "string" ? b : first(b, n.words)}` : undefined;
}
