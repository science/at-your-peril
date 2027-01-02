/**
 * The tenth lesson (docs/design/learning-the-ropes.md, "The tenth lesson: boarding"): a ship that still fights, laid aboard and taken by the mechanics of every open
 * fight (docs/design/boarding-while-fighting.md), and nothing in it bent. Only its opening is kind: a privateer of the class of level 3's corvette, half beaten already.
 */
import { Rng } from "../core/rng.ts";
import { crewCompany } from "../crew/enemy-company.ts";
import { bandState, counsel, overThere, type HandToHand } from "../orders/boarding.ts";
import { putOut } from "../orders/boarding-guns.ts";
import { createCaptain } from "../orders/captain.ts";
import { showColours } from "../orders/colours.ts";
import { runOutAndFire, wantedOut } from "../orders/firing.ts";
import { gunsOf } from "../orders/guns.ts";
import { beginOpen, chance, RIPE, worsted } from "../orders/laying-on.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { beatToQuarters } from "../orders/quarters.ts";
import { rulingsOf } from "../orders/rulings.ts";
import { gapBetween } from "../orders/solids.ts";
import { addVessel, seedFor, stepWorld, type Vessel, type World } from "../orders/world.ts";
import { boardingAdvice, boardingReport } from "../present/boarding-words.ts";
import { BRIG_CORVETTE } from "../ship/classes/brig-corvette.ts";
import { drawFrenchCrew } from "../ship/crews.ts";
import type { GunSide } from "../ship/guns.ts";
import { carryAway } from "../ship/ship.ts";
import { CABLE, me, offBow, waitFor } from "./look.ts";
import { at, seaOf } from "./sea.ts";
import type { Eye, Lesson, Page } from "./types.ts";

export const BRIG = "fauvette";
/** Half an hour of it before he came on deck: the men down in each, and how many of them killed; the guns off their carriages on the sides that face each other. */
const BEFORE = { ours: { down: 6, killed: 2, guns: 7 }, hers: { down: 27, killed: 9, guns: 4 } } as const;
/** All the sail that is left to her: both topmasts are gone, and her courses. */
const RAGS: ReadonlySet<string> = new Set(["fore-topmast-staysail", "main-staysail"]);
/** Her wheel and her tiller are shot away: so long till she is steered by tackles, and till it is made good (s). */
const TACKLES = 1500, MENDED = 3300;
/** Where she lies from us, and how she heads: on our starboard beam and a little to leeward, half a cable off, so that we are on her weather quarter. */
const LIES = { bearing: 135, cables: 0.5, heading: 110 } as const;

/** So many of the guns of a side thrown off their carriages, the midships ones first. */
function dismount(v: Vessel, side: GunSide, n: number): void {
  const guns = (v.cls.armament ?? []).filter((g) => g.side === side);
  for (const i of [1, 3, 5, 7, 2, 6, 4, 0, 8].slice(0, n)) if (guns[i]) rulingsOf(v).dismounted.push(guns[i]!.id);
}
function hurt(v: Vessel, h: { down: number; killed: number }): void {
  const r = rulingsOf(v);
  putOut(v, h.down); r.killed = h.killed; r.wounded = h.down - h.killed;
}

