/**
 * What a look at a landing finds (docs/design/the-weeks-plan-as-built.md, "What a look finds"; T311): the beach, the sea on it and the water, by the master; and by whoever leads the party the way up, the battery, and whether he likes it still. The user
 * looked at Bréhat from well out, and was told only that it had been marked on the chart.
 *
 * It is worked out from the log and from what was so at that hour, and is not kept in the save: so a look made before there was any of this is told of too. It has nothing in it that the rules do not hold (`SITES`, storming.ts; the
 * ground as the officers have it, storming-words.ts and, for Erquy, src/cli/raid-level.ts), and alters none of them. How awake a place is cannot be seen from well out, and nothing that is said from there may turn upon it.
 */
import { waterAt, type Water } from "./cutting-out.ts";
import { afloatIn, SITES } from "./storming.ts";
import { districtOf, type DistrictId } from "./week-bay.ts";
import { dayOf, highOn } from "./week-hours.ts";
import { NO_LANDING_FORCE, type DayLog, type Week } from "./week.ts";

/** A thing found, and who tells it: by his rank, as in all that is told on the way. */
export interface Found { by: string; words: string }
/** The ground of a landing, as it is seen: from well out, and from close in. `float`: the tide, at the hour of the look. `swell`: it is a ledge with deep water at it, where there is no surf but a swell. */
interface Ground { far: string; near: string; float: (w: Water) => string; swell?: true; way: string; stands: string; counted: string; likes: string; liked: string }

const AS_IT_TURNS = (w: Water) => `A boat has a clear way in only as the tide turns; ${w === "slack" ? "it was turning" : "it was running hard"} when we looked, and`;
const floats = (hours: string) => (w: Water) => `a boat floats there only within ${hours} hours of high water; it was ${w === "aground" ? "dry" : "covered"} when we looked, and`;
const GROUND: Readonly<Record<string, Ground>> = {
  brehat: {
    far: "There's a ledge right under the battery, sir, and a shingle beach round on the east side, with rocks and a hard stream off both of them.", near: "We've seen where a boat may lie at the ledge, sir, and at the shingle round on the east side, with rocks and a hard stream off both of them.", float: AS_IT_TURNS,
    way: "From the ledge it's ten minutes' scramble to the guns, and from the shingle three-quarters of an hour across the island, among small fields with walls round them.", stands: "The battery stands over the ledge", counted: "We counted two guns, and both of them look at the sea; on the land side there's a gate, and no guns.",
    likes: "I like it still, sir, for no more soldiers can come to them except by boat.", liked: "I like it, sir, for I saw nobody looking out for us, and no more soldiers can come except by boat.",
  },
  "saint-quay": {
    far: "There's a strand under the houses, sir, and a cove two miles to the northward, with a cliff over it.", near: "We've seen where a boat may lie on the strand under the houses, sir, and in the cove two miles to the northward.", float: (w) => `It dries a long way out, and ${floats("four and a half")(w)}`,
    way: "From the strand a cart road goes up past all the houses, a quarter of an hour to the guns, and from the cove there's a path up the cliff, and an hour's walk at the top of it.", stands: "The battery stands beyond the houses", counted: "We counted two guns, and both of them look at the sea; on the land side there's a gate, and no guns.",
    likes: "I like the cove better than the strand, sir, where we'd have to pass under everybody's windows.", liked: "I like it, sir, if we go in by the cove, and not under everybody's windows.",
  },
  roselier: {
    far: "There are rocks under the point where they could step out, sir, and a long beach to the westward, all of it sand.", near: "We've seen where they could step out on the rocks under the point, sir, and where a boat may lie on the long beach to the westward.", float: (w) => `The sand dries out for miles, and ${floats("three and a half")(w)}`,
    way: "From the rocks it's a quarter of an hour to the guns, and from the long beach three-quarters of an hour along the top of the cliff.", stands: "The battery stands on the point", counted: "We counted two guns, not large ones, and both of them look at the sea; on the land side there's a gate, and no guns.",
    likes: "I'd try it still, sir, but we must be quick, with the garrison of Saint-Brieuc only four miles behind it.", liked: "I like it well enough, sir, if we're quick, with the garrison of Saint-Brieuc only four miles behind it.",
  },
  erquy: {
    far: "There's a cove under the cape, sir, and a strand below the town, which dries the best part of half a mile out.", near: "We've seen where a boat may lie in the cove under the cape, sir, and on the strand below the town, which dries the best part of half a mile out.", float: () => "A boat could find her way in to either, and",
    way: "From the cove it's a short steep climb of ten or twelve minutes, and from the strand it's twenty minutes, close under the village.", stands: "The battery stands on the cape over the cove", counted: "We counted three guns; the one above the town bears on the cove, and none of them on the strand.",
    likes: "I believe that it could be done, sir, but I don't like a noise so near to our own cove.", liked: "I believe that it could be done, sir, and that I could find the way up; but I don't like a noise so near to our own cove.",
  },
  "la-latte": {
    far: "There's a ledge at the foot of the rock, sir, and a bay behind the castle.", near: "We've seen where a boat may lie at the ledge, sir, at the foot of the rock, and in the bay behind the castle.", float: () => "There's deep water at both at any hour of the tide, and", swell: true,
    way: "From the ledge it's twenty minutes' climb, with ladders, and from the bay an hour's walk over the heath, round to the gate.", stands: "The castle stands on its rock behind its wall", counted: "We counted two guns on the wall, and both of them look at the sea; on the land side there's a drawbridge, and no guns.",
    likes: "I like it no better than I did, sir: with ladders or by the gate, I can't promise you much.", liked: "I like it no better for having seen it, sir: I want ladders for the one way and that drawbridge for the other, and I can't promise you much.",
  },
};
/** What the sea was doing on the shore that day, by the wind of it: the rules have nothing finer. */
const sea = (force: number, swell?: true): string => (force >= NO_LANDING_FORCE ? "there was too much sea on the shore for any boat to land"
  : swell ? (force >= 4 ? "there was a swell on the ledge, which will be worse for getting them off than for putting them on" : "there wasn't much swell on the ledge")
  : force >= 5 ? "there was a sea running on the beach, with a surf that would have wet them through before they landed" : force === 4 ? "there was some surf, but not enough to stop a boat" : "there was very little surf");

