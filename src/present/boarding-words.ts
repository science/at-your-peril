/**
 * What is said on our quarterdeck with a ship fast alongside (docs/design/boarding-while-fighting.md, B1), for each `DeckFight` event, with the orders that would answer
 * it in brackets; what the captain is told when he asks how they do; and the end of it (`boardingReport`), by the narrator (docs/references/narrator-style-guide.md).
 * The deck speaks by docs/references/period-language.md. What is guessed is said as a guess: no number of the model's is told.
 */
import { norm180 } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import { numberWords } from "../core/words.ts";
import { across, partyBy, sideIn, type Place } from "../orders/deck-fight.ts";
import {
  widest, assess, bandState, pressedAt, toSend, wholeCost, counsel, howGoes, hurtThere, LEADS, seenIn, soldiersToGo,
  type HandToHand, type GrapeAnswer, type SendAnswer,
  FULL, leadOf,
} from "../orders/boarding.ts";
import { captainOf } from "../orders/captain.ts";
import { chance, worsted } from "../orders/laying-on.ts";
import { madeFast } from "../orders/holds.ts";
import * as Maths from "../core/maths.ts";
import { MUSKET_REACH } from "../orders/musketry.ts";
import { MEN_SEEN_RANGE } from "../orders/seen.ts";
import { fitSoldiers, SOLDIERS } from "../orders/soldiers.ts";
import { ours, type World } from "../orders/world.ts";
import { frigateSoon } from "./picket-words.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const n = (x: number): string => numberWords(Math.round(x));
/** Men by eye: "thirty or so", "a dozen", "a handful". */
export function byEye(x: number): string {
  if (x <= 0) return "nobody";
  if (x < 4) return "two or three";
  if (x < 9) return "half a dozen";
  if (x < 15) return "a dozen";
  return x >= 95 ? "a hundred and more" : `${n(Math.round(x / 10) * 10 || 20)} or so`;
}
/** "in the waist", "on the quarterdeck": whose it is, before it. */
const inOn = (place: Place, whose: string): string => `${place === "waist" ? "in" : "on"} ${whose} ${place}`;
const PLACE: Record<Place, string> = { forecastle: "forecastle", waist: "waist", quarterdeck: "quarterdeck" };
/** Who leads them now, for their name: Mr Coombe's people, once he has taken over Mr Lisle's. */
const headOf = (b: HandToHand, band: string): string => (band === "marines" || band === SOLDIERS ? `the ${band}` : leadOf(b, band === "second" ? "second" : "first"));
const people = (b: HandToHand, band: unknown) => (band === "marines" || band === SOLDIERS ? `The ${band}` : `${cap(headOf(b, String(band)))}'s people`);
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

