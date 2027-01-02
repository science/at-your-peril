/**
 * The days of the week on which he has nothing to choose (docs/design/the-week.md, "Three choices"; T260): the day that passes when a choice is done, the day on which she stands for a place that is too far or that the weather keeps
 * her from, and the choice that is spent because the wind never let her in. The rule is week-three.ts. A day that passes is a day in the offing, by the same dice; it is told by the narrator, in three sentences at the most, and he
 * says nothing twice in a week. Speech goes by docs/references/period-language.md, and what is told by narrator-style-guide.md.
 */
import { countWords } from "../core/words.ts";
import { place } from "../coast/places.ts";
import { burialWords, leftAshoreWords, leftWords, ofTheirs, spokesman, THEIR_OFFICER, theirPeople, type Royalists } from "./royalists.ts";
import { districtOf } from "./week-bay.ts";
import { dayName, endDay, mend, reportDay, reporter } from "./week-day.ts";
import { justFound, nextStep, whenDone, type Step, type Wait } from "./week-three.ts";
import { NO_LANDING_FORCE, weekDays, type Choice, type Week } from "./week.ts";

type Told = ReturnType<typeof endDay>;
const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

/** What is done with a day in the offing, by how it blows on it. */
const LIGHT = [
  (d: string) => `On ${d} she lies in the offing with every sail loosed to dry, and the watch below sleep where they can find a piece of deck that nothing is dripping upon.`,
  (d: string) => `The people wash their clothes on ${d}, and she goes about the offing until dark under her topsails and more than a hundred shirts.`,
  (d: string) => `On ${d} there is hardly wind enough to steer her, and the boatswain, who has been asking for such a day for a month, sets up the lower rigging afresh and tells everybody within hearing who did it last.`,
  (d: string) => `You have the guns run in and out on ${d}, a long way from anybody who could hear it, and the second gun's crew beat the first by eleven seconds and cannot be got to talk of anything else.`,
];
const FRESH = [
  (d: string) => `On ${d} she stands off and on under her topsails, so far out that there is nothing of the land to be seen but a bank of cloud over it, and the gunner goes through the muskets one at a time.`,
  (d: string) => `She keeps the sea on ${d} with a reef in her topsails, standing six hours one way and six the other, and by the end of it there is hardly a stocking in the ship that has not been darned.`,
  (d: string) => `The carpenter has the boats turned over on ${d} to look at their bottoms, and does it between one sea and the next, for she is standing off and on in the offing with the spray coming over the bow.`,
  (d: string) => `On ${d} the cook serves out the last of the Jersey mutton, and she lies to for an hour in the offing so that the people may eat it off tables that keep nearly still.`,
];
const HARD = [
  (d: string) => `It blows hard all ${d}, and she lies to in the offing under her close-reefed main topsail, with the galley fire out by noon and cold beef for everybody.`,
  (d: string) => `On ${d} the topgallant masts are sent down on deck, and she rides out the wind with twenty miles of sea between her and the land, and a quarter of an hour at the pumps in every watch.`,
  (d: string) => `You are on deck for most of ${d}, with the sea coming in over the weather hammocks, and your dinner is brought up to you in a mug with the lid tied down.`,
];
const HOME = (d: string) => `On ${d} she keeps to the offing, out of sight of the land and no farther from the cove than she need be, and the cutter's oars are looked over one by one and muffled afresh.`;
/** She was off the place, and he thought better of it. */
const CALLED_OFF = [
  (d: string, at: string) => `She stands out to sea again from ${at} on ${d} with nothing done, and so far as the masthead can tell nobody on shore has looked up.`,
  (d: string, at: string) => `You have the word passed that it is given up, and on ${d} she draws off from ${at} before there is light enough to show her to anybody.`,
  (d: string, at: string) => `On ${d} she goes back to the offing from ${at}, and the boats, which had been got ready, are made fast again on the booms.`,
];
/** A vessel found by looking in, and let alone; or the sea was too high for the boats. */
const LET_ALONE = [
  (d: string, her: string, at: string) => `She leaves the ${her} lying in ${at} on ${d} and stands out to sea, with a good many of the people looking back over the hammocks.`,
  (d: string, her: string, at: string) => `On ${d} she stands out from ${at}, and one of the midshipmen, who had the ${her} cut out already in his own mind, does not come to his dinner.`,
  (d: string, her: string, at: string) => `The ${her} is let alone, and by noon on ${d} ${at} is out of sight astern, and the oars that somebody had begun to muffle are stowed as they were.`,
];
const TOO_MUCH_SEA = [
  (d: string, her: string, at: string) => `There is too much sea on ${d} for the boats to go into ${at} after the ${her}, and she is left where she lies.`,
  (d: string, her: string, at: string) => `The boats' crews are ready on ${d} to go in for the ${her}, but there is too much sea to put a boat into, and ${at} is left astern.`,
  (d: string, her: string, at: string) => `On ${d} you look at the ${her} in ${at} through the glass, and at the sea between, and there is too much of it for the boats.`,
];
/** Those who are off the surgeon's list by the evening. */
const MENDED = [
  (who: string, _one: boolean) => `The surgeon sends ${who} back to duty before dark.`,
  (who: string, one: boolean) => `${cap(who)} ${one ? "is" : "are"} well enough to be given something to do.`,
  (who: string, one: boolean) => `${cap(who)} ${one ? "comes" : "come"} up on deck again, and ${one ? "is" : "are"} allowed to stay there.`,
  (who: string, one: boolean) => `Before supper ${who} ${one ? "is" : "are"} struck off the surgeon's list.`,
];
/** So many soldiers aboard are enough to be in the way. */
const A_CROWD = 10;
const SOLDIERS = (r: Royalists) => [
  `The soldiers sleep through most of it on the deck between the guns, and are stepped over.`,
  `${cap(theirPeople(r))} have found out the way to the galley, and the cook has asked that a stop may be put to it.`,
  `${r.leader ? "The Bretons say their prayers at sunset, with nobody to lead them in it" : `${THEIR_OFFICER} hears his men say their prayers at sunset`}, and a good many of the watch take off their hats without being told to.`,
  `Some of the soldiers have been shown how to haul upon a rope, and they sing at it, until ${spokesman(r)} is asked to tell them that it is not allowed in a King's ship.`,
];
const SICK = (r: Royalists) => [`The soldiers are sick, all of them at once, and ${spokesman(r)}, who is as sick as any, goes about among them with a bucket.`, `Nobody has seen any of the soldiers stand upright since daylight.`, `The soldiers have asked, through ${spokesman(r)}, how much longer it is likely to go on.`];

