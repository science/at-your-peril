/**
 * The captain's notes of his officers' council (docs/design/the-council.md, "The notes"; T309): whatever of use was told him there, in few words, with the man who said it and the place that it bears on, so that it lies beside
 * each place when he lays off the week on the chart. They are made where a thing is written to be said (council.ts, council-words.ts), and are kept in the week when the council is over, of what was heard and of nothing else.
 *
 * What the ship has seen for herself, what the fisherman told, which harbours nobody has looked into, the jetty, and the master's hours to each place are on the chart already, with the day of each (week-chart.ts, `known`), and so are not written a second time.
 */
import { upperFirst } from "../core/words.ts";
import type { Seat } from "./council-facts.ts";
import type { CouncilsHeld } from "./council-plans.ts";
import { coveOf, DISTRICTS, type DistrictId } from "./week-bay.ts";
import { dayName } from "./week-day.ts";
import { looksAt } from "./week-look.ts";
import { dateOf, today, type Week } from "./week.ts";

/** What a note bears on: what is there; the landing, the water and the hours; what was said for going there; and what was said against it. */
export type Bears = "there" | "landing" | "for" | "against";
/** A note as it is made. `id`: the matter, of which a later word takes the place of an earlier; `at`: the place, none for what belongs to no one place; `only`: it holds for this hour, or this day, and no longer. */
export interface Noting { id: string; at?: DistrictId | undefined; of: Bears; by: string; words: string; only?: "hour" | "day"; /** The thing said that it is a note of, or how the names of such things begin (council.ts, `uses`). */ from: string }
/** A note as it is kept, with the morning on which it was said, and by hours the hour. */
export interface CouncilNote extends Omit<Noting, "from"> { day: number; hour?: number }

interface Memo { of: Bears; words: string; general?: true; /** It bears on the place of the last thing that was done. */ deed?: true; only?: "day" }
const there = (words: string): Memo => ({ of: "there", words }), landing = (words: string): Memo => ({ of: "landing", words }), pro = (words: string): Memo => ({ of: "for", words }), con = (words: string): Memo => ({ of: "against", words }), all = (words: string, only?: "day"): Memo => ({ of: "there", words, general: true, ...(only ? { only } : {}) });