export function boardingSea(seed: number): World {
  const kn = 10, w = seaOf({ seed, heading: 90, wind: 0, kn, speedKn: 2 }), us = me(w);
  const her = addVessel(w, { id: BRIG, cls: BRIG_CORVETTE, name: "Fauvette", preset: "topsails", heading: LIES.heading, speedKn: 0.5, ...at(LIES.bearing, 20), weatherliness: estimateWeatherliness(BRIG_CORVETTE, "topsails", kn) });
  her.nation = "french";
  showColours(her, "own"); showColours(us, "own");
  her.ship.crew = { ...her.ship.crew, ...drawFrenchCrew(new Rng(seedFor(w.rng, `${BRIG}:crew`))) };
  her.company = crewCompany(her.cls, her.ship.crew);
  // Privateersmen, who chose their captain and share what he takes: they stand by him longer than most.
  for (const g of Object.values(her.company.groups)) { g.confidence = 3; g.belief = 3; }
  w.damage = "real";
  for (const spar of ["fore-top", "main-top"]) carryAway(her.ship, her.cls, spar);
  for (const [id, sail] of Object.entries(her.ship.sails)) if (!RAGS.has(id) && !sail.lost) her.ship.sails[id] = { stage: "furled", reef: 0, lost: true, split: false };
  for (const v of [us, her]) beatToQuarters(w, v);
  issueOrder(w, { kind: "steer", heading: LIES.heading }, her);
  issueOrder(w, { kind: "heave-to" });
  // Till each lies as she would; and then she is put where he finds her.
  w.sailedOnly = true;
  for (let i = 0; i < 480; i++) stepWorld(w);
  delete w.sailedOnly;
  w.t = 0;
  const p = at(LIES.bearing, LIES.cables);
  her.ship.x = us.ship.x + p.x; her.ship.y = us.ship.y + p.y;
  for (const v of [us, her]) { Object.assign(v.quarters!, { since: -600, readyAt: 0, reported: true, sailAsked: true }); rulingsOf(v).real = true; }
  w.boarding = w.nerve = true;
  hurt(us, BEFORE.ours); hurt(her, BEFORE.hers);
  rulingsOf(her).told = [{ t: 0, items: [{ what: "men", by: "first-lieutenant", after: 0, men: BEFORE.hers.down }] }];
  rulingsOf(her).wheel = { tackles: TACKLES, repaired: MENDED };
  dismount(us, "starboard", BEFORE.ours.guns); dismount(her, "larboard", BEFORE.hers.guns);
  her.officer = createCaptain(us.id, { temperament: "eager" });
  beginOpen(w, her.id, { careful: false });
  // Mr Ashby and her captain have had half an hour to count heads, and each has it about right; and he has tried twice to board, and will not again.
  const open = w.handToHand!.open!; open.judge = open.eye = 1;
  Object.assign(her.officer.mind!, { eye: 1, tries: 2 });
  runOutAndFire(w, "starboard", "as-they-bear", us);
  w.officers = createOfficers(w);
  return w;
}

const fight = (w: World): HandToHand => w.handToHand!;
/** The ships are fast, and it is fought on deck. */
const fast = (w: World): boolean => fight(w).guns === undefined;
const taken = (w: World): boolean => ["carried", "struck"].includes(fight(w).ended?.how ?? "");
const ready = (w: World): boolean => !!fight(w).open!.said?.ripe || chance(w);
/** Her people were not yet beaten down when he first had her fast, or last. */
const tooSoon = (w: World): boolean => { const d = fight(w).fight.decks.hers; return fight(w).open!.times > 0 && d.before < RIPE * d.company; };
/** She struck before anybody had laid a hand on her. */
const atTheGuns = (w: World): boolean => taken(w) && !fast(w) && !fight(w).open!.times;

/** She struck, and nobody of ours had been in her. */
const nobodyWent = (w: World): boolean => taken(w) && !fight(w).open!.went;

/** Wait, where the lesson keeps the clock slow: x20 would be undone as soon as he had said it. */
const watch = (e: Eye, say: string, more?: string): Page => (!most(e) ? { ...waitFor(e, say, more), look: HER } : { ...(e.rate < 2 || e.paused ? { ...waitFor(e, say, more), say, line: e.paused && e.rate >= 2 ? "resume" : "x5" } : { say, ...(more ? { more } : {}) }), look: HER });
/** The most the clock may run at: slow enough for him to see it while they are near each other. */
const most = (e: Eye): number | undefined => (fight(e.w).ended ? undefined : fast(e.w) ? 2 : gapBetween(me(e.w), her(e.w)) > FAR_OFF ? undefined : 5);
/** Broken away from him, with a quarter of an hour's work before the master has her alongside again (m). */
const FAR_OFF = 1.5 * CABLE;
const her = (w: World): Vessel => w.ships.find((x) => x.id === BRIG)!;
const HER = { id: BRIG, name: "the Fauvette" };

