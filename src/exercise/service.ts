/**
 * Mission 2 joined into the career (mission-2-joined.md; the user's direction, 2026-12-17): its parts in order, the
 * landing night and then the week, and what each part's end writes into the career. Pure: the career in, the
 * career out.
 */
import { counselJudged } from "./council-regard.ts";
import { derivedSeed, personIn, pilotOf, serviceDate, type Career } from "./career.ts";
import { spent } from "./scenes.ts";
import type { ServiceEnd } from "../orders/landing.ts";
import { recordAttempt, recordOutcome, SERVICE_ESTEEM } from "./standing.ts";
import { createWeek, weekDays, type Choice, type Week } from "./week.ts";
import { endOf } from "./week-hours.ts";
import { districtOf } from "./week-bay.ts";
import { hoursWords } from "./week-chart.ts";
import { clock } from "./cutting-words.ts";
import { settleUp } from "./week-carry.ts";
import { anchoragePlayed, endDay, homewardAtLast, lookPlayed, NO_LANDING_FORCE, raidPlayed, reportDay, type AnchoragePlayed, type LookPlayed, type RaidPlayed } from "./week-day.ts";
import { quietDay, raise } from "./week-attention.ts";
import { LOOK_PLACES } from "./look-places.ts";
import { pilotsWord } from "./council-facts.ts";
import { lastDeed } from "./week-three.ts";
import { treated } from "./treatment.ts";
import { LENT_MARINES } from "./interlude.ts";
import { goneOf } from "./lost-men.ts";
import { happened, moveRegard } from "./career-log.ts";
import { GOLD_LOST_COST } from "./gold-lost.ts";
import { marinesCost, marinesLeft, promised } from "./promises.ts";
import { broughtOff, esteems } from "./esteem.ts";
import { HURT, MANY, royalistsOf, soundOf } from "./royalists.ts";
import { countWords } from "../core/words.ts";

export const SERVICE = "a-particular-service" as const;

/** The part of mission 2 the career stands at. */
export function servicePart(c: Career): "landing" | "week" | "pickup" {
  return c.service?.part ?? "landing";
}

/**
 * The landing night ended (the landing level's `world.service.ended`): landed, the week begins, its seed drawn from
 * the night's; not landed by daylight, the night counts as an honest attempt and the career stays at it.
 */
export function landingEnded(c: Career, ended: ServiceEnd, seed: number, stranded: Stranded | null = null, night: { goldLost?: boolean; unsignalled?: boolean; nephewKilled?: boolean } = {}): Career {
  const date = c.service?.landingNight ?? 28;
  if (stranded?.bilged) return shipLost(c, "night");
  if (night.unsignalled && date !== 30 && (ended === "refused" || ended === "not-landed") && !(stranded && !stranded.floats)) return leftWaiting(nightNotUsed(c, date, false), date);
  if (night.nephewKilled) { c = structuredClone(c); c.service = { ...c.service, nephewKilled: true }; happened(c, { when: SERVICE, kind: "nephew-killed", facts: {} }); }
  if (ended === "capsized") return nightNotUsed(c, date, true);
  if (ended === "refused") return nightNotUsed(c, date, false);
  if (ended === "not-landed" || ended === "taken-off" || ended === "left-ashore" || ended === "part-landed" || ended === "boat-taken") { // the last two the cliff path's alone, not in the career
    if (stranded && !stranded.floats) return wrecked(c);
    return nightNotUsed(c, date, !!night.goldLost);
  }
  if (stranded && !stranded.floats) return wrecked(c);
  const week = createWeek(seed, date, { hours: true });
  const out: Career = { ...structuredClone(c), service: { ...c.service, part: "week", landed: ended, week, landingNight: date } };
  if (!stranded) return out;
  hazarded(out, stranded, "landing");
  if (stranded.seen) raise(week.attention, COVE_DISTRICT, "seen-by-day");
  const off = `Master: She came off on the morning flood, sir, ${stranded.seen ? "in plain sight of the shore" : "before first light"}.`;
  if (stranded.rock) {
    endDay(week, { kind: "offing" }, "reported", "repaired", "She was holed forward on the rock, sir. We lay in the offing while the carpenter got a sheet of lead over it, and the pumps kept her.");
    settleUp(week);
    out.service!.evening = `${off} She was holed forward on the rock: the carpenter will want the day.`;
  } else out.service!.evening = off;
  return out;
}

/**
 * How the channel's night ended: the four landed, how many of the soldiers are aboard; and of a ship shut in over
 * low water, whether she was lost there, or else whether the day found her there, aground or afloat, whether she was fired into, and what that cost her people (shut-in.ts).
 */
