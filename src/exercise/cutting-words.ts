/**
 * The cutting-out as it is told (docs/design/the-council.md, "The cutting-out"): settled in the cabin in the afternoon, and seen from the quarterdeck that night, for the captain does not go himself. A book for the lightbox, made for
 * the night as the council's is made for the morning, going by the table in cutting-out.ts; what the captain is not told (how roused the coast is, what is so when a light shows) is nowhere in its words.
 * The practice is the period's (ships-company-research.md, 3): blue jackets and no white, a word and an answer, the boarders at the oars for the first spell, axes for the cable.
 */
import { aboutTimeWords } from "../core/clock.ts";
import { numberWords } from "../core/words.ts";
import { place } from "../coast/places.ts";
import { hoursWords } from "./week-chart.ts";
import type { Company, Seat } from "./council-facts.ts";
import type { Act, Book, Change, Line, Moment, Play, Saying, When } from "./lightbox.ts";
import { is, pruned, toldOf, type Numbers } from "./night-book.ts";
import { marinesWords } from "./lost-men.ts";
import { MARINES_LENT } from "./promises.ts";
import { alongsideAt, byHour, BY_PULL, byWho, BOATS_PARTY, comes, didBoats, HIS_JUDGEMENT, lostInBoats, nearestHour, SEEN, signOf, UNDER_GUNS, willGoOn, type Hour, type Leader, type Night, type NightPlan, type Sign, type Went } from "./cutting-out.ts";

/** Who may lead, the best man for it first: the lieutenants who are on their legs, and to make up two of them the master's mate. */
export function leadersOf(company: Company): { post: Leader; name: string }[] {
  const at = (r: Leader) => company.sitters.find((s) => s.role === r), all = (["first-lieutenant", "second-lieutenant"] as const).flatMap((post) => { const s = at(post); return s ? [{ post, name: s.name }] : []; });
  return [...all, ...(all.length < 2 ? [{ post: "master's-mate" as const, name: "the master's mate" }] : [])].slice(0, 2);
}

export const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
/** An hour of the night's clock in words, to the quarter: "half past seven in the evening"; and the hour alone. */
export const clock = (t: number) => aboutTimeWords((((t - 8) % 24) + 24) % 24 * 3600), hourOf = (t: number) => clock(t).replace(/ in the \w+$/, "");
const HOUR_AT: Readonly<Record<Hour, string>> = { evening: "eight o'clock", middle: "one in the morning", morning: "five in the morning" };
/** Her people away in the boats. */
const PARTY = numberWords(BOATS_PARTY);

export interface NightBook { book: Book; night: Night; names: readonly [string, string] }

