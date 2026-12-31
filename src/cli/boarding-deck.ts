/** The orders of a captain with an enemy fast alongside, carried out and answered (docs/design/boarding-while-fighting.md, B1; orders/boarding.ts). */
import type { DeckFightIntent, DeckIntent } from "../orders/directive.ts";
import { bandState, bestGrape, callBand, cutClear, grapeAt, holdOn, hurtThere, keepFast, leadOf, LEADS, lieDown, marinesAloft, musketsAt, post, pressedAt, rally, recallAll, sendBand, sendMarines, strikeToHer, toSend, type Band } from "../orders/boarding.ts";
import { tellOffToRepel } from "../orders/laying-on.ts";
import type { World } from "../orders/world.ts";
import { grapeWords, howWords, sendWords } from "../present/boarding-words.ts";
import { countWords } from "../core/words.ts";
import { spoken, type Speaker } from "../present/speaker.ts";

const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;
const say = (words: string, who: Speaker = "first-lieutenant") => [spoken(who, words)];

/** What an order that has its own meaning elsewhere is, with a ship fast alongside: "fire" is the grape, "boarders away" is this. Null for those it leaves alone. */
function meantHere(o: DeckIntent): DeckFightIntent | null {
  switch (o.kind) {
    case "deck-fight": return o;
    case "boarders": return { kind: "deck-fight", what: o.what === "away" ? "away" : "stand-by" };
    case "fire": case "aim": return { kind: "deck-fight", what: "grape" };
    case "cease-fire": return { kind: "deck-fight", what: "cease" };
    case "cast-off": return { kind: "deck-fight", what: "cut-clear" };
    case "grapple": return { kind: "deck-fight", what: "keep-fast" };
    default: return null;
  }
}

const LEAD = "Mr Lisle has the boarders, sir, and he'd take it hard. And somebody must be on this deck to say when they're to come back. (boarders away)";
/** In an open-sea fight, with the ships at their guns: who is to board, or to repel boarders, is told off beforehand, and stays at the guns till she touches. */
function beforeSheIsFast(world: World, o: DeckIntent): string[] | null {
  const band: Band = o.kind === "deck-fight" && o.who === "second" ? "second" : "first", b = world.handToHand!, who = cap(leadOf(b, band));
  const repels = o.kind === "repel-boarders" || (o.kind === "deck-fight" && o.what === "post");
  if (o.kind === "deck-fight" && o.what === "lead") return say(LEAD.replace(" (boarders away)", ""));
  if (!repels && o.kind !== "boarders" && !(o.kind === "deck-fight" && (o.what === "stand-by" || o.what === "away"))) return null;
  const away = (o.kind === "boarders" && o.what === "away") || (o.kind === "deck-fight" && o.what === "away"), more = away ? " But we're not alongside her, sir. (lay her aboard)" : "";
  switch (repels ? tellOffToRepel(world) : callBand(world, band)) {
    case "called": return say(repels ? `Pikes and cutlasses to the guns, there! ${who}'s people are told off for it, sir, two men from every gun and some of the topmen. They'll go wherever she touches us.` : `${band === "first" ? "Boarders! Two men from every gun, and the topmen," : "The boatswain's people"} are told off for it, sir. They'll stay at their stations till we touch her.${more}`);
    case "coming": case "ready": return say(`${who}'s people are told off already, sir${repels ? ", and will go wherever she touches us" : ""}.${more}`);
    case "none": return say("There are no more hands to call, sir.");
  }
}