export interface ChannelNight { landed: boolean; brought: number; /** So many of those brought were hurt (docs/design/the-wounded-first.md). Absent on a night that did not tell them apart, from which the week begins at once, in the offing. */ hurt?: number; /** The captain would not have the hurt before the sound, and M. de Kergoat took them all back (orders/kergoat-leave.ts). */ refused?: boolean; /** M. de Kergoat was upon that beach yet when she sailed. Absent, he came. */ leader?: "ashore"; /** So many of those brought are in the launch, astern (orders/launch-full.ts). */ launch?: number; /** Who had the cutter at the beach. */ cutter?: string; /** Whether she brought any of them off; absent, she did. */ fetched?: boolean; /** Kept among the sands over low water: it is late on the 29th before she is at Jersey, whether or not the day found her there. */ late?: boolean; seen?: boolean; afloat?: boolean; shelled?: boolean; lost?: boolean; killed?: number; wounded?: number }

/**
 * The night in the pilot's channel ended (the-night-joined.md, J2). Landed, the week begins with the men who were brought off, and with the people whom the
 * field-piece killed and wounded, if she was caught there. The coast is no more on its guard for the gun (the user, 2026-12-29: she is found in one part of it and strikes in another), but it is warned if she was there yet when day broke (2026-12-30), and to have been fired into at all is a shame to him with everybody who knows of it (`firedOn`). The ship lost, his career is over. Nobody brought off, the week begins all the same (2026-12-30). Not landed, the service has failed: there is no other night for it (the user, 2026-12-28), and it is an attempt, to be played again from the same one. The
 * ground touched costs him nobody's opinion: it is only what comes of it that does (the user, 2026-12-28: "Failing the mission is what matters").
 */
export function channelNightEnded(c: Career, night: ChannelNight, seed: number): Career {
  // A career kept while there were three nights may have these of an earlier one.
  const out = structuredClone(c), { brought: _aboard, warned: _seen, landingNight: _date, ...service } = out.service ?? {}, date = serviceDate({ ...out, service });
  if (night.lost) {
    return shipLost({ ...out, service }, "channel");
  }
  if (night.landed) {
    const { hurt } = night, gorey = hurt !== undefined, royalists = gorey ? { ...soundOf(night.brought, hurt), ...(night.refused ? { refused: true as const } : {}), ...(night.leader ? { leader: night.leader } : {}), ...(diedOf(hurt) ? { died: diedOf(hurt) } : {}) } : royalistsOf(night.brought);
    out.service = { ...service, part: "week", landed: "landed", landingNight: 28, week: createWeek(seed, gorey ? AT_GOREY : date, { hours: true, royalists, ...(night.seen ? { alarmed: true } : {}), ...(gorey ? { gorey } : {}) }) };
    if (gorey) toGorey(out, night, royalists.left);
    if (night.seen && night.afloat) out.service.week!.afloat = true;
    out.service.week!.killed += night.killed ?? 0; out.service.week!.wounded += night.wounded ?? 0;
    if (night.refused) refusedThem(out);
    return night.shelled ? firedOn(out, night) : out;
  }
  const tried = recordAttempt({ ...out, service }, SERVICE);
  tried.service = { ...tried.service, evening: `The night of the 28th was lost, ${night.refused ? "with the four never put ashore, and M. de Kergoat's men sent back to the beach that they came from" : !night.brought ? `and with it the ${night.hurt === undefined ? "hundred and twenty men" : "hundred and eighty men, the hurt and the sound,"} who were waiting upon that beach` : "with the four never put ashore, for all the men who were brought off that beach"}: the service has failed. (It is to be played again, from the afternoon of the 28th.)` };
  return tried;
}