/** The book of the night. `guarded`: a corvette lies there, which nobody knows until they see her; `again`: the boats have been in before this week, and nobody says the same things twice. */
export function cuttingOut(n: Night, company: Company, date: string, { guarded, home, again }: { guarded?: boolean; home?: { hours: number; late: readonly string[] } | undefined; again?: boolean } = {}): NightBook {
  const seat = (s: Seat) => company.sitters.find((x) => x.seat === s)?.name, [one, two] = leadersOf(company).map((l) => l.name) as [string, string], names = [one, two] as const, marines = company.lent?.marines ?? 0;
  const master = seat("master") ?? "the quartermaster", pilot = seat("pilot"), where = place(n.harbour).name, she = n.kind === "privateer" ? "the privateer" : "the gun-boat", first = n.leaders[0] === "first-lieutenant" ? one : undefined;
  const dries = Object.values(n.water).includes("aground");
  const all = (...w: (When | undefined)[]): When => ({ all: w.filter((x): x is When => !!x) }), no = (w: When): When => ({ not: w });
  const line = (words: string, shows?: string, when?: When): Line => ({ words, ...(shows ? { shows } : {}), ...(when ? { when } : {}) });
  /** The same line for whichever of the two has the boats. */
  const led = (f: (name: string, k: 1 | 2) => string, shows?: string, when?: When): Line[] => ([1, 2] as const).map((k) => line(f(names[k - 1]!, k), shows, all(is("who", k), when)));
  const moments: Record<string, Moment> = {}, acts: Record<string, Act> = {}, by = (count: string, k: number): Change => ({ count, by: k });
  const act = (id: string, answers: Line[], ...changes: Change[]) => { acts[id] = { answers, changes }; };
  const odds = (o: { quiet: number; hold: number }) => [by("quiet", o.quiet), by("hold", o.hold)].filter((c) => c.by);

  // Who goes. The captain does not: Sir Sidney Smith had, in April.
  moments.who = {
    shows: "cutting-cabin",
    lines: [
      line(`${n.at === undefined ? "By four o'clock the light is going, and the" : "The lamp is lit in the cabin, and the"} ${company.ship} is standing in for ${where} under her topsails, with the covers already off her boats. They go in tonight for ${she}, and your officers have come down to settle with you how it is to be done.`),
      again ? line(`"Not you, sir," says ${one}. "I have no later news of Sir Sidney Smith, but I suppose that he's still there."`) : line(`"It can't be you, sir," says ${one}, before you have said anything. "Sir Sidney Smith went in himself at Havre, in April, after a lugger, and he has been in prison in Paris ever since."`),
      line(n.leaders[0] === "first-lieutenant"
        ? `"The people know ${one}, and will do it better for him," says ${master}. "But if he's hit, sir, you've lost him for the cove as well."`
        : `"We're short of officers to send, sir," says ${master}. "If ${one} is hit there's not much left behind him for the cove."`),
      ...(n.leaders[1] === "second-lieutenant" ? [again ? line(`${two} has the old blue jacket on again, and does not say anything, which has not been his way.`) : line(`${two} says that he would be very glad of it. He has put on an old blue jacket with no buttons to it, in case he should be asked.`)] : []),
    ],
    says: [{ act: "who-1", words: `You'll take them, ${names[0]}.` }, { act: "who-2", words: n.leaders[1] === "master's-mate" ? "The master's mate shall have them." : `${two} shall have them.` }, { act: "not-tonight", words: "Not tonight, gentlemen. We'll leave her where she is." }],
    next: [{ to: "stayed", when: is("stay", 1) }, { to: "hour" }],
  };
  act("who-1", [line(`"Thank you, sir," says ${one}. "The launch, the cutter and the jolly boat, then, and ${PARTY} men, and I'll tell them off by name, so that each of them knows which rope is his."`)], by("who", 1), ...odds(byWho(n, 1)));
  act("who-2", [line(n.leaders[1] === "master's-mate" ? `The master's mate is sent for, and told, and goes away again to look for his pistols. "The launch, the cutter and the jolly boat, sir," says ${one}, "and ${PARTY} men. I'll pick them for him."`
    : `${two} thanks you, and thanks ${one} too. "You'll have the launch, the cutter and the jolly boat," says ${one} to him, "and ${PARTY} men, and I should like them back."`)], by("who", 2), ...odds(byWho(n, 2)));
  act("not-tonight", [line(`"Aye aye, sir," says ${one}, and goes up to have the boats secured.`)], by("stay", 1));
  moments.stayed = { shows: "cutting-cabin", lines: [line(`"She'll keep, sir," says ${master}, "or she won't."`)] };

  // When she is boarded: the tide and the moon by the master's reckoning, and who will be awake.
  const moonWords = n.moon === null || (n.at !== undefined && n.moon <= n.at) ? "There'll be no moon to speak of." : `There's a slip of a moon, until about ${hourOf(n.moon)}.`;
  // By hours it may be any hour of the night when they sit down to it: the turn of the tide that is past, and the one that is to come.
  const k = n.at === undefined ? 0 : Math.floor((n.at - n.high) / 6.21), turn = (i: number) => ({ name: i % 2 ? "low" : "high", at: clock(n.high + 6.21 * i) }), tides = n.at === undefined ? `High water at about ${clock(n.high)}, sir," says ${master}, "and low water at about ${clock(n.low)}.` : `${cap(turn(k).name)} water was at about ${turn(k).at}, sir," says ${master}, "and it will be ${turn(k + 1).name} water at about ${turn(k + 1).at}.`;
  moments.hour = {
    shows: "cutting-chart",
    lines: [
      line(`"${tides} ${dries ? "And she lies where it dries. When the tide's gone you may walk round her, and you'll not shift her." : "She'll float at any hour, where she lies. With the ebb under her she'd come out almost by herself, and against the flood they'll have to tow her."} ${moonWords}"`),
      ...(n.at !== undefined ? [] : [line(`"If we go as soon as it's dark, sir, half the place will be up, with candles in the windows," says ${one}. "At one they'll be asleep. At five they'll be asleep and cold besides, but then we've two hours to be ${n.battery ? "out from under the battery" : "well clear of the land"} before it's light."`)]),
      ...(pilot ? [again ? line(`"You will remember the dog, Captain," says ${pilot}.`) : line(`"There is a dog on every quay along this coast, Captain," says ${pilot}, "and not one of them sleeps. In my own business we used to carry a sausage."`)] : []),
    ],
    says: n.at !== undefined ? [{ act: `at-${nearestHour(n.at)}`, words: `Be alongside of her at ${clock(n.at)}, then, an hour from now.` }] : [{ act: "at-evening", words: "As soon as it's dark. Be alongside of her by eight." }, { act: "at-middle", words: "In the middle watch. One o'clock." }, { act: "at-morning", words: "At five, before the day." }], next: [{ to: "pull" }],
  };
  const water = (h: Hour): string => ({
    ebb: `"Then you'll have the ebb to bring her out, sir," says ${master}, and marks it on the slate.`, flood: `"Then they'll be towing her out against the flood, sir," says ${master}, "and that's slow work."`,
    slack: `"There'll be no tide then to help them or to hinder them, sir," says ${master}, and marks it on the slate.`, aground: n.at !== undefined ? `"She'll be on the sand then, sir," says ${master}, and marks it on the slate.` : `"At that hour you'll find her on the sand, sir," says ${master}. "I say it now, so that nobody need say it afterwards."`,
  })[n.water[h]];
  (["evening", "middle", "morning"] as const).forEach((h, i) => act(`at-${h}`, [line(water(h))], by("hour", i + 1), ...odds(byHour(n, h))));

  // From how far off.
  moments.pull = {
    shows: "cutting-chart",
    lines: [
      ...(home ? (["evening", "middle", "morning"] as const).flatMap((h, i) => (home.late.includes(h) ? [{ words: `"I must say too, sir, that it's ${hoursWords(home.hours)} from here to the cove," says ${master}, "and that a prize is slow company. We'd be late for those people tomorrow."`, when: is("hour", i + 1) }] : [])) : []),
      ...([1, 2] as const).map((k) => line(`"If you lower ${k === 1 ? "us" : "them"} a mile off, sir, it's twenty minutes at the oars, and the men come to her fresh," says ${one}. "You'd be near enough to see something of it, and to call ${k === 1 ? "us" : "them"} off, or to use the guns. But the ship would be near enough to be seen herself."`, undefined, is("who", k))),
      line(`"From three miles they'll not know that there's a ship in the bay," says ${master}. "But it's an hour's pull, and three boats don't keep together for an hour in the dark. And if there's trouble, sir, you'll hear of it when they come back."`),
    ],
    says: [{ act: "from-near", words: "A mile. I want to be at hand." }, { act: "from-far", words: "Three miles, and nobody shall see the ship." }], next: [{ to: "awake" }],
  };
  act("from-near", [line(`"A mile, sir," says ${one}, "with every light in her out, and no bell struck."`)], by("pull", 1), ...odds(BY_PULL.near));
  act("from-far", [line(`"Then the boarders shall row the first spell, sir," says ${one}, "and the boats' crews the last, and those who are to fight will have had time to get their breath."`)], by("pull", 2), ...odds(BY_PULL.far));

  // What they are to do if she is awake.
  const own = first && n.leaders[1] === "second-lieutenant";
  moments.awake = {
    shows: "cutting-cabin",
    lines: [
      ...([1, 2] as const).map((k) => line(`Nobody gets up to go. "And if she's awake, sir?" says ${one}. "She'll have her nettings up, and somebody to count ${k === 1 ? "us" : "them"}. I'd wish ${k === 1 ? "to have it from you beforehand, and not to be guessing at it from the boat" : `${two} to have it from you beforehand, and not to be guessing at it from the boat`}."`, undefined, is("who", k))),
      ...(n.leaders[1] === "second-lieutenant" ? [line(again ? `"Go on, sir," says ${two}, as before.` : `"Go on, sir," says ${two}. "Half of them will be looking for their breeches."`)] : []),
      line(again ? `"You know what I think of that already, sir," says ${master}.` : `"A boat's a poor place to be shot at in, sir," says ${master}.`),
      ...(own ? [line(`"I must say, sir, in front of him," says ${one}, "that if you leave it to ${two}'s judgement he'll go on."`, undefined, is("who", 2))] : []),
    ],
    says: [{ act: "awake-on", words: "Board her, whatever they do." }, { act: "awake-off", words: `Come off at the first musket. I'll not give men for a ${n.kind === "privateer" ? "lugger" : "gun-boat"}.` }, { act: "awake-judge", words: "Whoever is there will see better than I can. Let him judge of it." }],
    next: guarded ? [{ to: "guarded" }] : [{ to: "away" }],
  };
  act("awake-on", [line(`"Whatever they do, sir," says ${one}, and writes it down.`)], by("awake", 1));
  act("awake-off", [line(`"At the first musket, sir," says ${one}. "The men won't like it, but I'd sooner have them all back."`)], by("awake", 2));
  act("awake-judge", [...led((name, k) => (n.leaders[k - 1] === "master's-mate" ? `"I'll tell him so, sir," says ${one}, a little doubtfully.` : n.leaders[k - 1] === "second-lieutenant" ? `"Thank you, sir," says ${name}, so quickly that everybody at the table knows how it will be used.` : `"Thank you, sir," says ${name}. "I'll try to have some."`))], by("awake", 3));
  if (guarded) moments.guarded = {
    shows: "cutting-chart",
    lines: [line(`They are still at the table when you are called on deck. A corvette is standing across the mouth of ${where} under easy sail, sixteen guns or so, with the last of the light on her, and ${she} is somewhere behind her.`),
      line(`"That's one more than we settled for, sir," says ${one}. "The orders say that we're to leave her alone." He goes to have the boats secured, and nobody is sent.`)],
  };

  // The boats go. What is seen from the ship after that is likelier to be one thing than another by whether they have been seen, and he cannot know it.
  const noticed: When = { count: "quiet", most: n.dice.seen - 1 }, seen: When = { any: [noticed, is("then", 3)] }, near = is("pull", 1), far = is("pull", 2);
  const leaves = (h: Hour, pull: NightPlan["pull"]) => clock(alongsideAt(n, h) - (pull === "near" ? 0.5 : 1.5)).replace(/^(half past (?:eleven|twelve)) in the \w+$/, "$1 at night");
  moments.away = {
    shows: "cutting-away",
    lines: [
      ...(["evening", "middle", "morning"] as const).flatMap((h, i) => (["near", "far"] as const).map((p) => line(`It is ${leaves(h, p)}, and the ship is hove to ${p === "near" ? "a mile" : "three miles"} from the land without a light in her. ${cap(PARTY)} men go down into three boats, all in blue, with no white to be seen on any of them and the oars wrapped in canvas where they work. The word for tonight is Gorey, and the answer is Castle.`, undefined, all(is("hour", i + 1), is("pull", p === "near" ? 1 : 2))))),
      ...(marines && !again ? [line(marines === 1 ? `The one marine who is left of Sir Edmund's twelve is among them in a borrowed jacket, so that no red coat shall be seen.` : `Sir Edmund's marines${marines < MARINES_LENT ? `, ${numberWords(marines)} of them now,` : ""} are among them in borrowed jackets, so that no red coat shall be seen, and the ${company.lent?.corporal ? "corporal" : "sergeant"} has buttoned his to the neck to make the best of it.`)] : []),
      ...led((name) => `${cap(name)} is the last to go, and comes aft to you first, with an axe for the cable under his arm.`),
    ],
    says: ([1, 2] as const).flatMap((k): Saying[] => { const to = names[k - 1] === "the master's mate" ? "" : `, ${names[k - 1]}`; return [{ act: "luck", words: `Good luck to you${to}.`, when: is("who", k) }, { act: "back", words: `Bring them all back${to}.`, when: is("who", k) }]; }),
    next: (["near", "far"] as const).flatMap((p) => [true, false].map((s) => ({ to: `${signOf(n, p, s)}-${p}`, when: all(p === "near" ? near : far, s ? noticed : no(noticed)) }))),
  };
  act("luck", led((name) => `"Thank you, sir," says ${name}, and goes down the side with the axe, and the boats shove off without anybody's giving an order that you can hear.`));
  act("back", led((name) => `"I have them on a list, sir," says ${name}, "and I'll call it over alongside." He goes down with his axe, and in a minute you cannot tell the boats from the water.`));

  const late = (["evening", "middle", "morning"] as const).map((h, i): [string, When] => [n.at === undefined ? HOUR_AT[h] : clock(n.at), is("hour", i + 1)]);
  const SIGNS: Readonly<Record<Sign, (p: NightPlan["pull"]) => Line[]>> = {
    light: (p) => [line(p === "near" ? `For a quarter of an hour you see nothing. Then a light comes out from behind the land at ${where} and goes along low down on the water, at about the pace of a boat pulling easily, between the shore and the place where your own boats ought to be. In the night glass there is a man standing in the bow of a boat, and he is holding it up.` : `For the better part of an hour you see nothing. Then a light shows low down under the land at ${where}, goes out, and shows again farther to the left.`),
      line(`"That's a guard boat, sir," says ${master}, "or it's a man going out to his nets. I can't tell whether he has seen them, but he hasn't called out."`, undefined, p === "near" ? undefined : is("pull", 1)), ...(p === "far" ? [line(`"It may be a guard boat, sir," says ${master}, "or somebody's lantern going home along the shore. From here I'd not swear that it was on the water."`)] : [])],
    dog: () => [line(`The boats have been gone for a quarter of an hour when a dog begins to bark on the shore at ${where}. He goes on with it, as a dog does who is looking at something, and presently a window is lit in one of the houses above him. You put the night glass on it, and there is a man there, looking out.`),
      line(`"He may be barking at them, sir," says ${master}, "or at us, or at a cat. I don't mind him so much as I mind the window."`)],
    nothing: (p) => [...late.map(([h, when]) => line(p === "near" ? `By ${h} they should be alongside of her. You look at your watch by the light of the binnacle, and it is ten minutes past that, and there has been no shot, and no light, and no sail.` : `By ${h} they should be alongside of her. It is twenty minutes past that by your watch, and from three miles off the land is only a thicker piece of the dark, with nothing to be seen in it at all.`, undefined, when)),
      line(p === "near" ? `"They're longer about it than I'd like, sir," says ${master}, "but the tide may have set them down; and if there were anything amiss, I think we'd have heard it."` : `"If they'd kept together, sir, they'd have been there," says ${master}. "They may have lost one another in the dark."`)],
  };
  const WORD: Readonly<Record<Sign, string>> = { light: "cutting-light", dog: "cutting-shore", nothing: "cutting-dark" };
  /** From three miles off nobody can tell what the light is, so the picture that shows a boat is not shown. */
  const picture = (s: Sign, p: NightPlan["pull"]) => (s === "light" && p === "far" ? "cutting-dark" : WORD[s]);
  // What came of it, by the same table as cutting-out.ts.
  const goesOn: When = { any: [is("awake", 1), ...([1, 2] as const).filter((k) => willGoOn(n, { who: k, awake: "judge" })).map((k) => all(is("awake", 3), is("who", k)))] }, dry = (["evening", "middle", "morning"] as const).flatMap((h, i) => (n.water[h] === "aground" ? [is("hour", i + 1)] : []));
  const aground: When | undefined = dry.length ? { any: dry } : undefined, carried: When = { count: "hold", least: n.dice.carry };
  const ways: [Went, When][] = [["called", is("then", 2)], ["off", all(seen, is("awake", 2))], ...(aground ? [["aground", aground] as [Went, When]] : []), ["fight", all(seen, carried)], ["thrown", seen], ["quiet", carried], ["found", { count: "quiet", least: -999 }]];
  for (const p of ["near", "far"] as const) for (const s of ["light", "dog", "nothing"] as const) {
    if (p === "far" && s === "dog") continue;
    const lines = SIGNS[s](p).filter((l) => !(p === "far" && l.when && "count" in l.when && l.when.count === "pull"));
    moments[`${s}-${p}`] = {
      shows: picture(s, p),
      lines: [...lines, line(p === "near" ? `"We can burn a blue light, and they'll come off, sir," he says, "and the shore will know it for what it is. Or we can run in and ${n.battery ? "fire on the battery" : "let off the guns, though there's no battery left to fire on"}. If our people have been seen, it'll take some eyes off them. If they haven't, it will wake every soul in the place."` : `"We can burn a blue light, sir, and they'll come off if they see it," he says. "The guns are no use to them from here."`)],
      says: [{ act: "leave-them", words: "Leave them to it." }, { act: "call-them", words: "Burn the blue light. Call them off." }, ...(p === "near" ? [{ act: "guns", words: `Stand in, and give ${n.battery ? "the battery" : "them"} something to look at.` }] : [])],
      next: ways.map(([w, when]) => ({ to: `${w}-${p}`, when })),
    };
  }
  // Seen, she has her people up; and the guns, and what an officer may judge for himself, tell on it as they do in `comes`.
  const seenBy = (guns: boolean): Change[] => [{ count: "hold", by: SEEN, ...(guns ? {} : { when: noticed }) }, { count: "hold", by: HIS_JUDGEMENT, when: all(no(goesOn), guns ? undefined : noticed) }];
  act("leave-them", [line(`You say so, and shut your watch, and after that nobody on the quarterdeck has anything to look at but the dark.`)], by("then", 1), ...seenBy(false));
  act("call-them", [line(`The blue light burns for a minute at the taffrail, and shows you the whole ship, with every face in her turned toward the land.`)], by("then", 2));
  act("guns", [line(`She stands in until the leadsman has only six fathoms to whisper, ${n.battery ? "and you give the battery your whole broadside at half a mile. It has two guns, and it answers with both" : "and you fire your whole broadside at what is left of the battery. The gulls get up from it, and nobody answers"}.`)], by("then", 3), ...seenBy(true), by("hold", UNDER_GUNS));

  // What is seen and heard of it from the ship.
  const DECK: Readonly<Record<Went, (p: NightPlan["pull"]) => { shows: string; words: string }>> = {
    quiet: (p) => ({ shows: "cutting-sails", words: p === "near" ? `A quarter of an hour goes by. Then something comes away from the land that was a part of it before, and there is a sail on it, and then another sail. Nobody has fired a shot. When you have found her in the night glass there is a boy at the side of her, who is waving his arm at you.` : `It is most of an hour before the lookout sees a sail to leeward, standing out from the land by herself. She is hailed, and somebody calls back "Castle", a good deal too loud. In the night glass there is a boy at her side, waving.` }),
    fight: (p) => ({ shows: "cutting-muskets", words: p === "near" ? `There is a shout, and a musket, and then a great many muskets together, which go on for about as long as it takes to say the Lord's Prayer. They stop all at once. A sail goes up over the smoke, very badly set, and begins to move along the land toward you.` : `You see the muskets before you hear them, low down under the land, a dozen together and then more than you can count. They stop. Half an hour afterwards the lookout sees a sail, very badly set, and three boats towing astern of it.` }),
    found: (p) => ({ shows: "cutting-muskets", words: p === "near" ? `There is one shout from the land, and then muskets, all from the same place, and men's voices. It goes on for five minutes, and stops, and no sail has gone up.` : `You see the muskets before you hear them, all at one place under the land. They go on for five minutes. After that there is an hour in which nothing comes out from the shore but the wind.` }),
    thrown: (p) => ({ shows: "cutting-muskets", words: p === "near" ? `The whole shore is lit with muskets before the boats can have been within a cable's length of her, and there are heavier guns among them. It goes on for ten minutes. Then it leaves off here and there, as it does when there is nothing more to shoot at.` : `You see it before you hear it: the whole shore alight with muskets, and heavier flashes among them. It goes on for ten minutes, and it is an hour more before you hear oars.` }),
    aground: () => ({ shows: "cutting-muskets", words: `There are some shouts, and three or four muskets, and then for a quarter of an hour a sound of axes, which ought not to go on for so long. More muskets begin, from higher up. No sail has moved.` }),
    off: (p) => ({ shows: "cutting-dark", words: p === "near" ? `One musket is fired on the shore, and after it a dozen. Then you hear oars, pulling hard, and no longer trying to be quiet.` : `You see one flash under the land, and after it a dozen. An hour later you hear oars, pulling slowly, and no longer trying to be quiet.` }),
    called: (p) => ({ shows: "cutting-dark", words: p === "near" ? `They come back out of the dark one after another, and are a quarter of an hour about it.` : `It is an hour before the first of them is alongside, and another quarter of an hour before the last.` }),
  };
  const to = (k: 1 | 2) => (names[k - 1] === "the master's mate" ? "" : `, ${names[k - 1]}`), won: readonly Went[] = ["quiet", "fight"];
  const seenThen: When = all(noticed);
  for (const p of ["near", "far"] as const) for (const went of ["quiet", "fight", "found", "thrown", "aground", "off", "called"] as const) {
    if (went === "aground" && !aground) continue;
    const d = DECK[went](p);
    moments[`${went}-${p}`] = {
      shows: d.shows, lines: [line(d.words), ...(went === "called" ? [line(`A few muskets are fired after them from the shore, by people who can see no more than you can.`, undefined, seenThen), line(`Behind them there are windows being lit all along the shore, where there were none until you burned your light.`, undefined, no(seenThen))] : [])],
      says: ([1, 2] as const).map((k): Saying => ({ act: `ask-${went}`, words: won.includes(went) ? `What have you brought me${to(k)}?` : went === "called" ? `Are they all here${to(k)}?` : `Well${to(k)}?`, when: is("who", k) })), next: [{ to: `told-${went}` }],
    };
  }

  // What it cost, by the same dice as `costOf`: each stretch of the danger in which they all fall alike has its own words, and he who led may not be there to say them.
  for (const went of ["quiet", "fight", "found", "thrown", "aground", "off", "called"] as const) if (went !== "aground" || aground) {
    // The first thing that is said answers him, whoever says it.
    act(`ask-${went}`, told(went, (s) => s.slice(0, 1)).map((l) => ({ ...l, shows: "cutting-back" })));
    moments[`told-${went}`] = { shows: "cutting-back", lines: told(went, (s) => s.slice(1)) };
  }
  function told(went: Went, of: (story: string[]) => string[]): Line[] { return toldOf(NUMBER, PLANS.filter((p) => comes(n, p).went === went), (p) => of(story(p))); }
  /** What he is told at the gangway, in two or three speeches. */
  function story(p: NightPlan): string[] {
    const c = comes(n, p), name = names[p.who - 1]!, him = c.leader === "killed" ? "the boatswain" : name, W = n.water[p.hour], { went } = c;
    const comesUp = c.leader === "killed" ? `It is the boatswain who comes up the side, and he has his hat in his hand. "${cap(name)}'s dead, sir," he says. "${went === "quiet" || went === "fight" ? "He was the second man aboard of her" : "He was standing up in the boat, to be seen"}."`
      : c.leader === "wounded" ? `${cap(name)} is handed up the side with his arm tied across him, and will not go below to the surgeon until he has made his report.` : null;
    const out = W === "ebb" ? "and the ebb took her out of there before they had found their boots" : W === "flood" ? "and towed her out against the flood, and I hope never to do it again" : "and towed until she would sail";
    const how: Record<Went, string> = {
      quiet: `"They had one man on deck, sir," says ${him}, "and he took us for his own people. We cut her cable with the axe, ${out}."`,
      fight: `"They were waiting for us, sir," says ${him}, "but there were more of us over the bow than they could stop, and the rest of them went below. We cut the cable, ${out}."`,
      found: `"We had the launch hooked on to her chains, sir," says ${him}, "when a man put his head over and asked us who we were. They had their nettings up, and twice the people in her that we had looked for. We were thrown back into the boats, and I brought them off."`,
      thrown: `"They were ready for us, sir," says ${him}. "They had their nettings up and soldiers along the shore, and we never had more than a dozen men over her side. I brought them off."`,
      aground: `"We had her, sir," says ${him}. "We had her deck for a quarter of an hour, and the cable cut, and she sat there on the sand as if she had been built on it. Then the soldiers came down, and I brought them off."`,
      off: `"They hailed, sir, and fired," says ${him}, "and we were still a cable's length from her. I came off, as you ordered."`,
      called: c.seen ? `"We were seen, sir," says ${him}. "They had hailed us twice from the shore, and somebody was running along it with a lantern, when your light went up. I don't say that we'd have done it."` : `"All of them, sir," says ${him}, when he has got his breath. "They hadn't seen us. We were near enough to hear a man snoring aboard of her." ${name === "the master's mate" ? "He" : name} does not say anything more.`,
    };
    // What came of the ship's own guns, if he fired them.
    const did = didBoats(n, p), guns = !did ? null : did === "woke" ? `"I ought to say, sir, that they'd seen nothing of us until the ship opened fire."`
      : did === "won" ? (n.battery ? `"The battery was firing at you, sir, and not at us, and that's how it was done."` : `"They were all looking at the ship, sir, when we came over the bow."`)
      : did === "drew" ? (n.battery ? `"You drew the battery off us, sir, and we had nothing from it the whole way in."` : `"Your broadside put their heads down, sir, just as we came alongside."`)
      : did === "covered" ? `"Your guns were going by then, sir, and nobody on shore troubled himself about us as we came away."`
      : n.battery ? `"The battery left us alone when you opened on it, sir, but it wasn't the battery that stopped us."` : `"Your broadside put their heads down, sir, and they were up again too soon."`;
    const some = (k: number, what: string) => `${cap(k === 1 ? "one man" : `${numberWords(k)} men`)} ${what}`;
    const rest = c.leader === "wounded" ? c.wounded - 1 : c.wounded, dead = c.leader === "killed" ? c.killed - 1 : c.killed;
    const cost = !rest && !dead ? (c.leader ? `"Nobody else is hurt, sir."` : went === "called" && !c.seen ? null : `"There's nobody hurt, sir, and I have called the list over twice."`)
      : `"${[...(dead ? [`${some(dead, "killed")}${c.leader === "killed" ? " besides" : ""}`] : []), ...(rest ? [some(rest, `wounded${c.leader === "wounded" && !dead ? " besides" : ""}`).replace(/^./, (l) => (dead ? l.toLowerCase() : l))] : [])].join(", and ")}, sir${went === "quiet" ? ". There was some work below, when she began to move and they found out who had her" : ""}."`;
    const whose = marinesWords(lostInBoats(n, c, marines)).replace(/\.$/, "");
    const last = went === "quiet" || went === "fight" ? `Ten men are put into her to take her to Jersey, and she is out of sight before the ${p.hour === "evening" ? "watch is changed" : "sun is up"}.` : went === "called" ? `"She lies there still, sir," says ${master}, "but they'll have seen your light, and I'd look for a better watch in her tomorrow."` : `"She lies there still, sir," says ${master}, "and she'll keep a better watch tomorrow."`;
    return [comesUp ?? "", how[went], guns ?? "", cost ?? "", whose && `"${whose}, sir."`, last].filter(Boolean);
  }

  const END: Readonly<Record<string, When>> = { cancelled: is("stay", 1) };
  const book: Book = {
    id: "cutting-out", title: `The boats at ${where}`, place: `The ${company.ship}'s cabin, ${date}`, enter: "Go below", leave: "Go below",
    opens: "cutting-cabin", with: "first-lieutenant", names: { captain: company.captain, ship: company.ship }, gallery: {}, facts: {}, trials: [{ words: `The night of ${date}`, facts: {} }],
    counts: { stay: { from: 0 }, who: { from: 0 }, hour: { from: 0 }, pull: { from: 0 }, awake: { from: 0 }, then: { from: 0 }, quiet: { from: n.quiet }, hold: { from: n.hold } },
    first: "who", moments, acts, goals: [],
    ends: [...Object.entries(END).map(([id, when]) => ({ id, when, lines: [] })), { id: "settled", when: { count: "then", least: 1 }, lines: [] }, { id: "guarded", lines: [] }], after: [],
  };
  return { book: pruned(book), night: n, names };
}

