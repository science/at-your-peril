/**
 * What is typed at the week's chart (docs/design/the-council.md, C1): a place by its number or its name, or the day's
 * choice outright ("raid erquy", "look into binic", "cut out the lugger"). The day's choice is the game's control and not
 * an order at sea, so it is read here and does not go through the order parser (the-week.md, Decided here 7). The words
 * of every choice, as the chart offers it, are read as that choice: the page sends them back (scene-server.ts).
 */
import { place } from "../coast/places.ts";
import type { ChartPlace, Thing, WeekChart } from "../exercise/week-chart.ts";

/** What was meant: a place to be looked at on the chart, a thing to be done, or neither. `why`: what was asked cannot be done there, and why. */
export type Said = { place: ChartPlace; why?: string } | { thing: Thing } | null;

/** Words as they are compared: small letters, no accents, no points or hyphens, and no articles. */
export function plain(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/d'(?=\w)/g, "").replace(/[^a-z0-9]+/g, " ").replace(/\b(the|a|an|sir|please)\b/g, " ").replace(/\bst\b/g, "saint").replace(/\s+/g, " ").trim();
}

type Verb = "show" | "look" | "raid" | "take";
/** The verbs by which each kind of day is asked for; the first that fits is taken. */
const VERBS: readonly [Verb, RegExp][] = [
  ["take", /^(cut out|go after|take|capture)\b|\b(convoy|privateer|lugger|gun ?boat)\b/],
  ["raid", /^(raid|attack|assault|storm|destroy|blow up|spike|land at|land a party)\b/],
  ["look", /^(look|reconnoitre|reconnoiter|scout|examine|spy)\b/],
  ["show", /^(show|stand in|parade|be seen)\b/],
];

const has = (line: string, name: string) => ` ${line} `.includes(` ${plain(name)} `);

/** The names a place goes by: the district's and those of all that is marked in it. */
const namesOf = (p: ChartPlace) => [p.name, ...p.marks.map((m) => m.name)];

/** The place a line names; the longest name in it, for "Saint-Brieuc" is not "Saint-Quay" nor "Cap d'Erquy" the town. */
function placeIn(chart: WeekChart, line: string): ChartPlace | null {
  const named = chart.places.flatMap((p) => namesOf(p).filter((n) => has(line, n)).map((n) => ({ p, size: plain(n).length })));
  return named.sort((a, b) => b.size - a.size)[0]?.p ?? null;
}

/** What each kind of day needs that a place may not have. */
const NOT_THERE: Record<Verb, (p: ChartPlace) => string> = {
  show: (p) => `She cannot be shown off ${p.name} today.`,
  look: (p) => (p.marks.some((m) => m.harbour) ? "Which harbour?" : `The chart gives no harbour at ${p.name} to look into.`),
  raid: (p) => (p.marks.some((m) => m.destroyed) ? `The battery at ${p.name} is destroyed already.` : `The chart gives no battery at ${p.name}.`),
  take: (p) => `We know of nothing lying at ${p.name} to be cut out.`,
};

export function readWeek(chart: WeekChart, said: string): Said {
  const line = plain(said);
  if (!line) return null;
  const all = [...chart.places.flatMap((p) => p.things), ...chart.apart];
  const exact = all.find((t) => plain(t.label) === line);
  if (exact) return { thing: exact };
  const apart = (kind: "offing" | "anchorage") => chart.apart.find((t) => t.choice.kind === kind);
  if (/\boffing\b|^keep sea$|^keep to sea$|^stay out$/.test(line)) return { thing: apart("offing")! };
  if (/^(ride out|anchor)\b/.test(line)) { const t = apart("anchorage"); return t ? { thing: t } : null; }
  const verb = VERBS.find(([, re]) => re.test(line))?.[0], p = placeIn(chart, line);
  if (!verb) return p && namesOf(p).some((n) => plain(n) === line) ? { place: p } : null;
  if (p && !p.reach) return { place: p };
  const things = (p ? p.things : all).filter((t) => t.choice.kind === verb);
  // Of several, the one named: the harbour, or the kind of vessel.
  const named = things.filter((t) => {
    if (t.choice.kind === "look") return has(line, place(t.choice.harbour).name);
    if (t.choice.kind === "take") return new RegExp(`\\b${{ "gun-boat": "gun ?boat", privateer: "(privateer|lugger)", convoy: "convoy" }[t.choice.temptation] ?? t.choice.temptation}\\b`).test(line);
    return false;
  });
  if (named.length === 1) return { thing: named[0]! };
  if (things.length === 1 && (p || verb === "take")) return { thing: things[0]! };
  return p ? { place: p, why: NOT_THERE[verb](p) } : null;
}