export function boardingWords(d: Record<string, unknown>, world: World): string {
  const b = world.handToHand!, at = PLACE[d.at as Place], men = Number(d.men ?? 0), band = String(d.band ?? "");
  switch (d.what) {
    case "opening": return b.open ? openingAtSea(b) : b.repels ? `She means to board, sir. They're leaving their after guns, and there's a crowd going forward with cutlasses.${b.fight.tops?.hers ? " There's men with muskets in her tops." : ""} She'll be into our larboard quarter in two or three minutes, her gangway to our quarterdeck and her bowsprit over our forecastle. (repel boarders; or load with grape and hold it; or marines to the waist)` : opening(b);
    case "too-soon": return `If you'll have my opinion, sir, it's too soon. ${d.whole ? "She has hardly been hurt" : "She's been hurt, but not enough"}, and they'll have everybody at the rail to meet us. I'd give her some broadsides first, and grape at the last. (fire as they bear; or load with grape; or hold on)`;
    case "ripe": return `${d.mast ? "She's lost a mast, sir, and they're all about the wreck of it" : "She's had a bad time of it, sir: there's not half of them moving about as there was"}. I think we could board her now. (board her on the quarter; or stand by to board)`;
    case "means-to-board": return `She's bearing down on us, sir, and she's not coming to bring her guns to bear. I think she means to board. ${d.told ? "Our people are told off for it. (load with grape; or repel boarders; or haul off)" : "(repel boarders; or load with grape; or haul off)"}`;
    case "they-muster": return `They're coming away from her guns, sir, and there's a crowd in her waist with cutlasses. She'll be into us as soon as she can get alongside.${d.told ? "" : " (repel boarders; or load with grape)"}`;
    case "shies": return "She'll not have it, sir. She's hauling off from us as fast as she can. We'll not get alongside her while she has room to do that and the sails to do it with.";
    case "waits": return "She can't get away from us, sir, and I think her captain knows it. They've pikes at her rail, and she's keeping her broadside to us.";
    case "he-cuts": return `They're at the ropes with axes, sir! He wants to be rid of us.${d.over ? " Our people will be left in her." : ""} (marines, fire at her waist; or keep her fast)`;
    case "takes-over": return "I have the deck, sir, and I'll fight her as I think you would. Send up if you want it otherwise.";
    case "cannot-reach": return "She can't get hold of us yet, sir. Her boarders are still in her waist, and her guns are the more short-handed for it. (haul off; or fire as they bear)";
    case "sheers-off": return `${d.why === "time" || d.why === "too far" ? "She has given it up, sir. She couldn't get alongside us." : d.why === "lost to sight" ? "She has given it up, sir. I doubt they can see us." : "She has thought better of it, sir. I think they don't like the look of us."} They're going back to their guns.`;
    case "her-soldiers": return `There's soldiers in her, sir${d.lying ? ", lying down along her deck" : " at her rail"}: ${byEye(men)}, over and above her own people. ${d.lying ? "They were not meant to be seen, I think." : "They'll be meant for our deck, or to keep us off theirs."}`;
    case "soldiers-up": return d.at === "lying" ? "The soldiers are up, sir, and lying down behind the hammocks. She can't see them there unless she comes very near." : d.at === "rail" ? `The soldiers are up, sir, and at the rail${b.guns === undefined ? ", and their officer asks where he's to go. (soldiers over; or soldiers, fire at her " + PLACE[widest(b)] + ")" : "."}` : "The soldiers are below, sir, all of them.";
    case "soldiers-hit": return d.at === "below" ? `That one came in among the soldiers, sir, below. There's ${n(men)} of them hurt.` : `The soldiers are catching it, sir. There's ${n(men)} of them down${d.at === "rail" ? ", standing there. (soldiers lie down; or soldiers below)" : "."}`;
    case "gather": return gatherWords(d.plan as string | undefined);
    case "touches": return "She's into us, sir! They've grapnels in our mizen chains, and in the fore rigging.";
    case "still": return `We've lain here some while, sir, and neither of us has gone over. He'll come over to us, or he'll cut. I'd sooner it was our choice than his. ${boardingAdvice(world) ?? ""}`.trim();
    case "they-come": return d.walks ? `They've seen how few we are, sir. They're coming aboard ${inOn(d.at as Place, "our")}, walking, as if it were a quay! ${sending(b, d.at as Place)}` : `${theyCome(b, d)} ${sending(b, d.at as Place)}`;
    case "lost-place": return `They have our ${at}, sir!${d.at === "quarterdeck" ? " We're all of us back at the mainmast." : ""} ${sending(b, d.at as Place)}`;
    case "cleared": return d.at === "quarterdeck" ? "We have the quarterdeck again, sir." : `The ${at} is clear of them, sir.`;
    case "we-give": return d.to ? `${givers(b, band)} are giving back from the ${PLACE[d.from as Place]}, sir.` : `${givers(b, band)} have run below, sir.`;
    case "again": return `They're getting them together for another try, sir. I'd look for them ${d.at === "waist" ? "in our waist" : `on our ${at}`}, where there's fewest of us. ${sending(b, d.at as Place)}`;
    case "leaves": return "They've had enough, sir. They're at the lashings with axes. We can let her go, or keep her and follow them. (keep her fast; or boarders away; or cut her clear)";
    case "they-hang": return "They're hanging back at the rail, sir. They don't care for the look of it.";
    case "they-are-cut-off": return `She's clear of us, sir, and there's ${n(men)} of her people left aboard us.`;
    case "they-surrender": return `They've thrown down their arms, sir: ${n(men)} of them.`;
    case "formed": return formedWords(b, d);
    case "goes": return `${headOf(b, band)}'s people are up, ${n(men)} of them, and going.`;
    case "over-first": return band === SOLDIERS ? `The soldiers are going over ${d.way === "bowsprit" ? "by the bowsprit" : d.way === "chains" ? "by the fore chains" : "her rail"}, sir, and their officer before them.` : d.way === "bowsprit" ? `${cap(headOf(b, band))} is out along the bowsprit, sir, and into her head.` : d.way === "chains" ? `${cap(headOf(b, band))} has jumped for her fore chains, sir.` : band === "marines" ? "The marines are over the gangway, sir." : `${headOf(b, band)} is over her rail, sir, and they're after him.`;
    case "over-all": return `${people(b, band)} are all across, sir.`;
    case "hang-back": {
      const where = d.bows ? "on the bowsprit" : "in the gangway", there = Number(d.over) ? `, with ${n(Number(d.over))} over there already` : "";
      return `${people(b, band)} are hanging ${where}, sir${there}. ${d.leader ? "They've seen what's waiting for them." : "There's nobody to give them a lead."} (recall the boarders${d.bows ? "" : `; or clear her ${PLACE[widest(b)]} with grape`})`;
    }
    case "taken": return takenWords(b, d);
    case "held": return `They've come at our people ${inOn(d.at as Place, "her")} again, sir, and been thrown back.`;
    case "driven": return `They've driven our people off her ${at}, sir.`;
    case "they-give": return d.to ? `They're giving ground ${inOn(d.from as Place, "her")}, sir, and falling back to her ${PLACE[d.to as Place]}.` : `They're running below from her ${PLACE[d.from as Place]}, sir.`;
    case "they-break": return d.again ? "The rest of them are going back over the rail, sir." : "They've had enough of it, sir, and are going back over the rail. If you mean to follow them, this is the time. (boarders away; or second party away; or hold what you have)";
    case "ours-break": return `Our people are breaking, sir. They're coming back over the side anyhow.`;
    case "home": return `${people(b, band)} are back aboard, sir: ${men ? n(men) : "none"} on their feet${Number(d.lost) ? `, and ${n(Number(d.lost))} not` : ""}.${againWords(b, band)}${hurtWords(b, d.hurt)}`;
    case "rallied": return `${cap(String(d.leader))} has ${n(men)} together in the waist, sir. ${Number(d.guns) < 12 ? "There's hardly a man left to the guns." : "That's what the guns and the braces can spare."} (boarders away; or boarders lie down)`;
    case "guns": return `There's thirty yards and more between us, sir, and the guns bear. She has ${byEye(seenIn(b, { deck: "hers", place: "waist" }) + seenIn(b, { deck: "hers", place: "forecastle" }) + seenIn(b, { deck: "hers", place: "quarterdeck" }))} on deck to work her and fight her with. (fire at the ${world.ships.find((v) => v.id === b.enemy)!.ship.name} as they bear)`;
    case "cut-off": return `She's clear of us, sir, and ${n(men)} of our people are in her.`;
    case "surrendered": return `I can see hands up on her deck, sir. That's ${n(men)} of ours who have given it up.`;
    case "leader-down": return band === SOLDIERS ? "The soldiers' officer is down, sir. They're going on without him." : d.name === LEADS.first ? (d.here ? "Mr Lisle's hit, sir. They're taking him below." : "Mr Lisle is down, sir. I saw them drag him clear of it.") : d.name === LEADS.second ? (d.here ? "The boatswain's hit, sir." : "The boatswain is down, sir.") : "The man who was leading them is down, sir.";
    case "captain-down": return "That was their captain, sir, by the skylight. He's down, and they're carrying him below.";
    case "aloft": return "The marines are in the tops, sir, and picking their men.";
    case "from-aloft": return "The marines are down from the tops, sir.";
    case "grape-ours": return Number(d.own) ? `That was in among them all ${inOn(d.at as Place, "her")}, sir: ${byEye(Number(d.struck))} of theirs down, and ${n(Number(d.own))} of ours.` : Number(d.struck) ? `That was well in among them ${inOn(d.at as Place, "her")}, sir: ${byEye(Number(d.struck))} down. ${Number(d.left) > 3 ? `There's ${byEye(Number(d.left))} on their feet there yet.` : "There's hardly a man standing there."}` : `It went over them, sir. There's ${byEye(Number(d.left))} ${inOn(d.at as Place, "her")} yet.`;
    case "grape-hers": return Number(d.struck) === 0 ? "Grape, sir, and all of it in the hammocks." : d.formed && Number(d.struck) >= 4 ? `Grape, sir, right among the boarders: ${n(Number(d.struck))} down. They can't stand there and be shot at. (boarders lie down; or boarders away)` : `Grape, sir, into the ${at}: ${n(Number(d.struck))} down.`;
    case "lull": { const counselled = boardingAdvice(world) ?? "";
      if (d.standOff && counsel(b) === "no-more") return `${howWords(world)} I'd not send any more, sir. There are too many of them for what we have left. ${STAND_OFF.replace("Or we", "But we")}`;
      return `${howWords(world)} ${d.again ? again(counselled) : counselled}${d.standOff ? ` ${STAND_OFF}` : ""}${d.tops ? " The marines might do more from the tops, sir. (marines into the tops)" : ""}`.trim(); }
    case "he-calls": return Number(d.over) ? `They're leaving their guns to come at our people, sir, ${byEye(Number(d.seen))} of them. (second party after him; or clear her waist with grape)` : `He has seen our boarders, sir. They're leaving their guns and crowding up to the rail to meet us, ${byEye(Number(d.seen))} of them. They stand thick for grape. (clear her waist with grape; or boarders lie down; or boarders away)`;
    case "he-sends-back": return "They're going back to their guns, sir.";
    case "colours": return "Her colours are down, sir! Somebody has cut the halyards. They're fighting on forward for all that.";
    case "nobody-there": return `There's nobody left ${inOn(d.at as Place, "her")} to fire at, sir. I can see ${byEye(Number(d.seen))} of them ${inOn(d.to as Place, "her")}. (clear her ${String(d.to)} with grape)`;
    case "lashing": return Number(d.left) > 1 ? `One of the ropes ${d.aft ? "aft" : "forward"} has gone, sir. There are ${n(Number(d.left))} on her yet.` : Number(d.left) ? `The ${d.aft ? "after" : "forward"} lashing has parted, sir. She's held by the ${(d.holds ? d.holds === "fore" : d.aft) ? "forward" : "after"} one. (keep her fast)` : d.fast ? "The last lashing's gone, sir, but we're foul of her yet, and that holds her. (keep her fast)" : `The last lashing's gone, sir, and there's nothing to hold her.${Number(d.over) ? ` There's ${n(Number(d.over))} of ours over there. (recall the boarders; or keep her fast)` : " (keep her fast)"}`;
    case "lashed": return "She's fast again, sir.";
    case "apart": return Number(d.over) ? "There's water between us now, sir. Nobody will jump that." : "There's water between us, sir, and nobody of ours over there.";
    case "ended": return endWords(d);
    default: return "";
  }
}