/** How each thing that he may settle is kept count of; and every plan there is. */
const NUMBER = { who: { 1: 1, 2: 2 }, hour: { evening: 1, middle: 2, morning: 3 }, pull: { near: 1, far: 2 }, awake: { on: 1, off: 2, judge: 3 }, then: { leave: 1, recall: 2, guns: 3 } } as const satisfies Numbers<NightPlan>;
export const PLANS: readonly NightPlan[] = ([1, 2] as const).flatMap((who) => (["evening", "middle", "morning"] as const).flatMap((hour) => (["near", "far"] as const).flatMap((pull) => (["on", "off", "judge"] as const).flatMap((awake) => (["leave", "recall", "guns"] as const).filter((then) => pull === "near" || then !== "guns").map((then) => ({ who, hour, pull, awake, then }))))));
/** The acts by which a plan is made in the scene. */
export const actsOf = (p: NightPlan): string[] => [`who-${p.who}`, `at-${p.hour}`, `from-${p.pull}`, `awake-${p.awake}`, "luck", { leave: "leave-them", recall: "call-them", guns: "guns" }[p.then]];

/** What he settled and did, read from the scene when it is over; null, if the boats never went. */
export function planOf(p: Play): NightPlan | null {
  const c = p.counts; if (!c.then) return null;
  return { who: c.who as 1 | 2, hour: (["evening", "middle", "morning"] as const)[c.hour! - 1]!, pull: c.pull === 1 ? "near" : "far", awake: (["on", "off", "judge"] as const)[c.awake! - 1]!, then: (["leave", "recall", "guns"] as const)[c.then - 1]! };
}
