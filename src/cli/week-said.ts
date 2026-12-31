/**
 * What is typed at the week's chart (docs/design/the-council.md, C1): a place by its number or its name, or the day's
 * choice outright ("raid erquy", "look into binic", "cut out the lugger"). The day's choice is the game's control and not
 * an order at sea, so it is read here and does not go through the order parser (the-week.md, Decided here 7). The words
 * of every choice, as the chart offers it, are read as that choice: the page sends them back (scene-server.ts).
 */
import { place } from "../coast/places.ts";
import type { ChartPlace, Thing, WeekChart } from "../exercise/week-chart.ts";
import { dayName, firstLieutenantAway } from "../exercise/week-day.ts";
import { shortOfHands } from "../exercise/royalists.ts";
import { patrolWords } from "../exercise/week-patrols.ts";
import type { Week } from "../exercise/week.ts";

/** What was meant: a place to be looked at on the chart, a thing to be done, or neither. `why`: what was asked cannot be done there, and why. `told`: it cannot be done anywhere, and he named no place. */
export type Said = { place: ChartPlace; why?: string } | { thing: Thing } | { told: string } | null;

/** Words as they are compared: small letters, no accents, no points or hyphens, and no articles. */
export function plain(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/d'(?=\w)/g, "").replace(/[^a-z0-9]+/g, " ").replace(/\b(the|a|an|sir|please)\b/g, " ").replace(/\bst\b/g, "saint").replace(/\s+/g, " ").trim();
}

/** What goes before an order and is no part of it: "well, then we'll go in tonight and"; and the hour, for every raid is by night. */
const LEAD = /^(well|very well|no|yes|then|so|and|right|all right|gentlemen|now|(we|i) (ll|will|shall|would|d|want to|mean to|wish to|should like to|have a mind to)|let us|let s|let me|have|you may|go in and|go in to|go and|stand in and|go)\b ?/;
function bare(line: string): string {
  let s = line.replace(/\b(tonight|today|this (evening|morning|night)|by (night|day)|after dark|at once|gentlemen|then)\b/g, " ").replace(/\s+/g, " ").trim();
  for (let was = ""; was !== s; ) { was = s; if (!/^go in against\b|^go after\b/.test(s)) s = s.replace(LEAD, "").trim(); }
  return s;
}

type Verb = "show" | "look" | "raid" | "take";
/** The verbs by which each kind of day is asked for; the first that fits is taken. */
const VERBS: readonly [Verb, RegExp][] = [
  ["take", /^(cut out|go after|take|capture)\b|\b(convoy|privateer|lugger|gun ?boat)\b/],
  ["raid", /^(raid|attack|assault|storm|destroy|blow up|burst|spike|burn|land at|land (our )?(party|men|people)|go in against)\b/],
  ["look", /^(look|reconnoitre|reconnoiter|scout|examine|spy)\b/],
  ["show", /^(show|stand in|parade|be seen)\b/],
];

const has = (line: string, name: string) => ` ${line} `.includes(` ${plain(name)} `);

/** The names a place goes by: the district's and those of all that is marked in it. */
const namesOf = (p: ChartPlace) => [p.name, ...p.marks.map((m) => m.name)];

/** The place a line names; the longest name in it, for "Saint-Brieuc" is not "Saint-Quay" nor "Cap d'Erquy" the town. */
export function placeIn(chart: WeekChart, line: string): ChartPlace | null {
  const named = chart.places.flatMap((p) => namesOf(p).filter((n) => has(line, n)).map((n) => ({ p, size: plain(n).length })));
  return named.sort((a, b) => b.size - a.size)[0]?.p ?? null;
}