/** Fast, in a fight that began at the guns: how she lies, and how many he can see where it matters. */
function openingAtSea(b: HandToHand): string {
  const w = b.fight.ways, end = (id: string) => (id === "gangway" ? "gangway" : id === "chains" ? "fore chains" : "bowsprit");
  const lies = w.map((x, i) => (b.repels || (i === 0 && x.id === "chains" && w.length === 1) ? `${i ? "her" : "Her"} ${end(x.id)} ${x.id === "bowsprit" ? "is over" : "against"} our ${PLACE[x.ours]}` : `${i ? "our" : "Our"} ${end(x.id)} ${x.id === "bowsprit" ? "over" : "against"} her ${PLACE[x.hers]}`));
  const at = widest(b), seen = seenIn(b, { deck: "hers", place: at }), first = b.band.first, called = first ? "" : b.repels ? " (repel boarders)" : " (stand by to board; or clear her " + PLACE[at] + " with grape)";
  if (b.repels) return `She's into us, sir! They've grapnels in our rigging. ${list(lies)}. There's ${byEye(seen)} ${inOn(at, "her")}, and they mean to come.${called}`;
  return `She's fast, sir! ${list(lies)}. There's ${byEye(seen)} ${inOn(at, "her")}.${first ? ` ${cap(headOf(b, "first"))}'s people are coming up from the guns.` : ` ${cap(headOf(b, "first"))} asks if he's to call his people.`}${called}`;
}