/** The day that she lies at Gorey, in November: the week begins on the morning after it. */
const AT_GOREY = 29;
/** One of the hurt dies on the passage, whatever the captain did, and nobody is to blame for it (the user, 2026-12-30: "Yes, one, told plainly"); none, where there was only the one. */
const diedOf = (hurt: number): number => (hurt > 1 ? 1 : 0);
/** She has gone to Jersey with whoever was brought off, and what is to be seen there of the night is written down for the two scenes of it, which are still to be played: the passage (books/hurt.ts), and the day there (books/gorey.ts), by when there is one fewer of the hurt. */
function toGorey(c: Career, { brought, hurt = 0, launch = 0, cutter, fetched, late, seen, shelled, refused, leader }: ChannelNight, left: number): void {
  const n = (x: number) => countWords(x), sound = brought - hurt, died = diedOf(hurt), yes = (x: boolean) => (x ? "yes" : "no");
  happened(c, { when: SERVICE, kind: "at-gorey", facts: {
    came: !brought ? "none" : sound <= 0 ? "hurt" : left ? "some" : "all", hour: seen || late ? "afternoon" : "morning", ...(late && !seen ? { seen: "no" } : {}), gun: shelled ? "yes" : "no", marines: marinesLeft(c) ? "lent" : "none",
    all: n(brought - died), hurt: n(hurt - died).replace(/^a /, ""), sound: n(sound), left: n(left),
    // Those in the launch change places with others only where there are others.
    aboard: n(brought), died: yes(!!died), crowded: yes(brought >= MANY), launch: yes(launch > 0 && launch < sound), cutter: cutter ?? personIn(c, "second-lieutenant")?.short ?? "a midshipman", ...(brought && fetched === false ? { fetched: "no" } : {}), ...(refused ? { refused: "yes" } : {}), ...(leader ? { leader } : {}),
  } });
  c.service!.jersey = "passage";
}

/**
 * What it costs him with Captain d'Auvergne to have had M. de Kergoat's people taken back to the beach sooner than have the hurt before the sound, beyond what a night costs that brought none of them off (esteem.ts), because he chose it (the user, 2026-12-31, T313: "worse
 * than failing"). As much as the gold lost in the surf: an ESTIMATE. It moves nobody else: the men are in no letter, and Sir Edmund hears only that none came.
 */
const REFUSED = -2;
const refusedThem = (c: Career): void => moveRegard(c, "dauvergne", REFUSED, happened(c, { when: SERVICE, kind: "hurt-refused", facts: {} }), "heard");

/** What it costs him to have lain at Gorey while the week went by ("playing it safe", the user, 2026-12-30): with d'Auvergne, with the Admiralty, and with his own officers and people. The user the same evening: "Between utter disgrace and a little with everyone. The crew and officers lose a lot b/c there's no chance of prizes and maybe this captain is shy ... Less so but still significant with Jersey captain, and Sir Edmund: I thought he had more steel to him than that". ESTIMATES. */
const LAY = { dauvergne: -2, carrow: -2, seamanship: -2, officers: -3, people: -3 };
/** He lies at Gorey till the 6th: the week passes with nothing done in it, the coast goes back to its ordinary watch, and the pickup is next. */
export function lieAtGorey(c: Career): Career {
  const out = structuredClone(c), week = out.service!.week!, id = happened(out, { when: SERVICE, kind: "lay-at-gorey", facts: {} }), days = weekDays(week);
  for (; week.day <= days; week.day++) quietDay(week.attention, []);
  week.lay = true; week.wounded = 0; week.station = COVE_DISTRICT; week.hours = { at: endOf(week), legs: [], back: { from: "sea", hours: 0, beating: false, late: false } };
  for (const who of ["dauvergne", "carrow"] as const) moveRegard(out, who, LAY[who], id, "heard");
  for (const p of out.people) moveRegard(out, p.role, LAY.officers, id, "saw");
  out.standing.seamanship += LAY.seamanship;
  return weekDone(treated(out, { kind: "defeat", cause: "the week that she lay at Gorey, within sight of the enemy's coast, and never went near it", by: LAY.people }));
}

/**
 * What it costs him to have been fired into by a gun on a beach, and got away (the user, 2026-12-30: "Getting shelled by a shore battery is a great shame ... it's a loss of reputation everywhere (crew, officers, Jersey, Admirality who knows about
 * it)"). As much as the gold lost in the surf, and his own people's good opinion besides: ESTIMATES.
 */
const FIRED_ON = { dauvergne: GOLD_LOST_COST.dauvergne, carrow: GOLD_LOST_COST.carrow, seamanship: GOLD_LOST_COST.seamanship, officers: -1, people: -1 };

function firedOn(c: Career, night: ChannelNight): Career {
  const id = happened(c, { when: SERVICE, kind: "fired-on", facts: { killed: night.killed ?? 0, wounded: night.wounded ?? 0 } });
  c.service!.week!.shelled = true;
  for (const who of ["dauvergne", "carrow"] as const) moveRegard(c, who, FIRED_ON[who], id, "heard");
  for (const p of c.people) moveRegard(c, p.role, FIRED_ON.officers, id, "saw");
  c.standing.seamanship += FIRED_ON.seamanship;
  return treated(c, { kind: "defeat", cause: "the gun on that beach, which was fired into the ship while she lay there", by: FIRED_ON.people });
}