/** At the guns still. */
function firing(e: Eye): Page {
  const w = e.w, v = me(w), b = fight(w), gap = gapBetween(v, her(w)), off = offBow(w, her(w).ship), side: GunSide = off > 0 ? "starboard" : "larboard";
  // Round her, and on the side where nothing is run out.
  if (!wantedOut(v, side) && Math.abs(off) > 50 && Math.abs(off) < 130 && gap > 40) return {
    say: `She lies on your ${side === "starboard" ? "right" : "left"} hand now, which sailors call ${side}, and the guns on that side are not run out.`, line: `run out the ${side} guns`, look: HER,
    ...(side === "larboard" ? { more: "Nobody has fired them this morning, and their bolts are still in the ship." } : {}), topic: "gunnery",
  };
  if (v.crew.task?.kind === "alongside") {
    if (!Object.values(gunsOf(v).state).some((g) => g.shot === "grape")) return {
      say: "The master has the ship, and means to put her against the enemy's side. Have the guns loaded for what comes next. Grape is a bag of small shot, and fired across ten yards it will clear a deck.", line: "load with grape", look: HER,
      more: "Round shot goes through a ship, and grape through the people in her. At a distance it scatters and does little, so it is kept for the moment when the sides touch.", topic: "taking-her",
    };
    if (!b.band.first) return {
      say: "Say who is to go. Two men from each gun and the topmen are boarders, and will run for their cutlasses as soon as the ships touch.", line: "stand by to board", look: HER,
      more: "They leave their guns to do it, and your fire will be the slower for it. Mr Lisle, the second lieutenant, leads them.", topic: "taking-her",
    };
    if (b.open!.times && gap > 40) return watch(e, "She has broken away from you, and the master is going back for her. It may take him some time to come round.");
    return watch(e, `The master is taking you in to her${gap > 40 ? "" : ", and is nearly there"}. The boatswain's men stand by with grapnels, which are iron hooks on a line, and will throw them without being told.`, "He goes for her quarter, the after part of her side, where few of her guns can reach you. If he misses her he comes round and tries again. The grapnels hold her for a minute or two; then lashings are passed from ship to ship, which are heavier, and hold longer.");
  }
  if (ready(w)) return {
    say: "She is ready. Her fire has slackened, and men are leaving the guns. Go now, before they have got their breath.", line: "board her on the quarter", look: HER,
    more: "To board her, the master lays your ship against her side: he chooses how he comes at her. On the quarter, near her stern, few of her guns bear on you. You may also say “board her”, and leave the place to him.", topic: "taking-her",
  };
  if (worsted(w)) return { amiss: "You have lost a great many more than she has.", say: "Your people are too few to board her now, and she will not wait while you find others. Begin it again.", line: "begin again", look: HER, topic: "lessons" };
  if (!e.met.has("ask")) return {
    say: "You may take her by boarding: put your ship against her side, have the two made fast together, and send your men across with cutlasses. Too soon, and her whole crew is there to meet them. Mr Ashby, the first lieutenant, has been counting heads. Ask him.", line: "can we board her now?", look: HER,
    more: "You may ask it as often as you like. He goes by how many of her people he can still see, and how many you have to send.", topic: "taking-her",
  };
  if (!gunsOf(v).fire) return { say: "Your guns are silent. Each man that they put out of the fight now is one fewer to meet you at her rail.", line: "fire as they bear", look: HER, topic: "gunnery" };
  if (gap > 0.7 * CABLE && !v.crew.station) return {
    say: "She is drifting out of good reach. Have the master keep you near her, with your guns towards her.", line: "keep her on our starboard beam, a cable off", look: HER,
    more: "A cable is two hundred yards. The starboard beam is square off the right side, where the guns that are run out can reach her.", topic: "station",
  };
  return watch(e, "Not yet. Let the guns go on with it. Mr Ashby is watching for three things: fewer of her guns firing, men leaving them to go below, and gaps along her rail. When he has seen enough he will say so.", "You could go without waiting, and you might take her. More of your people would be killed in doing it, for the men that the guns have not put down are the men who will be standing there.");
}