/** As the officers have it when it begins. */
function opening(b: HandToHand): string {
  const aft = seenIn(b, { deck: "hers", place: "quarterdeck" }), waist = seenIn(b, { deck: "hers", place: "waist" });
  return `She's fast, sir, fore and aft. Our gangway is against her quarterdeck, and our bowsprit's over her forecastle. There's ${byEye(aft)} on her quarterdeck, with some soldiers among them, and ${byEye(waist)} at her guns in the waist.${b.fight.tops?.hers ? " There's men with muskets in her tops, too." : ""} Mr Lisle asks if he's to call his people. (stand by to board; or clear her quarterdeck with grape; or marines, fire at her quarterdeck)`;
}

function formedWords(b: HandToHand, d: Record<string, unknown>): string {
  const who = headOf(b, String(d.band)), men = n(Number(d.men));
  if (d.repels) return `${cap(who)} has ${men} ${d.at === "waist" ? "in the waist" : `on the ${d.at}`}, sir, with pikes and cutlasses.${d.band === "first" && b.closes && !partyBy(b.fight, "first")?.lying ? ` There's half a crew left to each gun. Her grape will find fewer of them if they're lying down when she touches. (boarders lie down${b.closes && !b.fight.aim.ours?.grape ? "; or load with grape and hold it" : ""})` : ""}`;
  if (d.band === "second") return `${cap(who)} has ${men} more in the waist, sir, to follow. (second party after him; or take her forecastle with the second party)`;
  const base = `${who} has ${men} in the waist, sir. There's half a crew left to each gun.`;
  if (!d.first) return `${base} (boarders away; or boarders lie down)`;
  // His opinion once, and it may be wrong: he goes by the men he can count.
  return `${base} ${d.soon ? `If you ask me, it's too soon. I make it ${byEye(Number(d.aft))} ${inOn(widest(b), "her")}, and they look steady. I'd give them more grape first.` : `I think they've had enough over there, sir. I'd go now.`} (boarders away; or boarders lie down; or clear her ${PLACE[widest(b)]} with grape)`;
}

function takenWords(b: HandToHand, d: Record<string, unknown>): string {
  const left = (d.left as Place[]).map((p) => PLACE[p]), second = bandState(b, "second");
  const place = d.at as Place, lead = place === "quarterdeck" ? "Her quarterdeck is ours, sir. I can see our people round the wheel." : `They're cheering ${inOn(place, "her")}, sir. A boy has come back along the rail to say we have it.`;
  if (!left.length) return lead;
  const more = second === "over" || second === "gone" ? "hold what you have; or recall the boarders" : "second party after him; or hold what you have";
  return `${lead} They still have her ${list(left)}. (${more})`;
}

function againWords(b: HandToHand, band: string): string {
  const p = partyBy(b.fight, band);
  if (!p || p.gone || b.fight.apart || p.men < 6) return "";
  if (band === SOLDIERS) return " They'd go again if you gave the word. (soldiers over)";
  return p.leader && !p.leader.up ? ` They'd want somebody to lead them if they went again. ${b.band.second || partyBy(b.fight, "second") ? "One of the master's mates would do it." : "Mr Coombe would do it."} (rally the boarders)` : p.men < 24 ? " I could make them up again from the braces, if they're to go back. (rally the boarders)" : ` They'd go again, I think, if they were given a minute.${p.men < FULL ? " (rally the boarders)" : ""}`;
}

/** Those left lying in her: said once, when the party that left them is home. */
const hurtWords = (b: HandToHand, first: unknown): string => (first && hurtThere(b) > 2 ? ` There's ${n(hurtThere(b))} or so of ours lying hurt over there.` : "");
/** Cut clear and lie off: put forward once after a rush has failed, and never where men of ours are in her. */
const STAND_OFF = "Or we might cut her clear and lie off, and fight her with the guns again. (cut her clear)";

function endWords(d: Record<string, unknown>): string {
  switch (d.how) {
    case "carried": return "She's ours, sir. They've thrown down their arms, and we have a man at every hatch.";
    case "struck": return "They're calling for quarter, sir. She has struck.";
    case "lost": return d.guns ? "There's nobody left to fight her with, sir. It's over." : "They have the deck, sir. There's nothing more to be done.";
    default: return "She's away, sir.";
  }
}