/** Where a ship of mission 2 may be lost: on the pilot's sands, on a rock by night with the four or for them, in a raid by day or night, or in the blow. */
type LostAt = "channel" | "night" | "raid" | "blow" | "look";

/**
 * The ship lost: his career is over (the user, 2026-12-30: "if the ship is lost the career is over", and of a gale, "career ending"). The career as it stood is kept, for the captain who would go back to it,
 * as with the sloop given up in the first command. A ship only stuck fast is not lost (`wrecked`).
 */
function shipLost(c: Career, at: LostAt): Career {
  const { checkpoint: _old, ...before } = structuredClone(c), tried = recordAttempt(c, SERVICE), ship = `the ${c.ship.name}`;
  return { ...tried, checkpoint: before, ended: `dismissed the service for the loss of ${ship}`, service: { ...tried.service, evening: `${at === "channel" ? "" : `${wreckWords(ship, at)} `}${courtMartialWords(ship, at)}` } };
}

/** How she was lost. The pilot's sands tell it themselves before he leaves them (present/shut-in-words.ts). */
const wreckWords = (ship: string, at: LostAt): string => `${at === "blow" ? `${upper(ship)} drives ashore in the worst of the blow, and her bottom is stove in on the rocks.` : `Her bottom is stove in, and the flood comes up inside ${ship} as fast as it does outside her.`} You bring her people off in the boats, and land them where there are soldiers waiting on the beach to receive them.`;

/** What becomes of him. Of the nights he cannot say what she was doing there, and the court can find only what is before it. */
const courtMartialWords = (ship: string, at: LostAt): string => {
  const asks = at === "raid" ? "asks you why she lay so near the rocks while your people were on shore. You answer it as well as you can."
    : at === "look" ? "asks you why you stayed so close to the rocks to look into a harbour. You answer it as well as you can."
    : at === "blow" ? "asks you why you had brought her to an anchor where she had the rocks under her lee. You answer it as well as you can."
    : `asks you what she was doing ${at === "channel" ? "among the sands" : "upon the rocks"} of a French bay by night, where no order that has been laid before it had sent her. You tell it that you are not able to say.`;
  return `The French keep you at Dinan until February, and send you home in the cartel. The court martial for the loss of ${ship} sits in the Hamoaze, in the great cabin of the guardship, and ${asks} The court is cleared for a quarter of an hour, and when you are brought in again your sword is lying upon the table with its point towards you.`;
};
const upper = (s: string): string => `${s[0]!.toUpperCase()}${s.slice(1)}`;

/** So many come off on an ordinary good night in the channel, the hurt first: half way between what a captain brings who does only as he is told, and one who loses no time (123 and all the hundred and eighty: docs/design/the-wounded-first.md). ESTIMATE. */
export const ORDINARY_NIGHT = 150;

/**
 * The landing lost, and passed over by a captain who would not play it again (the user, 2026-12-30: that night alone, and he still plays the week and the pickup): it is taken for an ordinary good one, the four landed on the
 * 28th and nobody hurt, and by the pilot's channel `ORDINARY_NIGHT` of the soldiers aboard. The mission has no result by it: that is for what he does in the week.
 */
export function landingSkipped(c: Career): Career {
  if (!c.missions[SERVICE]?.honest || servicePart(c) !== "landing") throw new Error("The landing may be skipped only when it has been tried and lost.");
  const { evening: _lost, landingNight: _date, unsignalled: _left, ...service } = c.service ?? {}, was: Career = { ...structuredClone(c), service }, seed = derivedSeed(c.seed ?? 1, c.missions[SERVICE].attempts);
  return service.channel ? channelNightEnded(was, { landed: true, brought: ORDINARY_NIGHT, hurt: HURT }, seed) : landingEnded(was, "landed", seed);
}

/**
 * A landing night ended without the passengers landed: the friends come down again the next night, nothing counted. There are
 * three of them, the 28th to the 30th, all alike (the user, 2026-12-26: "he can head out to sea and try again the next day. So he gets
 * three tries"). The third not used, the landing has failed: an honest attempt, played again from the 28th.
 */
function nightNotUsed(c: Career, date: 28 | 29 | 30, goldLost: boolean): Career {
  const out = structuredClone(c);
  // Older saves and the tests alone (`CoveNight.rough`): the boat capsized (T175, `serviceFailed`).
  if (date === 28 && goldLost) {
    out.service = { ...out.service, capsized: true, landingNight: 28 };
    return out;
  }
  if (date !== 30) {
    const next = date === 28 ? 29 as const : 30 as const;
    out.service = { ...out.service, landingNight: next, evening: `Master: We stood off before the light, sir, and lay the day out of sight of the land. The weather holds, and our friends will come down again tonight: ${next === 29 ? "the second night of the three" : "the last night of the three"}.` };
    return out;
  }
  const tried = recordAttempt(out, SERVICE), { unsignalled: _left, ...service } = tried.service ?? {};
  tried.service = { ...service, landingNight: 28, evening: "The three nights are gone, and the friends ashore will not come down to the cove again: the landing has failed. (The service is to be played again, from the 28th.)" };
  return tried;
}