/** What a boarding page is for, by what Mr Ashby would have done: his own line is the order to give (present/boarding-words.ts). */
const WHY: Partial<Record<ReturnType<typeof counsel>, string>> = {
  lash: "Your people are across, and nothing but two hooks holds the ships together. If she breaks away now they are left in her. Have her tied again.",
  "back-up": "They have a footing on her deck, and are outnumbered on it. Send the second party after them while they hold it.",
  second: "Mr Lisle has too few to go alone. Have the boatswain's people up as well.",
  help: "Her people have come over to you. Send yours to where they are.",
  "follow-up": "They came across to you and have been thrown back, and are out of breath. Go after them.",
  hopeless: "You have hardly anybody left on your own deck, and they can see it from hers. Cut the ships apart, while there are hands to do it.",
  "no-more": "There are more of them than you could send. Leave it to the guns.",
};
/** With her fast alongside. */
function aboard(e: Eye): Page {
  const b = fight(e.w), c = counsel(b), first = bandState(b, "first"), told = boardingAdvice(e.w) ?? "", his = /\(([^()]+)\)$/.exec(told)?.[1]?.split(/; or /)[0]?.trim();
  const page = (say: string, line: string | undefined, more?: string): Page => ({ say, ...(line ? { line } : {}), look: HER, ...(more ? { more } : {}), topic: "taking-her" });
  // He has been struck down, and is below: the first lieutenant fights her, and does what he would have advised.
  if (e.w.wounded) return watch(e, "You are hurt, and have been carried down to the surgeon. Mr Ashby has the ship, and goes on with it as he would have advised you.");
  if (overThere(b.fight)) {
    const atTheLines = e.w.holds?.work.some((x) => x.by === me(e.w).id && x.what !== "cut");
    if (c === "lash" && atTheLines) return watch(e, "Your people are across. The boatswain's mates have lines over to her again and are making them fast, for if the ships part now your people are left in her.");
    if (c === "lash" || (c === "back-up" && bandState(b, "second") !== "coming")) return page(WHY[c]!, his, "To call them off instead, say “recall the boarders”: they come back with their hurt if they are not hard pressed. “How does Mr Lisle do?” will tell you how it goes over there.");
    return watch(e, "Your people are on her deck, and you can do nothing for them but see that the ships stay fast. Ask “how does Mr Lisle do?” if you want news of them. They will have her, or come back.", "If they are driven back, give her more grape and send them again. “Recall the boarders” brings them away in order.");
  }
  if (c === "apart") return watch(e, "The lines have gone, and there is water between you. The master will see what he can do.");
  const goes = b.fight.parties.find((p) => p.side === "ours" && p.crossing && !p.gone);
  if (goes) return watch(e, `They are going over her rail${goes.leader?.up ? `, ${goes.leader.name} first` : ""}.`);
  if (first === "over") return watch(e, "They have gone up to her rail with their cutlasses, and will be over it as soon as there is somewhere to cross.");
  if (c === "go" && first !== "stations" && first !== "coming") return page("She is held, and her rail is thin. Send them over.", "boarders away", "The hooks and the lashings will not last for ever in this swell, and she gets no weaker while you wait.");
  if (first === "stations") return page("She is fast: the two ships are hooked together, and go where the wind takes the pair of them. Neither of you can leave until somebody cuts the lines. Have the boarders up from the guns.", "stand by to board");
  if (first === "coming") return watch(e, "She is fast: the two ships are hooked together, and neither can leave until somebody cuts the lines. The boarders are coming up from the guns.");
  if (c === "soon") {
    const laid = b.fight.aim.ours?.grape;
    if (!laid) return page("Her people have left their guns to meet yours at the rail, and stand thick there. Let the guns have them first.", his?.startsWith("boarders") ? /clear her [\w ]+ with grape/.exec(told)?.[0] ?? his : his, "Your own men are between decks and the hammock nettings, and are safe enough for the moment if they keep down: “boarders lie down”.");
    return watch(e, "The guns are firing grape into her at ten yards. Let them go on till Mr Ashby says that her rail is thin enough.", "You may send them at any time, with “boarders away”. He will tell you if he thinks it too soon.");
  }
  if (first === "gone" && c === "fight-on") return watch(e, "They are still at it.");
  return WHY[c] && his ? page(WHY[c]!, his) : watch(e, "Nothing will be gained by hurrying them. Wait, and listen for Mr Ashby.");
}

