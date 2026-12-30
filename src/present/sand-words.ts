/**
 * What is said on the sands of the pilot's channel, and the night there told (channel-sand.ts; the-pilots-channel.md, PC8). Speech by
 * docs/references/period-language.md, the scene by narrator-style-guide.md. Invented.
 */
import { aboutTimeWords } from "../core/clock.ts";
import { countWords, theCount } from "../core/words.ts";
import type { Morning } from "../orders/channel-sand.ts";

type Facts = Record<string, string>;
/** "a quarter past twelve", the part of the day being plain from what is told. */
export const hour = (t: number): string => aboutTimeWords(t).replace(/ in the (?:morning|afternoon|evening)$| at night$/, "");

/** The pilot, she being on the sand: what the tide will do for her. He does not say that anything will serve which will not. */
export function onSandWords(f: Facts): string {
  if (!f.at) return "She's on for the night, Captain. There's not the rise left to lift her, and she'll not come off this tide whatever you do. She'll take no harm in it: it's soft.";
  const lifts = `The tide's making, Captain, and she'll lift at about ${hour(Number(f.at))}.`;
  return f.lee ? `${lifts} But the wind holds her on this side, and she'll only go higher as it rises. I'd have an anchor out to the ${f.toward}ward before then, and heave on it as she lifts.`
    : `${lifts} The wind's off the bank here, and will take her clear of it. Have your helm ready.`;
}

/** The first lieutenant, the tide being lost. */
export function tideLostWords(f: Facts): string {
  if (f.yet) return `The bar's shut, sir, and she'll not get out before the morning tide. ${f.dry ? "The water has left that beach too: if the four are to be landed it must be over the mud, and there's no bringing any of the soldiers off." : "If the four are to be landed they must go at once, for the water's leaving that beach, and there'll be no water to bring any of the soldiers off."}`;
  return f.sand ? "We've lost this tide, sir. At low water I can get both bowers carried out over the sand on men's shoulders, and we'll heave her off with the morning tide. Shall I see to it?"
    : "The bar's shut, sir, and she'll sit down here when the water leaves her. Shall I make her ready for it, and we'll take her out on the morning tide?";
}

/** The soldiers of the evening (ferry.ts): all of them, those aboard, and those in boats not yet back. */
export interface Men { all: number; aboard: number; boats: number }

const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** What became of them in the night. The boats have twelve hours to find a ship that does not move. */
function menWords(m: Men, aboard: boolean, first: string): string {
  const n = m.aboard + m.boats, left = m.all - n;
  const sees = `who can see as well as you can what has happened to the ship, ${aboard ? "keeps them close in it" : "takes them back into the wood"} before low water, so that they shall not be found near her`;
  if (!n) return `${upper(theCount(m.all))} are still ${aboard ? "in the wood above the cove, waiting to be sent for" : "upon the beach"}, and their officer, ${sees}.${aboard ? "" : " The wood is to be beaten at daybreak, and he knows it."}`;
  const boats = m.boats ? `The boats find you before ten, with ${countWords(m.boats)} of the soldiers in them, wet through and very glad to be on anything that keeps still. ` : "";
  const work = `${upper(theCount(n))} soldiers ${m.boats ? "now aboard" : "aboard"} can go nowhere until the ship does, as M. de Kergoat, their officer, has seen for himself, and he offers them to ${first}, who has them hauling with the hands for the rest of the night.`;
  return `${boats}${work}${left ? ` ${upper(theCount(left))} who are left upon the beach go back into the wood, which is to be beaten at daybreak.` : ""}`;
}

/** The one night missed (the user, 2026-12-28: "means destruction of the 120 man military unit and failure of the mission"): what became of the men who were waiting, as it is heard afterwards. */
export const woodBeaten = (all: string): string => `You keep the sea off that coast for news of them, and on the third day you stop a fishing boat from Erquy, whose master has it from the priest there. The wood was beaten at daybreak on the 29th, as Captain d'Auvergne had said that it would be, with a battalion on either side of it and another drawn up along the sand. Of ${all} who had come down to meet your boats, some thirty were killed in the wood, and the rest were marched to Saint-Brieuc and shot there, M. de Kergoat the last of them, because he had asked leave to call his list over first.`;
/** The same, heard from the ship herself, fast on the sand at daylight. */
const woodHeard = (all: string): string => `Soon after it is light there is musketry in the wood above the cove, and it goes on for a quarter of an hour. ${upper(all)} had come down there to meet your boats, and nobody aboard needs to be told what it is. When it stops a battalion comes out upon the sand with some of them in the midst of it, marching two and two, and takes them away by the road to Saint-Brieuc, where they will be shot.`;