/**
 * The capsize let stand (T175, the user: "Capsize ends the mission and the delivery of gold was vital to the
 * espionage"): the service has failed, an honest attempt; d'Auvergne's regard, Sir Edmund's and her seamanship the less
 * (standing.ts, `GOLD_LOST_COST`), nothing in any Gazette; the career goes on to the scene of it (gold-lost.ts).
 */
export function serviceFailed(c: Career): Career {
  const { capsized: _was, ...rest } = c.service ?? {};
  const out = recordOutcome({ ...c, service: { ...rest, goldLost: true } }, SERVICE, "failed", {});
  return out;
}

/**
 * How she lay when a night ended (strandedAt in orders/landing.ts): on rock or other ground, whether the next high
 * water floats her, and whether that is after first light, when the shore sees her (mission-2-joined.md, J7 1).
 */
export interface Stranded {
  rock: boolean;
  floats: boolean;
  seen: boolean;
  /** Her bottom is stove in on a rock: she is lost. */
  bilged?: boolean;
}

/** Captain d'Auvergne's opinion of a captain who left his friends on an open beach till daylight, and sent them no word (the user, 2026-12-25; the figure an ESTIMATE). */
const LEFT_WAITING = -2;

/**
 * The 28th or the 29th over, one light shown them, no boat sent, and nobody told them to go home (T225): a patrol found them, and one of them is taken. What the captain is told of it is only what was seen from the ship; that the beach will be
 * watched on the next night he may gather for himself.
 */
function leftWaiting(c: Career, night: 28 | 29): Career {
  moveRegard(c, "dauvergne", LEFT_WAITING, happened(c, { when: SERVICE, kind: "friends-left-waiting", facts: { night } }), "heard");
  c.service = { ...c.service, unsignalled: true, evening: `First lieutenant: They'd had our one light, sir, and they waited for the boat. About five the masthead saw lanterns come along the top of the beach, a dozen of them, and heard a musket. I don't like it. If our friends come down again tonight, they'll not be the only ones there.` };
  return c;
}

/** The cove's district: a stranding there is seen from Erquy's posts. */
const COVE_DISTRICT = "erquy" as const;

/** Captain d'Auvergne's opinion of a ship hazarded (ESTIMATE): one less for the ground, two for a rock. */
const HAZARDED = { ground: -1, rock: -2 };

/** A ship put ashore at the night's end and got off: his regard, her seamanship standing, and the night named. */
function hazarded(c: Career, s: Stranded, night: "landing" | "pickup"): void {
  const on = s.rock ? "rock" : "ground", id = happened(c, { when: SERVICE, kind: "put-ashore", facts: { night, on, seen: s.seen } });
  moveRegard(c, "dauvergne", HAZARDED[on], id, "heard");
  c.standing.seamanship -= 1;
  c.service = { ...c.service, stranded: { ...c.service?.stranded, [night]: on } };
}

/** Not floated by the flood, though her bottom is whole: the night is an attempt, and is played again. */
function wrecked(c: Career): Career {
  const out = recordAttempt(c, SERVICE);
  out.service = { ...out.service, ...(servicePart(c) === "pickup" ? { pickupLost: true as const } : {}), evening: "Master: She's fast, sir, and the flood won't lift her: she must be lightened and hove off, and the coast is roused. (The night is to be played again.)" };
  return out;
}

/** A morning's choice played as a level from the career: the raid on Erquy (J3), the blow ridden out at anchor (J4), or a harbour looked into by the captain himself (T312). */
export type InHand = Extract<Choice, { kind: "raid" | "anchorage" | "look" }>;

/** Whether a morning's choice is played as a level from the career, not left to the officers. */
export function playedInHand(c: Choice): c is InHand {
  return (c.kind === "raid" && c.battery === "erquy") || c.kind === "anchorage" || (c.kind === "look" && !!LOOK_PLACES[c.harbour]);
}

/** A day taken in hand: the level to play it, waiting on its end. */
export function dayInHand(c: Career, choice: InHand, night: boolean): Career {
  return { ...structuredClone(c), service: { ...c.service, pending: { choice, night } } };
}