/** What he answers to "how does Mr Lisle do?". */
export function howWords(world: World): string {
  const b = world.handToHand;
  if (!b) return "We've nobody over there, sir.";
  const all = howGoes(b);
  if (b.closes) return `She's ${b.closes.left > 100 ? "two minutes" : b.closes.left > 45 ? "a minute" : "half a minute"} off, sir.${standingWords(b)}`;
  if (!all.length && b.repels) return `${standingWords(b).trim()} ${theirsWords(b)}`.trim();
  if (!all.length) {
    const a = assess(b), first = bandState(b, "first");
    const have = first === "stations" ? "Mr Lisle has not called his people yet" : first === "coming" ? "Mr Lisle's people are coming up" : first === "gone" ? "There's nobody left of Mr Lisle's party to send" : partyBy(b.fight, "first")!.leader?.up === false ? `There's ${n(partyBy(b.fight, "first")!.men)} of Mr Lisle's people in the waist, and nobody to lead them` : `${cap(leadOf(b, "first"))} has ${n(partyBy(b.fight, "first")!.men)} in the waist`;
    return `${have}, sir. I make it ${byEye(a.seen)} of them on their feet over there, ${byEye(a.aft)} aft${a.formed ? ", and they've left their guns for the rail" : ""}. She's held by ${b.fight.lashings.length ? `${n(b.fight.lashings.length)} ${b.fight.lashings.length > 3 ? "ropes" : b.fight.lashings.length > 1 ? "lashings" : "lashing"}` : madeFast(world, ours(world).id, b.enemy) ? "nothing but the gear that's foul" : "nothing"}.`;
  }
  return all.map((h) => {
    const who = h.band === "marines" || h.band === SOLDIERS ? `The ${h.band}` : cap(h.leader ? headOf(b, h.band) : `${headOf(b, h.band)}'s people`), plural = !h.leader || h.band === "marines" || h.band === SOLDIERS;
    const where = h.at === "quarterdeck" ? "on her quarterdeck" : `in her ${PLACE[h.at]}`, enemy = seenIn(b, { deck: "hers", place: h.at });
    if (h.back) return `${who} ${plural ? "are" : "is"} coming back, sir.`;
    const seen = h.at === "forecastle" ? "I can't see much for the smoke, but I hear them at it" : enemy ? `there's ${byEye(enemy)} against them` : "there's nobody against them there";
    return `${who} ${plural ? "are" : "is"} ${where}, sir, with ${h.over ? n(h.over) : "none"} over${h.crossing > 2 ? ` and ${n(h.crossing)} still to go` : ""}; ${seen}.${h.fighting ? (h.worn ? " They're giving, by the look of it." : " They're holding their own.") : ""}`;
  }).join(" ");
}