/** Null when it is not an order of this kind, or there is no ship alongside. */
export function deckFightAnswer(world: World, order: DeckIntent): string[] | null {
  const b = world.handToHand;
  if (b?.open && b.guns !== undefined && !b.ended) { const x = beforeSheIsFast(world, order); if (x) return x; }
  if (b?.guns !== undefined && !b.ended) return order.kind === "deck-fight" ? say("She's clear of us, sir. It's the guns now.") : null;
  if (!b) return order.kind === "deck-fight" ? say("There's no enemy fast alongside, sir.") : null;
  if (order.kind === "repel-boarders") order = { kind: "deck-fight", what: "post" };
  if (order.kind === "load" || order.kind === "guns") return say("They're loaded with grape, sir, and they'll load with nothing else while she lies there.");
  if (order.kind === "quarters") return say("We're at quarters, sir.");
  const o = meantHere(order);
  if (!o) return null;
  if (b.ended) return say("It's over, sir.");
  const band: Band = o.who === "second" ? "second" : "first";
  if (b.closes && (o.what === "keep-fast" || o.what === "cut-clear" || o.what === "how" || o.what === "recall" || o.what === "hold")) return say(o.what === "how" ? howWords(world) : "She's not touched us yet, sir.");
  switch (o.what) {
    case "post": return posted(world, o);
    case "strike": return say(strikeToHer(world) === "asks" ? "Strike to her, sir? They've not got her yet. (strike; or hold what you have)" : "Haul down the colours there. Aye, sir.");
    case "stand-by": if (b.repels && bandState(b, band) === "stations") return posted(world, { ...o, what: "post", who: band });
      switch (callBand(world, band)) {
      case "called": return say(band === "first" ? "Boarders! Two men from every gun, and the topmen told off for it. Mr Lisle will have them in the waist in a minute, sir." : "The boatswain is calling them down from the braces, sir. A minute.");
      case "coming": return say(`${LEADS[band]} is getting them together now, sir.`);
      case "ready": return say(bandState(b, band) === "over" ? "They're over there now, sir." : "They're in the waist and waiting for the word, sir.");
      case "none": return say("There's nobody left to call, sir.");
    }
    // falls through never: every answer above returns
    case "lie-down": { const n = lieDown(world, true); return say(n ? "Boarders, lie down! Get your heads down behind the hammocks!" : "They'll lie down as they come up, sir."); }
    case "stand-up": lieDown(world, false); return say("On your feet, boarders!");
    case "away": {
      if (o.who === "marines") return say(sendWords(world.handToHand!, sendMarines(world, o.at), "marines"));
      // "Take her forecastle", nobody named: those who are waiting for an order, else those who are over there and may go on.
      const free = (x: Band) => ["ready", "back"].includes(bandState(b, x)), who: Band = o.who ?? (free("first") ? "first" : free("second") && bandState(b, "first") !== "stations" ? "second" : "first");
      return say(sendWords(world.handToHand!, sendBand(world, who, o.at), who));
    }
    case "rally": {
      const r = rally(world);
      switch (r.how) {
        case "rallies": return say(`Boarders, to me! ${r.leader === "a master's mate" ? "One of the master's mates" : r.leader} will take them, sir. I'll make them up from the braces and the guns, and he'll have ${countWords(r.men)} or so in a minute.`);
        case "calls": return say("They've not been called yet, sir. Mr Lisle will have them in the waist in a minute.");
        case "coming": return say("They're getting together now, sir.");
        case "whole": return say("They're as many as they were, sir, and only want the word. (boarders away)");
        case "over": return say("They're over there now, sir. (recall the boarders)");
        case "broken": return say("They're in a crowd, sir. They must get their breath.");
        case "nobody": return say("There's nobody left to make them up from, sir.");
      }
    }
    // falls through never
    case "hold": return say(holdOn(world) ? "Hold what you have! They've heard that, sir." : "There's nobody over there to hold anything, sir.");
    case "recall": {
      const r = recallAll(world);
      if (!r.over && !r.stayed && hurtThere(b)) return say(b.fight.apart ? "They're beyond our reach, sir." : `There's nobody over there but the hurt, sir, ${countWords(hurtThere(b))} or so. We'll not get to them without we take that deck. (rally the boarders)`);
      if (!r.over) return say(r.stayed ? "They'll stay where they are, sir." : "There's nobody over there to call back, sir.");
      return say(b.fight.apart ? "They can hear us, sir, but there's no way back for them." : `Boarders, come back! Come back aboard! There's ${countWords(r.over)} of them to get over the rail, sir, and they'll have to fight their way to it.`);
    }
    case "grape": { const at = o.at ?? bestGrape(b); return say(grapeWords(b, grapeAt(world, at), at)); }
    case "cease": grapeAt(world, null); return say(grapeWords(b, "aye", null));
    case "muskets": { const at = o.at ?? bestGrape(b); musketsAt(world, at, o.officers); return say(o.officers ? "Marines, look for her officers! Wait till you're sure of your man. They'll hit fewer, sir, but it'll be the ones that matter." : `Marines, at her ${at}! Pick your men!${at === "quarterdeck" ? " They'll keep them off the lashing, too, sir." : ""}`); }
    case "tops": {
      const r = marinesAloft(world, o.down);
      switch (r.how) {
        case "going": return say(`Marines! ${countWords(r.men).replace(/^./, (c) => c.toUpperCase())} of you into the tops with your muskets! They'll be a minute getting there, sir, and that leaves ${countWords(r.left)} on deck.`);
        case "coming-down": return say("Marines, down from the tops! They'll be a minute, sir.");
        case "there": return say("They're up there, sir, or on their way. (marines down from the tops)");
        case "none-up": return say("There's nobody in the tops to call down, sir.");
        case "nobody": return say("There's no marines to send up, sir, not as they are.");
        case "apart": return say("She's going off from us, sir. They'd do no good up there now.");
      }
    }
    // falls through never
    case "how": return say(howWords(world));
    // The captain leads nobody over yet: the plan's question 1 is the user's.
    case "lead": return say(LEAD);
    case "keep-fast": switch (keepFast(world)) {
      case "passing": return say("Mr Coombe's mates are passing another lashing, sir. It'll take them a minute or more.");
      case "already": return say("They're passing one now, sir.");
      case "no-hands": return say("There's nobody left on deck to pass it, sir.");
      case "enough": return say("She's held by all we can put on her, sir.");
      case "apart": return say("She's out of our reach, sir.");
      case "grapnels": return say("Grapnels, there! Haul her in, if they'll bite. She's not two boat's lengths off, sir.");
    }
    // falls through never
    case "cut-clear": {
      const r = cutClear(world);
      return say(r.how === "apart" ? "She's clear of us already, sir." : r.how === "asks" && r.hurt && !r.over ? `There's ${r.hurt === 1 ? "one" : `${countWords(r.hurt)} or so`} of ours lying hurt in her, sir. If I cut now, she'll take them with her. (cut her clear; or rally the boarders)` : r.how === "asks" ? `${r.over ? `There's ${countWords(r.over)} of our people in her, sir.` : "Our people are going over this minute, sir."} If I cut now they stay there. (recall the boarders; or cut her clear)` : `Axes there! Cut her clear!${r.over ? "" : " She'll be off us in a minute, sir."}`);
    }
  }
}

/** "Repel boarders", "marines to the waist": a party sent to stand somewhere on our own deck. Nobody named, it is whoever is to be had. */
function posted(world: World, o: DeckFightIntent): string[] {
  const b = world.handToHand!, at = o.at ?? pressedAt(b) ?? (b.repels ? "quarterdeck" : "waist"), who = o.who ?? toSend(b, at)[0] ?? "first";
  const name = who === "marines" || who === "soldiers" ? `The ${who}` : `${LEADS[who]}'s people`, where = `${at === "forecastle" ? "on" : at === "waist" ? "in" : "on"} the ${at}`;
  switch (post(world, who, at)) {
    case "calls": return say(`Pikes and cutlasses! ${LEADS[who as Band]} is calling ${who === "first" ? "two men from every gun, sir," : "them down from the braces, sir,"} and will have them ${where} in a minute.`);
    case "going": return say(`${name} to the ${at}, aye aye, sir.`);
    case "there": return say(`${name} are ${where}, sir, and will stay there.`);
    case "over": return say(`${name} are over there, sir. (recall the boarders)`);
    case "broken": return say(`${name} are in a crowd, sir. They must get their breath.`);
    case "gone": return say(`There's nobody left of ${who === "marines" || who === "soldiers" ? `the ${who}` : `${LEADS[who]}'s party`} to send, sir.`);
  }
}