const isLook = (l: DayLog) => l.choice.kind === "beach" && l.outcome === "looked";
/** What was found by a look at a landing; nothing, for any other thing done, or where there is no battery to land for. */
export function foundAt(week: Week, l: DayLog): Found[] {
  const c = l.choice; if (c.kind !== "beach" || !isLook(l)) return [];
  const before = week.log.slice(0, week.log.indexOf(l)), battery = districtOf(c.district).batteries[0], g = GROUND[battery ?? ""]; if (!battery || !g) return [];
  const tried = (o: DayLog["outcome"]) => before.some((x) => x.choice.kind === "raid" && x.choice.battery === battery && x.outcome === o), near = c.from === "near", { force } = week.weather[l.day - 1]!, t = l.at ?? 0, site = SITES[battery];
  const one = /^([A-Z][a-z ]+): /.exec(l.words)?.[1] ?? "First lieutenant", tide = site ? waterAt(highOn(week, dayOf(t)), t, afloatIn(site.tide)) : "slack";
  const master: Found = { by: "Master", words: `${g[c.from]} ${g.float(tide)} ${sea(force, g.swell)}.` };
  if (tried("destroyed")) return [master, { by: one, words: "There's nothing left there to land for, sir." }];
  const likes = tried("beaten-off") ? "They've beaten us off from there once, sir, and I don't like it by either way." : force >= NO_LANDING_FORCE ? "I'd not put a boat in there today, sir, whatever I thought of the rest of it."
    : near && l.saw === 2 ? "I don't like it now, sir, with a whole company there, and awake." : near && l.saw === 1 ? "I like it less than I did, sir, with thirty men there, and awake." : near ? g.liked : g.likes;
  return [master, { by: one, words: `${g.way} ${near ? g.counted : `${g.stands}, but we couldn't count its guns from there, nor see the land side of it, nor how many men it has.`} ${likes}` }];
}
const asTold = (f: Found) => `${f.by}: ${f.words}`;
/** The same as it is told when it is done. */
export const lookTold = (week: Week, l: DayLog): string[] => foundAt(week, l).map(asTold);

/** The looks at a place that are still worth reading: the last from close in; or, if there is none, the last from well out. */
export function looksAt(week: Week, d: DistrictId): { title: string; log: DayLog; found: Found[] }[] {
  const all = week.log.filter((l) => isLook(l) && l.choice.kind === "beach" && l.choice.district === d), of = (from: "far" | "near") => all.filter((l) => l.choice.kind === "beach" && l.choice.from === from).at(-1), near = of("near"), log = near ?? of("far"), found = log ? foundAt(week, log) : [];
  return log && found.length ? [{ title: near ? "Seen from close in" : "Seen from well out", log, found }] : [];
}

/** A week opened that was saved after such a look, when a look told him nothing: what was found is put after it, if it was the last thing told. */
export function tellLooks(week: Week): void {
  const now = week.hours?.told; if (!now) return;
  for (const l of week.log.filter(isLook)) { const i = now.lastIndexOf(l.words), found = lookTold(week, l); if (i >= 0 && found.length && now[i + 1] !== found[0]) now.splice(i + 1, 0, ...found); }
}
