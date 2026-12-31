/**
 * What is said and told of a night shut in among the sands (orders/shut-in.ts; docs/design/the-pilots-channel.md, "The field gun"): the first lieutenant's work, the French and
 * their gun as they are seen from the deck, what it did to her, and the ship lost. Speech by docs/references/period-language.md, the telling by narrator-style-guide.md. Invented.
 */
import * as Maths from "../core/maths.ts";
import { compassWords } from "../core/angles.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { rangeTo } from "../core/relative.ts";
import { countWords, numberWords, theCount } from "../core/words.ts";
import type { Means } from "../orders/channel-sand.ts";
import { barWater } from "../orders/channel.ts";
import { casualtiesOf } from "../orders/damage.ts";
import { fieldPiece, gunServed } from "../orders/field-gun.ts";
import { soldiersOf } from "../orders/ferry.ts";
import { ours, type World } from "../orders/world.ts";
import { hour, woodHeard } from "./sand-words.ts";
import { firstLieutenantOf } from "./speaker.ts";

type Data = Record<string, unknown>;
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** "about five hundred yards", "about twelve hundred and fifty yards": to the fifty. */
function yardsAbout(n: number): string {
  const m = Math.round(n / 50) * 50, over = m > 1000 && m % 1000 !== 0;
  return `about ${over ? `${numberWords(Math.floor(m / 100))} hundred${m % 100 ? " and fifty" : ""}` : m === 1000 ? "a thousand" : countWords(m)} yards`;
}

/** The first lieutenant, told to see to her: what he will do. */
export function readyWords(means: readonly Means[], sand: boolean): string {
  if (!sand) return "Aye aye, sir. I'll have the guns lashed, and the boats laid out clear of her, and she'll sit down as easy as she can.";
  if (!means.length) return "Aye aye, sir. There's water enough coming to lift her as she is. I'll have the guns lashed before the ebb leaves her.";
  const said = [means.includes("water") ? "start her water now" : "", means.includes("bowers") ? "have both bowers carried out over the sand at low water" : "", means.includes("dig") ? "set the rest of the people to dig her out" : ""].filter(Boolean);
  return `Aye aye, sir. I'll ${said.length > 1 ? `${said.slice(0, -1).join(", ")}, and ${said.at(-1)}` : said[0]}, and we'll heave on her with the flood.`;
}

/** What is said on deck as it happens (`ShutIn`); null for what the end tells. */
export function shutInWords(d: Data): string | null {
  switch (d.what) {
    case "low-water": {
      const did = d.means as Means[];
      return `${did.includes("bowers") ? "Both bowers are out across the sand, sir, and ready to heave on when the flood makes." : ""}${did.includes("dig") ? " The people have dug all about her, with the ballast shovels, and mess kids when there were no more shovels." : ""}`.trim();
    }
    case "heaves": return "The flood's round her, sir, and I've every man at the bars who can find room there.";
    case "lanterns": return "Two lanterns on the sand, sir, coming out from the beach. They'll be after shellfish, on a tide like this... They've stopped. They've seen us, sir: they're going back a good deal faster than they came.";
    case "horseman": return `A horseman came down on to the sand just now, sir, with a lantern at his saddle. He looked at us as long as it would take a man to count our ports, and he's gone up the beach at a gallop. ${d.soldiers ? "M. de Kergoat says that he's a chasseur, and that he's gone to Erquy for a gun. He gives them" : "He'll have gone to Erquy for a gun, sir, for there's none nearer. I'd give them"} about three hours to bring it here.`;
    case "team": {
      const bears = Number(d.bears), ours = !bears ? "Not a gun of ours will bear on it as she lies." : `${upper(countWords(bears))} of our guns ${bears === 1 ? "bears" : "bear"} on it as she lies.`;
      return `Lanterns at the head of the beach, sir, ${compassWords(Number(d.bearing))} of us, and horses: I can hear the chains. It's a field-piece, and they're taking the team out, ${yardsAbout(Number(d.yards))} off. ${ours}`;
    }
    case "day": return `${d.afloat ? "We're inside the sands yet, sir," : "We're on the sand yet, sir,"} and it's light enough for the whole of that shore to see us. There's a horseman stopped on the beach to look... He's off again, at a gallop, by the road to Saint-Brieuc. They'll have the news of us in every battery in the bay by noon.`;
    case "round": return `She's round, sir, and ${countWords(Number(d.bears))} of our guns ${Number(d.bears) === 1 ? "bears" : "bear"} on that field-piece. The sweeps are coming in, and the men are going back to their guns. (fire on the field-piece as they bear)`;
    case "miss": return d.over ? "That went over us, sir." : "That pitched short of us, sir.";
    case "clear": return "We're out of reach of that gun, sir.";
    default: return null;
  }
}

/** The gun opens: where the flash was. */
export function gunOpensWords(world: World): string {
  const b = fieldPiece(world)!, me = ours(world).ship, bearing = (Maths.atan2(b.x - me.x, b.y - me.y) * 180) / Math.PI;
  return `A flash on the beach, sir, ${compassWords(bearing)} of us! They've opened on us with the field-piece.`;
}