/** What each man has to say of each place (council-words.ts: GROUND, LIEUTENANT, ORDERS, PILOT), by the number of it there; null, for what is of no use to anybody. `{miles}`: from the cove. */
const OF_PLACES: Readonly<Record<string, readonly (Memo | null)[]>> = {
  "ground-brehat": [landing("Rocks for a league round it, and a very hard tide among them. He would keep her outside."), landing("There are more rocks in the book than he knew of.")],
  "ground-saint-quay": [landing("A bank of rock lies off it, with the harbour behind. A boat may go in where the ship should not."), landing("Outside the bank there is nothing to hurt her but the French.")],
  "ground-saint-brieuc": [landing("The head of the bay is all sand, and dries out for miles. If she stays too long the tide leaves her on it."), landing("No water at the head of it for half the day. Everything there goes by the tide.")],
  "ground-erquy": [landing("A flat runs out two miles and more from the cape, and dries in patches."), null],
  "ground-frehel": [landing("Steep land, with deep water to the foot of it. She may go along it within two cables."), landing("She may go in as close as we please, but for the castle.")],
  "ground-saint-cast": [landing("A clean bay with good sand, open to the north-east."), landing("No harm in the bay itself.")],
  "lieutenant-brehat": [pro("If anything lies there, it is because they think that nobody would go in after it."), pro("His mother was an islander, as they all are there. He could go ashore and be told whatever we want to know.")],
  "lieutenant-saint-quay": [pro("He could be in and out again between two in the morning and six."), landing("There is a chapel with a light in it, and he could steer the boats by that.")],
  "lieutenant-saint-brieuc": [pro("It is on the road from Paris to Brest. Whatever was done there would be known in both."), con("They have a regiment to send after us, though he believes that we could be off before it came.")],
  "lieutenant-erquy": [pro("The one place where the beach is found already; but he knows that we are to leave it alone."), null],
  "lieutenant-frehel": [there("The castle has a drawbridge."), pro("They might surrender, if they were summoned to it first.")],
  "lieutenant-saint-cast": [there("Not a gun in the place, by the chart. We could land where we liked."), there("He supposes that there is nothing in it but fishing boats.")],
  "lieutenant-been-erquy": [pro("He could find the way up to that battery now with his eyes shut."), con("They would know us again. It should have time to forget us.")],
  "orders-brehat": [pro("{miles} miles from the cove. Every man whom they send there is a man not sent to Erquy."), pro("A gun fired there is heard of along the whole coast, and a long way from our people.")],
  "orders-saint-quay": [pro("{miles} miles from the cove: far enough to be of use, and near enough to get off again if it goes ill."), pro("It is on the post road. Anything that went up there would be known along the whole bay by dinner.")],
  "orders-saint-brieuc": [con("The soldiers live there, and of the two roads out of it one goes to our cove."), con("There is a garrison in it, and other places would serve as well.")],
  "orders-erquy": [con("The cove is under that cape."), con("Everybody there should be left quiet, on every day to the end of it.")],
  "orders-frehel": [con("Only {miles} miles from the cove, and nobody can blow up a castle quietly."), con("A very strong place. He does not know that we have the men for it.")],
  "orders-saint-cast": [pro("{miles} miles off, and on the other side. If they marched to it they would have their backs to us."), pro("They remember soldiers coming off the sea there, and it would not take much to be believed.")],
  "orders-been-erquy": [con("We have waked it ourselves. The kindest thing for the cove is to be seen a long way from it."), con("They should be let go back to their herrings, and will not while we are there.")],
  "pilot-brehat": [there("The men are all pilots, and would not walk a mile to fight for Paris. But their boats are not to be touched."), null],
  "pilot-saint-quay": [there("The Newfoundland ships are laid up at Binic for the winter, with a boy in each to mind her."), landing("Go in with the bank on the left, and the church over the end of the mole.")],
  "pilot-saint-brieuc": [landing("The river at Le Légué is mud twice in the day. What goes in cannot come out until the water allows it, ourselves included."), null],
  "pilot-erquy": [there("The guns are new since the English spiked the old ones in March. So is the gunner, and he has a dog."), landing("Dahouët is a crack in the rocks, and is not seen until it is nearly past. He has been in and out of it often.")],
  "pilot-frehel": [there("An old castle on a rock. Not many men in it, but the wall is very thick."), con("They have an oven for making the shot hot, and it takes them half an hour. He would not stay for longer than that.")],
  "pilot-saint-cast": [there("The English landed ten thousand men there when he was a boy, and the people would like to do it again."), landing("A good beach, which he has used. There is one house, and the woman in it is deaf when she is paid.")],
};
const BEFORE_IT: Readonly<Record<string, Memo>> = {
  "pilot-saint-quay#0": there("The ships at Binic are on the sand until the spring, without a sail in them."),
  "lieutenant-erquy#0": pro("The one part of this coast where he could find his way in the dark; but he knows that we are to leave it alone."), "orders-erquy#0": con("The cove is three miles along the shore from it."),
};
/** What the first lieutenant has to say of the last thing done (`yesterday`), where it is of use afterwards. */
const OF_YESTERDAY: Readonly<Record<string, Memo>> = {
  "y-destroyed#2": all("The guard will be doubled at every battery that they have left."),
  "y-beaten#0": { ...con("They were awake. He would not send the same men in at the same hour again."), deed: true }, "y-beaten#1": all("The people feel it that they have been turned off a beach twice. Something easier next, if there is a choice."),
  "y-spiked#0": { ...there("A smith will be drilling out the spikes, with soldiers to look after him."), deed: true }, "y-failed#0": { ...there("She was ready for us, with her boarding nettings up."), deed: true }, "y-aground#0": { ...landing("It was the tide that lost her. The hours of it are written up now."), deed: true },
  "nothing-done#0": all("Whatever is done now is the last that we can do."), "last#0": all("The boats should be looked over today, whatever else is done.", "day"),
  ...Object.fromEntries([["last-choice-raid", "now"], ["last-but-one-raid", "today"]].map(([k, when]) => [`${k}#0`, all(`If there is a noise still to be made, it must be made ${when}.`, "day")])), ...Object.fromEntries(["last-choice", "last-but-one"].map((k) => [`${k}#0`, all("A noise should have been made already, if there was one still to be made.", "day")])),
};
const SEATS: readonly [string, Seat][] = [["ground-", "master"], ["lieutenant-", "french"], ["orders-", "order"], ["pilot-", "pilot"]];

/** The note of a thing that is always the same, by its name (council.ts, `uses`), and whose it is; undefined for any other. `miles`: from the cove to a place, in words; `deed`: where the last thing was done. */
export function memoOf(week: Week, id: string, miles: (d: DistrictId) => string, deed?: DistrictId): (Omit<Noting, "by" | "from"> & { seat: Seat }) | undefined {
  const [key, n] = id.split("#") as [string, string], y = OF_YESTERDAY[id]; if (y) return y.deed && !deed ? undefined : { id, ...(y.deed ? { at: deed } : {}), of: y.of, words: y.words, ...(y.only ? { only: y.only } : {}), seat: "order" };
  const places = OF_PLACES[key]; if (!places) return undefined;
  const at = DISTRICTS.find((d) => key.endsWith(`-${d.id}`))!.id, seen = week.log.some((l) => l.choice.kind === "look" && l.choice.harbour === "binic" && l.outcome === "looked");
  const memo = (key === "pilot-saint-quay" ? seen : coveOf(week).pilots) && BEFORE_IT[id] ? BEFORE_IT[id] : places[Number(n)]; if (!memo) return undefined;
  return { id, at, of: memo.of, words: upperFirst(memo.words.replace("{miles}", miles(at))), seat: SEATS.find(([k]) => key.startsWith(k))![1] };
}