/** The night till she is off, or till it is plain that she will not be. */
export function nightOnSandWords(m: Morning, o: { sand: boolean; aboard: boolean; men?: Men; first?: string }): string[] {
  const first = o.first ?? "the first lieutenant", First = upper(first);
  const did = (x: Morning["means"][number]) => m.means.includes(x), low = `at about ${hour(m.low)}`;
  const ready = o.sand
    ? `${First} has the topgallant masts struck and the guns lashed before the ebb leaves her${did("water") ? ", and the casks started in the hold and her fresh water pumped over the side" : ""}, and by ${hour(m.over)} she has lain over on the sand, so that a man must hold on by something to cross the deck.`
    : `${First} has the guns lashed and the boats laid out on the side she is likely to lie over to, and ${m.down === null ? "she has sat down in the pool, so gently that the watch below did not wake" : `at about ${hour(m.down)} she sits down in the pool, so gently that the watch below do not wake`}.`;
  const work = did("bowers")
    ? `At low water, ${low}, you go down the side on to the sand yourself, and walk out to the edge of the channel, where sixty men are bringing the first of the bowers along on spars, with a midshipman going up and down beside them to see that nobody speaks.${did("dig") ? " The rest are digging the sand from under her with the ballast shovels, and with mess kids when there are no more shovels." : ""}`
    : `At low water, ${low}, you come on deck to look about you, and find wet sand on every side of her, and the channel that she came in by shrunk to a stream which a boy could wade.`;
  const seen = "While you are looking at it two lanterns come out from the beach, where the people of the place go down for shellfish on these tides. They come on until they must be able to see her masts against the sky, stop, and then go back to the shore much faster than they came.";
  // The user, 2026-12-28: "after seeing an army scout see the ship and gallop off".
  const aboard = !!o.men && o.men.aboard + o.men.boats > 0;
  const scout = `An hour afterwards a horseman comes down on to the sand with a lantern at his saddle, near enough for you to hear the bit in the horse's mouth. He looks at the ship for as long as it would take a man to count her ports, and then turns and goes up the beach at a gallop.${aboard ? " “That is a chasseur, from the garrison,” says M. de Kergoat, who has come to stand beside you. “By noon every battery in the bay will have its guard doubled, Captain, and a man awake beside every gun. If you land against one of them this week, it will cost you a good many more men.”" : ""}`;
  const men = o.men ? [menWords(o.men, o.aboard, first)] : [], lost = o.aboard && o.men ? theCount(o.men.all) : null;
  if (m.off === null) return [ready, ...men, work, seen, scout, "The flood comes round her before four, and you have every man who can find room at the capstan bars, and heave until the messenger parts. The tide turns with her still fast, and in half an hour it is light enough to count the people on the beach.", ...(lost ? [woodHeard(lost)] : [])];
  const off = `at about ${hour(m.off)}`;
  const away = o.sand
    ? `The flood is round her before four. You have every man who can find room at the capstan bars, and ${off} she comes upright, stays so for as long as it takes to say it, and goes off stern first into the channel, where Renouf has a boat lying to show him the edge of it.`
    : `She floats again before four, and lies to her anchor in the pool until there is water on the bar. Renouf goes away in the jolly boat to feel for it himself, and ${off} he comes back and tells you that you may go.`;
  return [ready, ...men, work, seen, scout, `${away} You are over the bar before it is day${o.aboard ? ", with your four passengers still aboard" : ""}.`, ...(lost ? [woodBeaten(lost)] : [])];
}

/** The evening closed, outside the story: what was done and what it cost. */
export function nightOnSandEnd(m: Morning, o: { landed: boolean; men?: Men }): string {
  const n = o.men ? o.men.aboard + o.men.boats : 0;
  const men = !o.men ? "" : `, ${n === o.men.all ? `all ${theCount(n)} royalists are aboard` : n ? `${countWords(n)} of ${theCount(o.men.all)} royalists ${n === 1 ? "is" : "are"} aboard` : "none of the royalists was brought off"}`;
  const how = `${o.landed ? "the passengers are ashore" : "the landing was not made"}${men}`;
  // Not landed upon the one night there was, the men are lost and the service with them.
  const failed = !o.landed && o.men ? " The service has failed." : "";
  if (m.off === null) return `(The night is over: ${how}, and she lies fast on the sand at daylight, in sight of the shore.${failed} Quit to leave it.)`;
  const cost = m.means.includes("water") ? ", with her fresh water gone over the side" : "";
  return `(The night is over: ${how}, and she came off on the morning tide${cost}. She was seen on the sands, and the coast will have heard of it by noon.${failed} Quit to leave it.)`;
}