/** The level in which a harbour is looked into (src/cli/look-in-level.ts). */
export const lookLevel = (harbour: string): string => (harbour === "brehat" ? "look-in" : `look-in-${harbour}`);

/** The look made (T312): what was found put into the week, and the evening's report kept to be shown. `own`: what he made out; or, when he left it, what the officers did, who made it for him (src/cli/look-in-level.ts). */
export function lookEnded(c: Career, own: LookPlayed, stranded: Stranded | null = null): Career {
  const sv = c.service; if (!sv?.week || sv.pending?.choice.kind !== "look") return c;
  if (stranded?.bilged) return shipLost(c, "look");
  const { pending: _done, ...rest } = sv, week = structuredClone(sv.week), { choice } = sv.pending, heard = sv.pilot === "smuggler" ? pilotsWord(week) : null;
  const { words } = lookPlayed(week, choice, own, heard);
  if (week.hours) week.hours.told = [words]; // told on the chart when he comes back to it, as all else is that is done on the way
  const out: Career = { ...structuredClone(c), service: { ...rest, week, ...(week.hours ? {} : { evening: words }) } };
  counselJudged(out, week);
  return out;
}

/** The level of a day in hand: the raid by day or by night, or the anchorage. */
export function inHandLevel(p: NonNullable<NonNullable<Career["service"]>["pending"]>): string {
  if (p.choice.kind === "anchorage") return "anchorage";
  if (p.choice.kind === "look") return lookLevel(p.choice.harbour);
  return p.night ? "raid-night" : "raid";
}

/** The anchorage level's options for the day in hand: the day's wind for the blow, and no stranger (J4). */
export function anchorageOptionsFor(c: Career): { blow: { from: number }; stranger: false; day: number; first?: number; ship: string; pilot?: true } | null {
  const week = c.service?.week;
  if (c.service?.pending?.choice.kind !== "anchorage" || !week) return null;
  // The career's day (J6, agreed with ce): her name, and the week's day for its date.
  return { blow: { from: week.weather[week.day - 1]!.from }, stranger: false, day: week.day, ...(week.first !== undefined && week.first !== 30 ? { first: week.first } : {}), ship: c.ship.name, ...pilotOf(c) };
}

/**
 * The anchorage played (J4): its end put into the week and the day ended, the evening's report kept. Wrecked, she
 * is lost, and his career with her.
 */
export function anchorageEnded(c: Career, r: AnchoragePlayed): Career {
  const sv = c.service;
  if (!sv?.week || sv.pending?.choice.kind !== "anchorage") return c;
  const { pending: _done, ...rest } = sv;
  if (r.outcome === "wrecked") return shipLost(c, "blow");
  const week = structuredClone(sv.week);
  const { words } = anchoragePlayed(week, r), out: Career = { ...structuredClone(c), service: { ...rest, week, evening: words } };
  counselJudged(out, week);
  return out;
}

/** The raid played (J3): its result put into the week, the day ended, and the evening's report kept to be shown. */
export function raidEnded(c: Career, r: RaidPlayed | null, stranded: Stranded | null = null): Career {
  const sv = c.service;
  if (!sv?.week || sv.pending?.choice.kind !== "raid") return c;
  if (stranded?.bilged) return shipLost(c, "raid");
  const week = structuredClone(sv.week), before = week.killed;
  const { words } = raidPlayed(week, sv.pending.choice, r, sv.pending.night);
  const { pending: _done, ...rest } = sv;
  const out: Career = { ...structuredClone(c), service: { ...rest, week, evening: words } };
  counselJudged(out, week);
  lostAshore(out, r, before, week.killed);
  return heldBack(out, sv.week, r, words);
}

/**
 * A raid given up because no boat could land (T233, the user: "a captain should get credit for not conducting a raid in heavy seas/wind, at least
 * with the crew and officers"): with nobody sent, or all brought off unhurt, in a wind of force 6 or more. His first lieutenant thinks the better of
 * him, and the people are the more willing, once in the week (the weights ESTIMATES).
 */
function heldBack(c: Career, week: Week, r: RaidPlayed | null, words: string): Career {
  const force = week.weather[week.day - 1]?.force ?? 0;
  const done = r && (r.ended !== "left" || r.state === "destroyed" || r.state === "spiked" || r.killed || r.missing || r.wounded);
  if (done || force < NO_LANDING_FORCE) return c;
  c.service = { ...c.service, evening: `${words} No boat could have landed on that beach today, and the people know that you kept them off it.` };
  return credited(c, force);
}
/** The first lieutenant and the people think the better of him for it, once in the week. */
function credited(c: Career, force: number): Career {
  if (c.treatment?.some((x) => x.cause === KEPT_OFF)) return c;
  const id = happened(c, { when: SERVICE, kind: "raid-held-back", facts: { force } });
  moveRegard(c, "first-lieutenant", 1, id, "saw");
  return treated(c, { kind: "conduct", cause: KEPT_OFF, by: 1 });
}
const KEPT_OFF = "kept off a beach that no boat could land on";