const KIND = { privateer: "lugger", "gun-boat": "gun-boat", convoy: "convoy" } as const;
const wounded = (n: number, theirs: number, r: Royalists | undefined): string => {
  const ours = n ? `${countWords(n)} of ${theirs ? "your own" : "the"} wounded` : ""; return !theirs ? ours : ours ? `${ours} and ${countWords(theirs)} of ${ofTheirs(r)}` : `${countWords(theirs)} of ${r?.leader ? "the wounded Bretons" : `${THEIR_OFFICER}'s wounded`}`;
};

/** A day that passes: she is in the offing, the wounded mend, the dead are buried, and what is told of those on shore is told; `told`, if he has been told it this morning already; `buried`, if they have been buried already, in a week by hours. */
export function passDay(week: Week, told = false, buriedAlready = false): Told {
  // The next way each time, from a place of its own in every week; no die is thrown for it.
  const turn = week.seed + week.log.filter((l) => l.between).length, way = <T>(ways: readonly T[]): T => ways[turn % ways.length]!;
  const d = dayName(week.day, false, week.first).split(" ")[0]!, { force } = week.weather[week.day - 1]!, stood = week.log.at(-1), found = justFound(week), her = found && week.temptations.find((t) => t.id === found.temptation), buried = (buriedAlready ? undefined : burialWords(week))?.replace(/\bat daylight\b/i, (w) => `${w} on ${d}`) ?? leftAshoreWords(week, d), left = told ? undefined : leftWords(week, reporter(week));
  const { mended, theirs } = mend(week), r = week.royalists;
  const first = buried ?? (stood?.choice.kind === "stand" ? way(CALLED_OFF)(d, districtOf(stood.choice.district).name)
    : her ? way(whenDone(week, found)?.day === 0 ? LET_ALONE : TOO_MUCH_SEA)(d, KIND[her.kind], place(her.harbour).name)
    : week.day === weekDays(week) ? HOME(d) : way(force >= NO_LANDING_FORCE ? HARD : force >= 4 ? FRESH : LIGHT)(d));
  const well = mended + theirs ? way(MENDED)(wounded(mended, theirs, r), mended + theirs === 1) : undefined, crowd = !buried && !well && !left && r && r.fit + r.wounded >= A_CROWD ? way((force >= NO_LANDING_FORCE ? SICK : SOLDIERS)(r)) : undefined;
  const words = [first, ...(buried && left ? [] : [well ?? crowd])].filter((x) => x !== undefined).join(" ");
  return endDay(week, { kind: "offing" }, "reported", "quiet", left ? `${words}\n${left}` : words, undefined, undefined, { between: true });
}