/** By which way they come, and where. */
const theyCome = (b: HandToHand, d: Record<string, unknown>): string => d.way === "gangway" ? `They're coming over the side, sir, ${b.open ? (d.at === "waist" ? "into the waist" : `on to the ${PLACE[d.at as Place]}`) : b.repels ? "on to the quarterdeck" : "after our people, into the waist"}!` : d.way === "chains" ? `They're coming by the fore chains, sir, into the ${PLACE[d.at as Place]}!` : `They're coming in along the bowsprit, sir, on to the forecastle!`;
/** Where our own people stand. */
function standingWords(b: HandToHand): string {
  const at = (["quarterdeck", "waist", "forecastle"] as const).map((place) => ({ place, n: sideIn(b.fight, "ours", { deck: "ours", place }) })).filter((x) => x.n > 0);
  return at.length ? ` We've ${list(at.map((x) => `${n(x.n)} ${x.place === "waist" ? "in the waist" : `on the ${x.place}`}`))}.` : "";
}
/** And theirs: aboard us, and in her by eye. */
function theirsWords(b: HandToHand): string {
  const here = (["quarterdeck", "waist", "forecastle"] as const).map((place) => ({ place, n: sideIn(b.fight, "hers", { deck: "ours", place }) })).filter((x) => x.n > 0);
  return here.length ? `There's ${list(here.map((x) => `${byEye(x.n)} of them ${x.place === "waist" ? "in the waist" : `on the ${x.place}`}`))}.` : `There's none of them aboard us, and I make it ${byEye(assess(b).seen)} on their feet in her.`;
}
/** Who may be sent to a place of our own, as orders. */
function sending(b: HandToHand, at: Place): string {
  const xs = toSend(b, at).map((id) => `${id === "first" ? "first party" : id === "second" ? "second party" : id} to the ${at}`);
  return xs.length ? `(${xs.join("; or ")})` : "(hold what you have)";
}
const givers = (b: HandToHand, band: string): string => (band === "marines" || band === SOLDIERS ? `The ${band}` : band === "guns" ? "The guns' crews" : band === "aft" ? "The afterguard" : `${LEADS[band as "first"] ? `${cap(headOf(b, band))}'s` : "Our"} people`);
/** What can be seen of his plan while she comes. */
function gatherWords(plan: string | undefined): string {
  switch (plan) {
    case "together": return "They're thick in her waist, sir, soldiers and all, and hardly a man forward. I'd look for them on the quarterdeck. (repel boarders; or clear her waist with grape; or marines to the quarterdeck)";
    case "two-ends": return "There's a crowd in her waist, sir, and soldiers by her foremast. I'd look for them aft, and in our waist at the same time. (repel boarders; or second party to the waist; or clear her waist with grape)";
    case "forward": return "They're thickest by her foremast, sir, with the soldiers amidships. I'd look for them in our waist, by the chains. (first party to the waist; or clear her forecastle with grape; or marines to the quarterdeck)";
    default: return "I can't make out where they are for the smoke, sir. They might come anywhere. (repel boarders; or second party to the waist; or clear her waist with grape)";
  }
}

/** What his order to send a party is answered. */
export function sendWords(b: HandToHand, a: SendAnswer, who: "first" | "second" | "marines" | "soldiers"): string {
  const body = who === "marines" || who === "soldiers", name = body ? `The ${who}` : headOf(b, who);
  if (a.ok) {
    const way = a.by === "gangway" ? "over the gangway" : a.by === "bowsprit" ? "by the bowsprit" : "by the fore chains";
    return a.calls ? `${name === LEADS.second ? "The boatswain" : cap(name)} is calling them up, sir, and will go ${way} as soon as he has them.` : `${who === "second" ? "Second party" : who === "marines" ? "Marines" : who === "soldiers" ? "Soldiers" : "Boarders"} away, sir, ${way}!`;
  }
  switch (a.why) {
    case "gone": return `There's nobody left of ${body ? `the ${who}` : `${name}'s party`} to send, sir.`;
    case "none-left": return "There are no more hands to call, sir.";
    case "over": return `${body ? "They're" : `${name}'s people are`} on their way over now, sir.`;
    case "closes": return "She's not touched us yet, sir. (repel boarders)";
    case "broken": return "They're coming back in a crowd, sir. They must get their breath before they'll hear anything.";
    default: return "She's going off from us, sir. We can't get at her.";
  }
}

export function grapeWords(b: HandToHand, a: GrapeAnswer, at: Place | null): string {
  if (at === null) return "Hold your fire there! They've stopped, sir.";
  switch (a) {
    case "aye": return `Grape into her ${PLACE[at]}, aye aye, sir: as fast as they can load.`;
    case "held": return `Load with grape, and hold it till she touches. It'll go into her ${PLACE[at]}, sir.`;
    case "no-bear": return `None of ours will bear on her ${PLACE[at]} as we lie, sir. We can reach her ${list(b.fight.guns.filter((g) => g.side === "ours").map((g) => PLACE[g.bears.place]))}.`;
    case "own-people": return `Our own people are ${inOn(at!, "her")}, sir. It'll go through them as well as hers. (recall the boarders; or clear her ${PLACE[at]} with grape)`;
    case "regardless": return `Into her ${PLACE[at]}, sir, our people and all. God forgive us. As soon as they've loaded.`;
    case "no-crews": return "There are not hands enough left at the guns, sir.";
    case "nobody": return `There's nobody ${inOn(at!, "her")} to fire at, sir. They'll fire if anybody shows himself.`;
    case "apart": return "She's clear of us, sir.";
  }
}

/** What might be done now, when he asks. */
export function boardingAdvice(world: World, guns = false): string | null {
  const b = world.handToHand;
  if (!b || b.ended) return null;
  if (guns && b.guns !== undefined) return gunsAdvice(world);
  const f = b.fight, a = assess(b), first = bandState(b, "first");
  const laid = f.aim.ours?.grape;
  switch (counsel(b)) {
    case "prepare": return `I'd have Mr Lisle's people on the quarterdeck, sir, lying down till she touches, and grape in the guns. (${[first === "stations" ? "repel boarders" : "boarders lie down", ...(laid ? [] : ["load with grape and hold it"]), ...(soldiersToGo(b) ? ["soldiers to the quarterdeck"] : []), "marines to the waist"].join("; or ")})`;
    case "help": { const at = pressedAt(b)!, to = sending(b, at); return to === "(hold what you have)" ? "Everybody we have is at it, sir. They must hold. (hold what you have; or strike)" : `They want help ${at === "waist" ? "in the waist" : `on the ${at}`}, sir. ${to}`; }
    case "follow-up": return `They're out of breath, sir, and so are we. If we go over now we may have her. If not, I'd be rid of her. (boarders away; or clear her waist with grape; or cut her clear)`;
    case "stand": return `They're not done with us yet, sir. I'd give her grape while we wait. (${laid ? "" : "clear her waist with grape; or "}boarders lie down; or cut her clear)`;
    case "apart": return "She's clear of us, sir. There's nothing we can do for them but hope they carry her.";
    case "lash": return "I'd have another lashing on her, sir, whatever else. If she goes, they go with her. (keep her fast)";
    case "back-up": if (soldiersToGo(b)) return "I'd send the soldiers after them, sir, while they've a footing. It's what they came for. (soldiers over; or second party after him)";
      return `I'd back them up, sir, while they've a footing. ${sideIn(f, "ours", { deck: "hers", place: "forecastle" }) === 0 ? "By her forecastle, if you want her people looking two ways." : "Straight after them."} (second party after him; or take her forecastle with the second party)`;
    case "fight-on": return "They must fight it out now, sir. If they give, I'd have them back before she breaks away. (hold what you have; or recall the boarders)";
    case "hopeless": return "There's hardly anybody left on this deck, sir, and they can see it as well as I can. If they come, we can't keep them out. I'd be rid of her while there are hands to cut. (cut her clear; or strike)";
    case "no-more": return `I'd not send any more, sir. There are too many of them for what we have left. The guns may do it yet, or we can be rid of her. (${[...new Set(f.guns.filter((g) => g.side === "ours").map((g) => PLACE[g.bears.place]))].map((x) => `clear her ${x} with grape`).join("; or ")}; or cut her clear)`;
    case "soon": return `There's ${byEye(a.aft)} ${inOn(widest(b), "her")} yet, sir. I'd keep the boarders down behind the hammocks and give her grape until it's thinner. (${[first === "stations" ? "stand by to board" : partyBy(f, "first")?.lying ? "" : "boarders lie down", laid === widest(b) ? "" : `clear her ${PLACE[widest(b)]} with grape`].filter(Boolean).join("; or ") || "boarders away"})`;
    case "second": return "They're too few to go alone, sir. I'd have the boatswain's people up as well, and send them both. (call the second party)";
    case "go": return `I'd go now, sir. She'll not be any weaker for our waiting, and the lashings won't last for ever. (${first === "stations" ? "stand by to board" : "boarders away"}${soldiersToGo(b) ? "; and then soldiers over" : ""})`.replace("; and then", "; or");
  }
}
/** The same while the ships are at their guns, in an open-sea fight (laying-on.ts): what he would order now, each an order to give. */
export function gunsAdvice(world: World): string | null {
  return gunsFirst(world)?.replace(/ \(/, (x) => `${frigateSoon(world)}${x}`) ?? null; // (and with a frigate coming, the time there is, before the orders)
}
function gunsFirst(world: World): string | null {
  const b = world.handToHand;
  if (!b?.open || b.ended || b.guns === undefined) return null;
  const me = ours(world), v = world.ships.find((x) => x.id === b.enemy)!, coming = captainOf(v)?.boarding, st = me.guns, task = me.crew.task?.kind;
  if (coming) return `She means to board us, sir. I'd have grape in the guns for her as she comes, and men told off to meet them. (${["load with grape", ...(b.open.repel ? [] : ["repel boarders"]), "haul off"].join("; or ")})`;
  const beam = norm180(bearingTo(me.ship, v.ship) - me.ship.heading) < 0 ? "larboard" : "starboard"; // the side she is on, where the guns are
  const m = captainOf(v)?.mind, s = me.soldiers, range = Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y);
  if (s && fitSoldiers(me) >= 6) {
    if ((s.going?.to ?? s.at) === "rail" && range > MUSKET_REACH * 1.5) return `I'd have the soldiers out of sight, sir. ${range <= MEN_SEEN_RANGE ? "He can count them from there, and he'll not let us near him." : "They do no good at the rail at this distance."} (soldiers lie down; or soldiers below)`;
    if (task === "alongside" && (s.going?.to ?? s.at) === "below") return "The master is laying us aboard of her, sir. I'd have the soldiers up now, and lying down, so that she's not to know of them till they're over her rail. (soldiers on deck; or load with grape)";
  }
  if (task === "alongside" && m?.stands) return `She can't get from us, sir, and they're waiting at her rail with pikes. I'd give them grape as we touch, and send nobody till it's gone home. (${["load with grape", ...(b.band.first ? [] : ["stand by to board"])].join("; or ")})`;
  if (task === "alongside" && m?.fears) return `She keeps away from us, sir, and while she has her sails she can go on doing it. I'd cut up her rigging first, and board her when she can't run. (aim at her rigging; or keep her on our ${beam} beam, half a cable off)`;
  if (task === "alongside") return `The master is laying us aboard of her, sir. I'd have grape in the guns, and the boarders told off. (${["load with grape", ...(b.band.first ? [] : ["stand by to board"])].join("; or ")})`;
  if (chance(world)) return "I think she's had enough of it to be boarded, sir. I'd do it now, before they get their breath. (board her on the quarter; or stand by to board)";
  if (worsted(world)) return "We've had the worst of it, sir. I'd get out of her shot for a while and put things to rights, or close her and have done with it. (haul off and refit; or board her on the quarter)";
  const orders = [...(st?.fire === "as-they-bear" ? [] : ["fire as they bear"]), ...(me.crew.station ? [] : [`keep her on our ${beam} beam, a cable off`])];
  if (orders.length) return `I'd fight her with the guns first, sir, at a cable or less, with our broadside to her. When a good many of them are down we might board. (${orders.join("; or ")})`;
  return `I'd keep at her with the guns, sir, and nearer, if the master can do it. When a good many of them are down we might board. (keep her on our ${beam} beam, half a cable off)`;
}
/** What the first lieutenant says of the soldiers when he is asked (soldiers.ts). */
export function soldiersWords(world: World): string {
  const b = world.handToHand, me = ours(world), s = me.soldiers;
  if (!s) return "We've no soldiers aboard, sir.";
  const fit = fitSoldiers(me), down = s.killed + s.wounded, p = b && b.guns === undefined ? partyBy(b.fight, SOLDIERS) : undefined;
  if (fit < 1) return "There's none of them left on his feet, sir.";
  const over = p ? across(p) : 0, lost = down ? ` ${down > 2 ? cap(n(down)) : "One or two"} of them down.` : "";
  const where = p?.gone ? "are done, sir" : p?.crossing || over ? `are ${over ? `on her ${PLACE[p!.at.deck === "hers" ? p!.at.place : p!.crossing!.to.place]}` : "going over"}, sir, ${over ? n(over) : "none"} of them over there` : p ? `are ${p.at.place === "waist" ? "in our waist" : `on our ${PLACE[p.at.place]}`}, sir, ${n(p.men)} of them${p.lying ? ", lying down" : ", and firing"}`
    : s.going ? `are ${s.going.to === "below" ? "going below" : "coming up"}, sir, ${n(fit)} of them` : s.at === "below" ? `are below, sir, ${n(fit)} of them, where she can't count them` : s.at === "lying" ? `are lying down behind the hammocks, sir, ${n(fit)} of them, and in everybody's way` : `are at the rail, sir, ${n(fit)} of them`;
  return `The soldiers ${where}.${lost}${p && !over && !p.crossing && !p.gone ? " (soldiers over)" : ""}`;
}
/** The soldiers' dead and hurt, told by themselves: ours to a man, and hers by eye. Empty where there were none. */
function soldiersBill(world: World): string {
  const s = ours(world).soldiers, v = world.ships.find((x) => x.id === world.handToHand!.enemy), h = v?.soldiers, has = (k: number) => (k === 1 ? "is" : "are");
  const mine = !s ? "" : s.killed + s.wounded + s.taken === 0 ? ` Of the ${n(s.began)} soldiers not one is hurt.` : ` Of the ${n(s.began)} soldiers ${n(s.killed)} ${has(s.killed)} killed and ${n(s.wounded)} wounded${s.taken ? `, and ${n(s.taken)} ${has(s.taken)} left in her` : ""}.`;
  const down = h ? h.killed + h.wounded : 0;
  return `${mine}${h ? ` ${cap(byEye(down))} of the soldiers she carried ${down ? "are down" : "is hurt, that you can see"}.` : ""}`;
}
/** Told a second time he is short about it: the orders in it alone. */
const again = (advice: string) => `I'm of the same mind, sir. ${/\([^()]*\)$/.exec(advice)?.[0] ?? ""}`.trim();

/** The end of it, told. */
export function boardingReport(world: World): string[] {
  const b = world.handToHand!, c = wholeCost(world, b), how = b.ended!.how, me = ours(world).ship.name, her = world.ships.find((v) => v.id === b.enemy)!.ship.name, f = b.fight;
  const mins = Math.max(1, Math.round((b.ended!.t - (b.open?.from ?? b.told.began!)) / 60)), lisle = f.parties.find((p) => p.leader?.name === LEADS.first), down = b.told.lisle !== undefined || (lisle && !lisle.leader!.up);
  const since = b.open ? "In all" : "Since she was made fast";
  const bill = c.killed + c.wounded === 0 ? `${b.open ? "It has cost you nobody." : "It has cost you nobody since she was made fast."}` : `${since} it has cost you ${n(c.killed)} killed and ${n(c.wounded)} wounded${c.taken ? `, and ${n(c.taken)} left prisoners in her` : how === "parted" && hurtThere(b) ? `, and ${n(hurtThere(b))} of the wounded ${hurtThere(b) === 1 ? "is" : "are"} still in her` : ""}${down ? "; Mr Lisle is one of the wounded" : ""}.`;
  const troops = soldiersBill(world), seen = Math.round(c.hersDown / 5) * 5, below = b.guns !== undefined ? 0 : f.parties.reduce((k, p) => k + (p.side === "hers" && p.gone === "below" ? p.men : 0), 0);
  const hers = !seen ? `Of the ${her}'s ${n(f.decks.hers.company)} there is hardly a man hurt.` : `Of the ${her}'s ${n(f.decks.hers.company)} there are ${n(seen)} or so killed and hurt${below >= 5 ? `, and ${n(Math.round(below / 5) * 5)} or so gone below who would not come up again` : ""}.`;
  switch (how) {
    case "carried": return [`It has taken ${n(mins)} minutes. The ${her}'s people sit in rows along her waist with their hands on their heads, and her colours are over the arm of one of your topmen, who does not know whom to give them to.`, `${bill}${troops} ${hers}`];
    case "struck": return [`After ${n(mins)} minutes somebody aft in the ${her} holds up a hat on a boarding pike, and the noise stops, first there and then along the deck.`, `${bill}${troops} ${hers}`];
    case "lost": if (b.open && b.guns !== undefined) return [`There are not thirty men on their feet in the ${me}. Somebody has cut the ensign halyards, and nobody says who. The ${her} has backed her main topsail and is putting a boat down.`, `${bill}${troops} ${hers}`];
      return [`After ${n(mins)} minutes there are more Frenchmen than your own people on the ${me}'s deck. ${world.wounded ? "The first lieutenant comes down to the cockpit to tell you so, with his hat in his hand." : "The first lieutenant looks at you, and then at the halyards."}`, `${bill}${troops} ${hers}`];
    default: return [c.taken ? `The ${her} draws off under her topsails with the deck still full of smoke. For some time there is shouting, and then there is not.` : `The ${her} draws off under her topsails, with half her hammocks shot away and her ensign still up.`, `${bill}${troops} ${hers}`];
  }
}