export const BOARDING: Lesson = {
  id: "boarding", seek: BRIG, title: "Boarding her", about: "An enemy beaten half down, and how to take the rest of her.",
  opening: [
    "The Fauvette, a privateer brig of Saint-Malo, took two colliers off the Start on Tuesday. You came upon her at daybreak, and have been half an hour at it since, a hundred yards apart. Both her topmasts are over the side, and a shot has carried away her wheel, and the man who was at it.",
    "You have two killed and four hurt. The dockyard fitted your carronades in February and was paid for it, and seven of the nine guns on this side have torn their bolts out of the ship with their own firing and are lying about the deck. Two guns will be all day in beating her. You have a hundred and ten men, though, and a boatswain who knows how to throw a grapnel.",
  ],
  create: boardingSea,
  aims: [
    { id: "ask", words: "Find out whether she can be boarded yet", met: (e) => e.heard.some((h) => h.asked && /\b(?:board|boarded|advise|ready|do now|do next|think)\b/i.test(h.line)) || ready(e.w) || fast(e.w) || taken(e.w) },
    { id: "fast", words: "When she is ready, lay her aboard", met: (e) => fast(e.w) || taken(e.w) },
    { id: "over", words: "Clear her rail, and send your people across", met: (e) => overThere(fight(e.w).fight) > 0 || taken(e.w) },
    { id: "taken", words: "See it out until she is taken", met: (e) => taken(e.w) },
  ],
  then: { over: (w) => { if (overThere(fight(w).fight)) fight(w).open!.went = true; } },
  book: (e) => {
    const how = fight(e.w).ended?.how;
    if (how === "lost") return { amiss: "The ship is lost.", say: "It happens, and here it costs nothing. Begin it again, and wait for Mr Ashby's word before you go near her.", line: "begin again", topic: "lessons" };
    if (how) return { amiss: "She has got away from you.", say: "You will not come up with her now. Begin it again.", line: "begin again", topic: "lessons" };
    return fast(e.w) ? aboard(e) : firing(e);
  },
  answer: (q) => q.kind === "draw-shot" ? { line: "no", say: "To draw the shot out again would take longer than you have. Say no: what is in the guns is fired, and grape goes in after it." }
    : q.kind === "rake-coming" ? { line: "hold on", say: "She will fire along the whole length of you as you come in. It will be bad, and it will be short. If you turn away now you will have it all to do again." } : undefined,
  slow: most,
  rest: 4,
  ending: [
    "You can take a ship in this way: beat her with the guns, wait until Mr Ashby says that she is ready, have her held, give her grape, and go.",
    "You have the whole of it now: where she is to go, how fast, what she does when she is there, and what is to be done about other people, who have captains too.",
  ],
  closing: (w) => {
    const [how, bill] = boardingReport(w), early = tooSoon(w);
    return [
      atTheGuns(w) ? "Somebody in the Fauvette hauls down her colours before you have touched her. Your two guns had done more than they looked to have done." : how!, bill!,
      atTheGuns(w) ? "So you have had no need to board her, and a captain who is spared it does not complain. If you would like to have done it once before you have to, begin again: she will not strike so soon every time."
        : nobodyWent(w) ? "You had her held, and she struck before anybody had gone across. If you would like to have sent them once before you have to, begin again: she will not strike so soon every time."
        : `${early ? "You went in before she was ready, and you have her all the same." : "You waited until she was ready."} A captain who does not wait, and who sends his people over before the grape has gone home, loses three or four times as many, and one time in four he loses the ship.`,
      ...BOARDING.ending,
    ];
  },
  again: nobodyWent,
};