/** What the gun did to her: "She was hulled seven times, and has three killed and nine wounded." Null if it never fired. `aloft`, what the officers have told him of since it opened: her rigging cut, or her sails. */
export function harmOf(world: World): { hits: number; killed: number; wounded: number; aloft?: "rigging" | "sails" } | null {
  const b = fieldPiece(world), { killed, wounded } = casualtiesOf(ours(world));
  if (b?.opened === undefined) return null;
  const told = (ours(world).rulings?.told ?? []).filter((x) => x.t >= b.opened!).flatMap((x) => x.items.map((i) => i.what));
  const aloft = told.some((w) => w === "braces" || w === "stay" || w === "mast") ? "rigging" as const : told.includes("sail") ? "sails" as const : undefined;
  return { hits: b.hits ?? 0, killed, wounded, ...(aloft ? { aloft } : {}) };
}
const times = (n: number): string => (n === 1 ? "once" : n === 2 ? "twice" : `${countWords(n)} times`);
const lossWords = (h: { killed: number; wounded: number }): string => (!h.killed && !h.wounded ? "nobody is hurt" : `${h.killed ? `${countWords(h.killed)} ${h.killed === 1 ? "man is" : "men are"} killed` : "nobody is killed"} and ${h.wounded ? `${countWords(h.wounded)} wounded` : "none wounded"}`);
/** For the line that closes the night. */
export function harmLine(world: World): string {
  const h = harmOf(world);
  return !h ? "" : !h.hits ? h.aloft ? ` The field-piece never put a ball into her, though it cut her ${h.aloft}${h.killed || h.wounded ? `, and ${lossWords(h)}` : ""}.` : " The field-piece never touched her." : ` She was hulled ${times(h.hits)}, and ${lossWords(h)}.`;
}

/** She got away from it: told when the land is out of sight. */
export function gotAwayWords(world: World): string[] {
  const h = harmOf(world), first = firstLieutenantOf(world);
  if (!h) return [];
  if (!h.hits && h.aloft) return [`The gun on the beach was fired at you from ${hour(fieldPiece(world)!.opened!)}, and never put a ball into her hull, for which ${first} gives the credit to the dark. It has cut her ${h.aloft === "sails" ? "sails, and the sailmaker and his mate are sitting under the holes with their needles" : "rigging, and the boatswain's mates are aloft splicing it"}.${h.killed || h.wounded ? ` ${upper(lossWords(h))}.` : ""}`];
  if (!h.hits) return [`The gun on the beach was fired at you from ${hour(fieldPiece(world)!.opened!)}, and never touched her, for which ${first} gives the credit to the dark.`];
  const holes = `The carpenter has been round her with a lantern, and has found ${h.hits === 1 ? "one place" : `${countWords(h.hits)} places`} where the field-piece on the beach put a ball into her.`;
  if (!h.killed && !h.wounded) return [`${holes} Nobody was in the way of ${h.hits === 1 ? "it" : "any of them"}, which the surgeon has come on deck to tell you himself.`];
  const dead = h.killed ? `${upper(theCount(h.killed))} ${h.killed === 1 ? "man who was killed is" : "men who were killed are"} being sewn up in ${h.killed === 1 ? "his hammock" : "their hammocks"}, and at noon you must read the service over ${h.killed === 1 ? "him" : "them"}.` : "";
  return [`${holes} The surgeon has ${h.wounded ? `${numberWords(h.wounded)} wounded below, and you go down to see ${h.wounded === 1 ? "him" : "them"} before you will look at the damage` : "no wounded to show you"}. ${dead}`.trim()];
}

/** She was on the sand yet when it was day, or inside the bar (`Channel.seen`), and what will come of it: told when the land is out of sight. */
export const seenThereWords = (world: World): string[] => (!world.channel?.seen ? [] : [`It was day before she was ${world.channel.seen === "afloat" ? "out over the bar" : "off the sand"}, and a horseman had been to look at her and had gone away by the road to Saint-Brieuc. You must look for a double guard in every battery from Bréhat to Saint-Cast before the day is out, and for all of this week.`]);

/** The ship lost upon the sands. */
export function lostWords(world: World, o: { how: "filled" | "daylight"; landed: boolean }): string[] {
  const first = upper(firstLieutenantOf(world)), men = soldiersOf(world), n = men?.ferried?.aboard ?? 0, b = fieldPiece(world), fires = !!b && gunServed(world) && b.opened !== undefined && rangeTo(b, ours(world).ship) <= b.field!.reach, bar = barWater(world), at = aboutTimeWords(world.t);
  const saw = o.how === "filled"
    ? `At ${at} the carpenter comes aft to tell you that she has nine feet of water in her, and that the pumps will not bring it down again if they are kept going until noon. She does not stir upon the sand, and ${first} does not think that any tide will lift her.`
    : `By ${at} it is broad day, ${bar && bar.from > world.t ? "the water has gone from the bar" : "the tide has turned with her still fast upon the bank"}, and she must sit down upon the sand for a second time where everybody can see her. A battalion has come down from the road, and is drawn up along the head of the beach${fires ? ", on either side of a gun which is fired into her once in every minute" : ""}. When the ebb has gone out they will have only to walk to her.`;
  const boats = n ? `You send ${theCount(n)} soldiers to the boats before anybody else, because the French shoot such men when they take them, and as many of your wounded with them as there is room for.` : "You send the wounded away in the boats, with as many of the hands as there is room for.";
  const end = `${boats} ${first} throws the signal book overboard with a shot in the cover, and comes back to you, and when the last boat is away you have the colours hauled down, to save the lives of those who are left.`;
  return [saw, ...(!o.landed && men && o.how === "daylight" && men.count > n ? [woodHeard(n ? `${theCount(men.count - n)} whom you had to leave` : theCount(men.count))] : []), end];
}