/** What is said only to pass the time of day, or to take an order, and is not noted. */
const COLOUR = /^(away-|right#|told-you#|wrong#|looked-everywhere|wants-a-fight|pilot-idle|theirs-(dead|ask|again)|dead|wounded-theirs|[a-z]+-says#|beat#|elsewhere#|back#|own#|own-of|yours#|very-good|taken-|settled#|left#|kept|ask-plans|stands-(quiet|done)|y-|last)/;
/** What is on the chart already, in the words of whoever saw it or was told it. */
const ON_THE_CHART = /^(fisherman#|there-|soldiers#|unseen-|wants-a-look|stands-doubt|broken-|jetty#|hours-)/;
/** Whether a thing said, by its name, leaves nothing to be noted: for the test that everything else does. */
export const isColour = (id: string): boolean => !OF_YESTERDAY[id] && (COLOUR.test(id) || ON_THE_CHART.test(id) || OF_PLACES[id.split("#")[0]!]?.[Number(id.split("#")[1])] === null);

/** These kept, as said at this council, each in the place of what was said before of the same matter. */
export function keepNotes(held: CouncilsHeld, notes: readonly Noting[], day: number, hour?: number): void {
  const now = (held.notes ??= []);
  for (const { from: _, ...n } of notes) { const i = now.findIndex((y) => y.id === n.id); if (i >= 0) now.splice(i, 1); now.push({ ...n, day, ...(hour !== undefined ? { hour } : {}) }); }
}

/** Whether what held for one hour only is over: another hour has come, and she is not where she was. */
const gone = (week: Week, n: CouncilNote): boolean => n.only === "hour" && !(n.day === week.day && n.hour === week.hours?.at);
/** The hours that were reckoned from where she no longer is, rubbed out of the week, and with them the plans as they were laid off from there (T313). All else that was told him stays. */
export function rubOut(week: Week): void {
  if (week.council?.notes) week.council.notes = week.council.notes.filter((n) => !gone(week, n));
  if (week.hours && week.put && week.put.at !== week.hours.at) delete week.put;
}

/** A note as it is read, `when` being the day it was said, if that is not today. */
export interface SaidOf { by: string; words: string; when?: string }
export interface NoteGroup { title: string; said: SaidOf[] }
/** The notes as they stand now: those of each place, in groups, and those that belong to no one place. */
export interface Notes { general: SaidOf[]; places: Partial<Record<DistrictId, NoteGroup[]>> }
export const TITLES: Readonly<Record<Bears, string>> = { there: "What is there", landing: "The landing and the hours", for: "For it", against: "Against it" };

/** Whether a thing that was told him is still worth reading: not the hours from where she no longer is, nor what was to be done about a battery that is gone, nor what might lie in a harbour that has been looked into since. */
function holds(week: Week, n: CouncilNote): boolean {
  const now = n.day === week.day; if ((n.only === "day" && !now) || gone(week, n)) return false;
  const [, battery] = /-raid-(.+)$/.exec(n.id) ?? [], [, harbour] = /^told-(.+)$/.exec(n.id) ?? [];
  if (battery && week.targets[battery] === "destroyed") return false;
  return !harbour || !week.log.some((l) => l.choice.kind === "look" && l.choice.harbour === harbour && l.outcome === "looked");
}
const spoken = (week: Week, n: CouncilNote): string | undefined => { const on = dateOf({ day: n.day, at: n.hour }); return on === today(week) ? undefined : dayName(on, false, week.first).split(" ")[0]!; };

/** What is pencilled on the chart already as the officers sit down to it: each note that belongs to a place and still holds. */
export const onTheSheet = (week: Week): CouncilNote[] => (week.council?.notes ?? []).filter((n) => n.at && holds(week, n)).map((n) => structuredClone(n));

/** What he was told at every council of the week, and by whom, as it stands this morning; and before it at each place what was found by looking at the landing there (week-look.ts; T311). */
export function notesOf(week: Week): Notes {
  const notes = (week.council?.notes ?? []).filter((n) => holds(week, n)), out: Notes = { general: [], places: {} };
  // What one man said on one morning of one matter is read as one.
  const said = (ns: readonly CouncilNote[]): SaidOf[] => { const ss: SaidOf[] = []; for (const n of ns) { const when = spoken(week, n), it = ss.find((s) => s.by === upperFirst(n.by) && s.when === when); if (it) it.words += ` ${n.words}`; else ss.push({ by: upperFirst(n.by), words: n.words, ...(when ? { when } : {}) }); } return ss; };
  out.general = said(notes.filter((n) => !n.at));
  for (const d of DISTRICTS) { const here = notes.filter((n) => n.at === d.id), looks = looksAt(week, d.id).map(({ title, log, found }): NoteGroup => { const on = dateOf(log), when = on === today(week) ? undefined : dayName(on, false, week.first).split(" ")[0]!; return { title, said: found.map((f) => ({ ...f, ...(when ? { when } : {}) })) }; }), groups = [...looks, ...(Object.keys(TITLES) as Bears[]).map((of) => ({ title: TITLES[of], said: said(here.filter((n) => n.of === of)) })).filter((g) => g.said.length)]; if (groups.length) out.places[d.id] = groups; }
  return out;
}