/** Killed and taken in the week that lower the company's spirits (ESTIMATE). */
const SPIRITS_BREAK = 10;

/**
 * Men lost ashore in the career (mission-2-joined.md, J7 2): an officer killed or taken gone from her people; the lent
 * marines lost costing the admiral's regard; the company's spirits lowered once the week's losses pass ten.
 */
function lostAshore(c: Career, r: RaidPlayed | null, before: number, after: number): void {
  const lost = r?.lost, gone = (x?: { killed: number; taken: number }) => (x?.killed ?? 0) + (x?.taken ?? 0), marines = gone(lost?.marines), seamen = gone(lost?.seamen);
  const officers = (lost?.officers ?? []).filter((o) => o.fate !== "wounded").map((o) => o.role);
  for (const o of lost?.officers ?? []) {
    if (o.fate === "wounded") continue;
    const p = c.people.find((x) => x.role === o.role && !x.fate);
    if (p) p.fate = o.fate;
  }
  if (marines || seamen || officers.length) {
    const id = happened(c, { when: SERVICE, kind: "men-lost-ashore", ...(officers.length ? { who: officers } : {}), facts: { marines, seamen } });
    // His word to bring them back is judged when the service is over (promises.ts); a career that has no such promise in it pays for them here, as it did.
    if (c.fittings.includes(LENT_MARINES) && !promised(c, "marines")) moveRegard(c, "carrow", -marinesCost(marines), id, "heard");
  }
  if (before < SPIRITS_BREAK && after >= SPIRITS_BREAK) c.treatment = treated(c, { kind: "losses", cause: "the men lost on the Breton coast", by: -1 }).treatment;
}

/** The week as it stands after a day, kept in the career; and what came of the officers' advice, judged once (T227), which is marked in the week given. */
export function weekKept(c: Career, week: Week): Career {
  const out = structuredClone(c);
  counselJudged(out, week);
  // An officer lost in the boats, cutting a vessel out, is gone from her people as one is who was lost in a raid.
  const gone = (week.officers ?? []).filter((o) => o.fate !== "wounded").flatMap((o) => { const p = out.people.find((x) => x.role === o.role && !x.fate); if (!p) return []; p.fate = o.fate as "killed" | "taken"; return [o.role]; });
  // Those lost on a day left to the officers, written once: the marines apart, for Sir Edmund wants them back (promises.ts).
  const told: string[] = [];
  for (const l of week.log) {
    // A raid that he played was written as it ended (lostAshore).
    if (!l.lost || l.how === "in-hand" || out.log.events.some((e) => e.kind === "men-lost-ashore" && e.facts?.day === l.day && (l.at === undefined || e.facts.at === l.at))) continue;
    const who = l.lost.leader === "killed" && l.led ? [l.led] : [], marines = goneOf(l.lost.marines), seamen = goneOf(l.lost.seamen);
    if (marines || seamen || who.length) happened(out, { when: SERVICE, kind: "men-lost-ashore", ...(who.length ? { who } : {}), facts: { marines, seamen, day: l.day, ...(l.at === undefined ? {} : { at: l.at }) } });
    told.push(...who);
  }
  const rest = gone.filter((r) => !told.includes(r));
  if (rest.length) happened(out, { when: SERVICE, kind: "men-lost-ashore", who: rest, facts: { marines: 0, seamen: 0 } });
  // What he gave for the fisherman of the jetty (week-jetty.ts), paid once: a louis is as near as may be a pound.
  const louis = week.jetty?.paid?.louis, gave = louis !== undefined && c.service?.jettyPaid === undefined; if (gave) out.money = spent(out.money, louis);
  // A raid left to chance and given up for the sea on the beach is as much to his credit as one that he had in hand (T233).
  const l = lastDeed(week), force = l ? week.weather[l.day - 1]!.force : 0, kept = l?.choice.kind === "raid" && l.how === "reported" && l.outcome === "withdrawn" && !l.raid && force >= NO_LANDING_FORCE ? credited(out, force) : out;
  return { ...kept, service: { ...c.service, ...(gave ? { jettyPaid: louis } : {}), week: structuredClone(week) } };
}