/** A day on which she cannot do what was ordered, and stands for the place, to be off it at daylight. */
export function standDay(week: Week, choice: Choice, why: Wait): Told {
  if (!("district" in choice)) throw new Error(`nowhere to stand for: ${JSON.stringify(choice)}`);
  week.three!.hand = structuredClone(choice);
  const at = districtOf(choice.district).name, before = week.log.filter((l) => l.outcome === "stood").length, ways = {
    far: [`We kept the sea all day, sir, and stood for ${at} out of sight of the land, and nobody there can have seen us. We shall stand on through the night, and be off it at daylight.`,
      `We've been on our way to ${at} since breakfast, sir, well out, and I don't think that anybody on shore knows of it. By daylight we shall be off it.`, `We've made our miles, sir, and I can't say more than that for the day. We shall have ${at} under our lee in the morning.`],
    "lee-shore": [`It blew onto the land all day, sir, and we kept well out from it. We shall work along toward ${at} in the night, and be off it at daylight.`, `The wind was on the land from breakfast until dark, sir, and we've kept our distance. We shall be off ${at} at daylight, if it lets us.`],
    "no-landing": [`There was too much sea on the shore for a boat, sir, and we kept out of sight of it. We shall be off ${at} at daylight, to see whether it has gone down.`,
      `I'd not have sent a boat across Plymouth harbour today, sir. We've stood along toward ${at}, and shall look at the beach by daylight.`, `I'd not have cared to be on any of those beaches today, sir, with the sea that was coming in on them. We've kept out of sight, and shall have a look at ${at} in the morning.`],
  }[why];
  return endDay(week, { kind: "stand", district: choice.district }, "reported", "stood", ways[before % ways.length]!);
}

/** The choice spent: she was off the place, and the wind was onto the land. */
export function keptOffDay(week: Week, choice: Choice): Told {
  const at = "district" in choice ? districtOf(choice.district).name : "the land", again = week.log.filter((l) => l.outcome === "kept-off").length;
  return endDay(week, choice, "reported", "kept-off", again ? `We've been kept off again, sir: it blew onto the land all day, and nobody could have gone in to ${at}.`
    : `It was blowing straight onto the land at daylight, sir, and there was no going in to ${at} with it. We've beaten out to sea again, and nothing's done; nor could anybody have done it.`);
}

/**
 * A day on which he is asked nothing, done as the week goes on (`nextStep`): what is told of it, which is in the log. `does` does a thing that was ordered and is done today, or a raid for which nobody is asked. What is heard on that
 * morning of the soldiers left on the beach comes before the day's own report.
 */
export function passOn(week: Week, s: Extract<Step, { do: "pass" | "wait" | "kept-off" | "do" | "ask" }>, does: (c: Choice) => unknown): string {
  if (s.do === "pass") return passDay(week).words;
  const left = leftWords(week, reporter(week));
  if (s.do === "wait") standDay(week, s.choice, s.why); else if (s.do === "kept-off") keptOffDay(week, s.choice); else does(s.choice);
  const log = week.log.at(-1)!; if (left) log.words = `${left}\n${log.words}`;
  return log.words;
}

/** A choice left to the officers from its morning to the next, every day of it: for a script or a test, where nobody is asked anything. `found`: a vessel found by looking in is tried for. All that is told of it, in order. */
export function giveChoice(week: Week, choice: Choice, { found = false, marines = 0 }: { found?: boolean; marines?: number } = {}): string[] {
  const does = (c: Choice): string => reportDay(week, c, undefined, null, marines).words, when = week.three && whenDone(week, choice), told = [when && when.day ? standDay(week, choice, when.why).words : does(choice)];
  if (!week.three) return told;
  for (let s = nextStep(week); s.do !== "choose" && s.do !== "over"; s = nextStep(week)) told.push(passOn(week, s.do === "ask" && s.found && !found ? { do: "pass" } : s, does));
  return told;
}