/** A lookout post spoken of, and not the battery beside it. */
const POST = /^(?!.*\b(battery|guns|fort)\b).*\b(lookout|look out|signal|post|smoke|beacon)\b/;
/** What each kind of day needs that a place may not have. */
const NOT_THERE: Record<Verb, (p: ChartPlace, line: string, week: Week) => string> = {
  show: (p) => `She cannot be shown off ${p.name} today.`,
  look: (p) => (p.marks.some((m) => m.harbour) ? "Which harbour?" : `The chart gives no harbour at ${p.name} to look into.`),
  raid: (p, line, week) => (POST.test(line)
    ? `${speaks(week)}: The lookout post, sir? It's a hut and a heap of furze${p.marks.find((m) => m.post)!.name === p.name ? "" : ` on ${p.marks.find((m) => m.post)!.name}`}, and they'd have cut another heap by the next night. I'd not land men for it.${p.marks.some((m) => m.battery && !m.destroyed) ? " The battery's another matter." : " There's no battery there to make it worth their while."}`
    : p.marks.some((m) => m.battery && !m.destroyed) ? (p.why ?? (shortOfHands(week) ? `${speaks(week)}: We've not the hands to land a party, sir, and work the ship as well.` : `${speaks(week)}: There's too much sea on the shore for a boat today, sir, and there's only today to do it in.`))
    : p.marks.some((m) => m.destroyed) ? `The battery at ${p.name} is destroyed already.` : `The chart gives no battery at ${p.name}.`),
  take: noneToTake,
};
const speaks = (week: Week) => (firstLieutenantAway(week) ? "Master" : "First lieutenant");
/** Why no vessel can be cut out there, of the harbour that was named, by what the ship has seen of it. */
function noneToTake(p: ChartPlace, line: string, week: Week): string {
  const harbours = p.marks.filter((m) => m.harbour), named = harbours.find((m) => has(line, m.name)) ?? (harbours.length === 1 ? harbours[0] : undefined), at = named?.name ?? p.name, says = speaks(week);
  if (/\b(newfoundland|laid up)\b/.test(line)) return `${says}: The Newfoundland ships, sir? They're on the sand at Binic until the spring, with their topmasts down and not a sail in them. It would want a hundred horses.`;
  if (/\b(coasters?|fishing boats?|boats)\b/.test(line) && !/\bgun ?boat\b/.test(line)) return `${says}: A coaster, sir? She'd have firewood in her, or cider, and there'd be a widow in it before we'd done. She isn't worth the men.`;
  if (named && week.temptations.some((t) => t.harbour === named.id && t.state === "taken")) return `${says}: We've had her out of ${at} already, sir, and there was nothing else lying there.`;
  const looks = week.log.filter((l) => l.outcome === "looked" && l.choice.kind === "look" && (named ? l.choice.harbour === named.id : l.choice.district === p.id)), met = week.log.filter((l) => l.met?.patrols?.length && "district" in l.choice && l.choice.district === p.id && (!named || l.choice.kind !== "look" || l.choice.harbour === named.id)).at(-1);
  if (met) { const one = met.met!.patrols!.length === 1; return `${says}: We saw ${patrolWords(met.met!.patrols!)} off ${at} on ${dayName(met.day, false, week.first).split(" ")[0]}, sir, but ${one ? "she was" : "they were"} under sail, and not at anchor. The boats would never come up with ${one ? "her" : "them"}, and ${one ? "she" : "they"} would see us the whole way. Find me one asleep at her moorings, and I'll fetch her.`; }
  if (!looks.length) return harbours.length ? `${says}: Nobody has looked into ${named ? at : harbours.map((h) => h.name).join(" or ")}, sir, and we can't cut out what we haven't seen.` : `${says}: There's no harbour at ${at} by the chart, sir, for anything to be lying in.`;
  return `${says}: We looked into ${at} on ${dayName(looks.at(-1)!.day, false, week.first).split(" ")[0]}, sir, and nothing lay there that was worth the boats.`;
}

/** `strict`: only an order whose place is named, or that needs none; at the council, where a thing said by the way must not be taken for one. */
export function readWeek(chart: WeekChart, said: string, week: Week, strict = false): Said {
  const line = bare(plain(said));
  if (!line) return null;
  const all = [...chart.places.flatMap((p) => p.things), ...chart.apart];
  const exact = all.find((t) => plain(t.label) === line || bare(plain(t.label)) === line);
  if (exact) return { thing: exact };
  const apart = (kind: "offing" | "anchorage") => chart.apart.find((t) => t.choice.kind === kind);
  if (/\boffing\b|^keep sea$|^keep to sea$|^stay out$/.test(line)) return { thing: apart("offing")! };
  if (/^(ride out|anchor)\b/.test(line)) { const t = apart("anchorage"); return t ? { thing: t } : null; }
  const verb = VERBS.find(([, re]) => re.test(line))?.[0], p = placeIn(chart, line);
  if (!verb) return p && namesOf(p).some((n) => plain(n) === line) ? { place: p } : null;
  // Nothing is to be done there but to stand for it, or nothing at all.
  if (p && p.things.every((t) => t.choice.kind === "stand")) return { place: p };
  if (!p && verb === "raid" && POST.test(line)) return { told: `${speaks(week)}: A lookout post, sir? It's a hut and a heap of furze, and they'd have cut another heap by the next night. If I'm to land men I'd sooner that it were for a battery.` };
  if (strict && (!verb || !p)) return null;
  if (p && verb === "raid" && POST.test(line)) return { place: p, why: NOT_THERE.raid(p, line, week) };
  const things = (p ? p.things : all).filter((t) => t.choice.kind === verb);
  // Of several, the one named: the harbour, or the kind of vessel.
  const named = things.filter((t) => {
    if (t.choice.kind === "look") return has(line, place(t.choice.harbour).name);
    if (t.choice.kind === "take") return new RegExp(`\\b${{ "gun-boat": "gun ?boat", privateer: "(privateer|lugger)", convoy: "convoy" }[t.choice.temptation] ?? t.choice.temptation}\\b`).test(line);
    return false;
  });
  if (named.length === 1) return { thing: named[0]! };
  if (things.length === 1 && (p || verb === "take")) return { thing: things[0]! };
  return p ? { place: p, why: NOT_THERE[verb](p, line, week) } : null;
}