/** The six days done: the pickup night is next (J5). */
export function weekDone(c: Career): Career {
  const { pickupLost: _before, ...service } = c.service ?? {}, out = { ...structuredClone(c), service: { ...service, part: "pickup" as const } }, week = c.service?.week, home = week?.log.length ? homewardAtLast(week) : null;
  // The passage back is told; and if it was too long for her, the first of the nights is gone (T227, a player's diary: she had been a day's beating away, and was off the cove by the afternoon).
  if (!week || !home || !home.hours) return out;
  const lay = week.hours ? home.from ?? "offing" : week.station, from = lay === "offing" ? "from the offing" : `from ${districtOf(lay).name}`, long = hoursWords(home.hours);
  if (!home.late) return { ...out, service: { ...out.service, evening: `Master: We were ${long} ${home.beating ? "beating " : ""}back ${from}, sir. You may see the cape from the deck.` } };
  return { ...out, service: { ...out.service, pickupNight: 7, waited: [6], evening: `Master: It was ${long}${home.beating ? " beating" : ""} back ${from}, sir, and we didn't raise the cape until ${clock(home.arrives)}, in the dark. That was no time to feel our way in and send a boat. The night of the 6th is gone; if they showed their light, they showed it to nobody. We'll go in tonight.` } };
}

/** The last night she waits for them (T170): the 9th of December, the third after the 6th. */
const LAST_PICKUP = 9;

/**
 * A pickup night ended without them taken off (T170): she stands off for the day and comes back the next night, to
 * the 9th; then they are left ashore, an honest attempt, played again from the 6th.
 */
function pickupNotMade(c: Career, night: 6 | 7 | 8 | 9, told: boolean): Career {
  const { pickupLost: _before, waited: before, ...service } = c.service ?? {}, out: Career = { ...structuredClone(c), service };
  // All four to be played again, none of them has been.
  const waited = night >= LAST_PICKUP ? [] : [...(before ?? []), ...(told ? [] : [night])]; if (waited.length) out.service = { ...service, waited };
  if (night < LAST_PICKUP) {
    out.service = { ...out.service, pickupNight: (night + 1) as 7 | 8 | 9, evening: `Master: She stood off before daylight, sir, out of sight of the land. We'll be off the ${c.service?.channel ? "bay again tonight, and there's water for the boat an hour later" : "cove again tonight, and the moon sets an hour later"}.` };
    return out;
  }
  const tried = recordAttempt(out, SERVICE);
  tried.service = { ...tried.service, pickupNight: 6, pickupLost: true, evening: "The fourth night passes with the passengers not taken off, and Captain d'Auvergne's orders allow no more: they are left ashore. (The pickup is to be played again, from the 6th.)" };
  return tried;
}

/**
 * The pickup night ended (J5): the passengers taken off end the mission, its outcome by what the week did
 * (a-particular-service.md, "Outcomes"): one battery destroyed is par ("approved": nothing of this service goes in
 * the Gazette, J7), a second or a prize as well is better, none is empty. By the pilot's channel, the soldiers count too (esteem.ts). Its close is the scene "service-close". Left ashore at daybreak, the night counts as an honest attempt and stays ahead.
 */
export function pickupEnded(c: Career, ended: ServiceEnd, stranded: Stranded | null = null, o: { /** They had two lights from her: to look for her on the next night. */ told?: boolean } = {}): Career {
  if (stranded?.bilged) return shipLost(c, "night");
  if (ended !== "taken-off") {
    if (stranded && !stranded.floats) return wrecked(c);
    return pickupNotMade(c, c.service?.pickupNight ?? 6, !!o.told);
  }
  if (stranded && !stranded.floats) return wrecked(c);
  if (stranded && !c.service?.channel) { c = structuredClone(c); hazarded(c, stranded, "pickup"); }
  const week = c.service?.week;
  const destroyed = week ? Object.values(week.targets).filter((s) => s === "destroyed").length : 0;
  const prizes = week?.prizes.length ?? 0;
  if (broughtOff(c) !== undefined) {
    const { outcome, carrow, service, dauvergne } = esteems(week);
    return recordOutcome(c, SERVICE, outcome, { standing: { seamanship: service, regard: { dauvergne, ...(carrow ? { carrow } : {}) }, esteem: service >= 2 ? SERVICE_ESTEEM : undefined } });
  }
  return recordOutcome(c, SERVICE, destroyed >= 2 || (destroyed >= 1 && prizes > 0) ? "distinguished" : destroyed >= 1 ? "approved" : "empty", {});
}
