/**
 * The lessons (docs/design/learning-the-ropes.md): each a small piece of sea with one new thing to do in it, and a plain end. Any of them may be begun, left,
 * passed over or taken again, in any order. The words of the book follow docs/references/narrator-style-guide.md where they tell, and are a manual's where they
 * instruct: the landsman's word first, and the sea's beside it.
 */
import * as Maths from "../core/maths.ts";
import { courseName, norm180, norm360, POINT, toRad } from "../core/angles.ts";
import type { Pt } from "../core/relative.ts";
import { knots, toKnots } from "../core/units.ts";
import { aboutWords } from "../core/words.ts";
import { createObject } from "../objects/objects.ts";
import { underWay } from "../objects/motion.ts";
import { bears, setGunTarget, wantedOut } from "../orders/firing.ts";
import { stationOf } from "../orders/cabin.ts";
import { colours as shown, showColours } from "../orders/colours.ts";
import { gunsOf } from "../orders/guns.ts";
import { knownOf } from "../orders/known.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { canMakeOut } from "../orders/stages.ts";
import { addVessel, type Vessel, type World } from "../orders/world.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import type { GunSide } from "../ship/guns.ts";
import { LUGGER } from "../ship/classes/lugger.ts";
import { judgeSail } from "../orders/judgement.ts";
import { mayGrapple } from "../orders/grapnels.ts";
import { atQuarters, beatToQuarters, clearedForAction } from "../orders/quarters.ts";
import { perceive } from "../present/view.ts";
import { presetArea, setSailArea } from "../ship/ship.ts";
import { scheduleWindChange } from "../weather/wind.ts";
import { away, bearing, CABLE, far, goingAbout, helmOrder, hoveTo, inHand, making, mark, MILE, me, offBow, offWind, ordered, pointedAt, ranOn, sailWork, speedKn, spilled, tack, waitFor } from "./look.ts";
import { at, seaOf } from "./sea.ts";
import { lessonLevel } from "./names.ts";
import type { Eye, Lesson, Page } from "./types.ts";

export type { Lesson } from "./types.ts";

export { lessonLevel };

const UNDER_WAY: Page = {
  say: "She lies stopped. Have the master get her moving, or, as he would call it, under way.", line: "get her under way",
  more: "You say what you want done and not how. He knows which ropes: he will swing her head off the wind, and trim each sail in its turn.", topic: "con",
};

// ---- 1. A word to your officers ----

const TALK: Lesson = {
  id: "talk", title: "A word to your officers", about: "You write, they answer. Begin here.",
  opening: [
    "You have come on deck in HMS Pelican, a sloop of eighteen guns, with Plymouth ten miles behind her and a good northerly breeze going by. She lies stopped, and the master stands by the wheel with his hat pulled down, waiting to hear what you mean to do with her.",
    "Write to him in the line at the foot of the page, in plain English. Nothing happens while you think: her clock stands still until you give an order.",
  ],
  create: (seed) => seaOf({ seed, heading: 65, wind: 0, kn: 13, hove: true }),
  aims: [
    { id: "ask", words: "Ask an officer something", met: (e) => e.heard.some((h) => h.asked) },
    { id: "go", words: "Get her moving", met: (e) => speedKn(e.w) > 3.5 && !hoveTo(e.w) && !me(e.w).crew.underWay },
    { id: "answer", words: "Answer the master when he offers something", met: (e) => e.heard.some((h) => h.answered) },
  ],
  book: (e) => {
    if (!e.met.has("ask")) return {
      say: "You command by writing to your officers, as you would speak to them. They know their work, and will tell you what they would do if you ask it. Ask it now.", line: "what do I do now?",
      more: "You may ask anything that a captain might want to know: where is the wind? how fast are we going? what do you see? The master answers for the ship and her sails, and the first lieutenant for her people and her guns.", topic: "speech",
      officer: { who: "master", words: "She's lying to, sir, with the main topsail laid against the others to hold her. There's a good breeze going to waste. I'd get her under way." },
    };
    if (me(e.w).crew.underWay) return waitFor(e, "The hands are hauling the yards round, which takes them a minute or two.");
    if (hoveTo(e.w) || spilled(e.w) || speedKn(e.w) < 2) return { ...UNDER_WAY, officer: { who: "master", words: "I'd get her under way, sir." } };
    // He has asked twice, and the master is content (the captain has set her sail himself): something that no master would let pass.
    if (!e.met.has("answer") && e.heard.at(-1)?.asked && e.heard.filter((h) => h.asked).length > 1) return {
      say: "The master is content with her as she is. Order something foolish, then, and see what he says to it: send her straight into the wind.", line: "steer north",
      more: "An officer who is given an order that cannot be carried out says so, and says what he could do instead. He does not sulk about it.", topic: "officers",
    };
    if (!e.met.has("answer")) return {
      say: "She is moving, under a small part of her sail. The master has an opinion about that. Ask him again, and when he offers to do a thing, tell him yes or no.", line: "what do I do now?",
      more: "An officer who sees something wanting says so, and waits for your yes. If you say nothing he will leave it alone. It is your ship.", topic: "officers",
    };
    return waitFor(e, "The hands are aloft, setting the sail that he offered.");
  },
  rest: 5,
  ending: [
    "The topmen go up the shrouds at a run, and the master watches them with something near to approval. In a few minutes she will lean, and hurry.",
    "You can speak to your officers now, and they to you. When you are at a loss, in any part of this game, ask one of them what he would do.",
  ],
};

// ---- 2. A mile to the buoy ----

const BUOY: Lesson = {
  id: "buoy", seek: "buoy", title: "A mile to the buoy", about: "Send her to a thing you can see, and hurry the clock.",
  opening: [
    "The dockyard has laid a red buoy a mile to the southward, and would be obliged to any ship passing if she would look whether it has dragged in the gale. The Pelican is passing, or will be when you have told her to.",
  ],
  create: (seed) => seaOf({ seed, heading: 90, wind: 0, kn: 13, objects: [createObject("can", { id: "buoy", name: "the red buoy", ...at(150, 11), aliases: ["red can", "the can"] })] }),
  aims: [
    { id: "course", words: "Send her to the red buoy", met: (e) => making(e.w, "buoy") || pointedAt(e.w, mark(e.w, "buoy")) },
    { id: "clock", words: "Make the time go by", met: (e) => ordered(e) && ranOn(e) },
    { id: "there", words: "Bring her within two cables of it (a cable is two hundred yards)", met: (e) => away(e.w, mark(e.w, "buoy")) <= 2 * CABLE },
  ],
  book: (e) => {
    const buoy = mark(e.w, "buoy");
    if (making(e.w, "buoy") || pointedAt(e.w, buoy)) return waitFor(e, `The buoy is ${far(e.w, buoy)} off, and she is on her way to it. At the pace of a real watch that is ${away(e.w, buoy) > 6 * CABLE ? "ten minutes" : "some minutes"} of looking at the sea.${e.rate < 5 || e.paused ? " Make the clock run." : ""}`,
      "x20 is twenty seconds of hers to one of yours, x5 is gentler, and x1 is life. “next” runs on to the next thing that wants you. “pause” stops the clock while you think, and it stops of itself when an officer needs an answer.");
    const lost = ordered(e) && !inHand(e.w) && speedKn(e.w) > 2;
    return {
      ...(lost ? { amiss: "She is not standing for the buoy. Nothing is lost by it but time." } : {}),
      say: "The buoy is off to the right, where its name stands at the edge of the picture. You need not work out the course: tell the master where you want to be, and he will find the way.", line: "make for the red buoy", look: { id: "buoy", name: "the buoy" },
      more: "You may give a course for yourself as well: “steer south south east”, or “two points to starboard” (to the right). A point is an eighth of a right angle, and there are thirty-two of them round the compass.", topic: "steering",
      officer: { who: "master", words: "There's the dockyard's buoy to look at, sir. Say the word and I'll make for it." },
    };
  },
  ending: [
    "There it is, two cables off, red and streaming, bowing to each sea as it comes. The master has taken two bearings of it and compared them with his chart, and says that it is where it should be, which seems to disappoint him.",
    "You can send her to anything you see, and you need not wait for her.",
  ],
};

// ---- 3. More sail, and less ----

/** The hoy goes by at this (kn): good going, for her. */
const HOY_KN = 4.2;
const canvas = (e: Eye): number => setSailArea(me(e.w).ship, me(e.w).cls);
const windKn = (e: Eye): number => toKnots(e.w.wind.meanSpeed);
/** What the master would have on her in this wind, on this course. */
const fits = (e: Eye): string => {
  const v = me(e.w), rising = e.met.has("ahead") && windKn(e) < 26;
  // In good time: for the wind that is coming, and not the one that is here.
  return judgeSail(v.cls, { windKn: windKn(e) + (rising ? 5 : 0), twa: Math.abs(norm180(e.w.wind.meanDir - v.ship.heading)), closeHauledTwa: v.crew.weatherliness.closeHauledTwa }).preset;
};
const tooMuch = (e: Eye): boolean => canvas(e) > presetArea(me(e.w).cls, fits(e)) * 1.03;
const past = (e: Eye): boolean => { const hoy = mark(e.w, "hoy"); return Math.abs(offBow(e.w, hoy)) > 100 && away(e.w, hoy) > 1.2 * CABLE; };

const SAIL: Lesson = {
  id: "sail", title: "More sail, and less", about: "A race against a barge full of beer. Then it comes on to blow.",
  opening: [
    "A dockyard hoy is coming up on your right hand. She is a barge with a mast in her and forty butts of beer, and she is about to go by one of His Majesty's sloops, whose people have begun to line the rail and look at their captain.",
    "The Pelican has next to nothing set. The gale of the night has gone down, and nobody has given an order since.",
  ],
  create: (seed) => {
    const hoy = createObject("hoy", { id: "hoy", name: "the hoy", ...at(135, 1.2), heading: 90 });
    underWay(hoy, 90, knots(HOY_KN));
    return seaOf({ seed, heading: 90, wind: 0, kn: 11, preset: "close-reefed topsails", speedKn: 3.5, objects: [hoy] });
  },
  // Once she is ahead, it blows: a strong breeze within ten minutes.
  then: { ahead: (w) => scheduleWindChange(w.wind, { at: w.t + 30, over: 600, toSpeed: knots(26) }) },
  aims: [
    { id: "more", words: "Set more sail", met: (e) => canvas(e) > presetArea(me(e.w).cls, "close-reefed topsails") * 1.3 },
    { id: "ahead", words: "Leave the hoy astern", met: past },
    { id: "less", words: "It blows: get the sail off her that she cannot carry", met: (e) => e.met.has("ahead") && windKn(e) > 22 && !tooMuch(e) && !sailWork(e.w) },
  ],
  book: (e) => {
    const lost = perceive(e.w).damage.length > 0;
    if (hoveTo(e.w) || spilled(e.w)) return UNDER_WAY;
    if (e.met.has("ahead")) {
      const more = sailWork(e.w) && !!me(e.w).crew.sails.target && presetArea(me(e.w).cls, me(e.w).crew.sails.target!) > presetArea(me(e.w).cls, fits(e)) * 1.03;
      if (sailWork(e.w) && !more) return waitFor(e, "The hands are out on the yards, fisting the canvas in.");
      if (more || tooMuch(e)) return {
        ...(more ? { amiss: "You have told them to set more sail, and the wind is rising." } : lost ? { amiss: "She carried too much for the wind, and something has given way. The carpenter and the boatswain will see to it, in time." } : {}),
        say: "The wind is getting up, and a sail that drove her well an hour ago will break a mast now. Take some of it in before she does it for you.", line: `set ${fits(e)}`,
        more: "Sail comes off from the top: first the highest and lightest, then the big low ones, and last the topsails are made smaller, which is to reef them. The master will warn you when he fears for a mast. Believe him the first time.", topic: "sails",
        officer: { who: "master", words: `She has more on her than I like, sir, with the wind getting up. I'd have her under ${fits(e)}.` },
      };
      return waitFor(e, "It is coming on to blow. The slate at the top of the page has the wind's strength on it, and the dial by the compass its direction. Listen to the master as well.");
    }
    if (canvas(e) < presetArea(me(e.w).cls, "plain sail") * 0.95) {
      if (sailWork(e.w)) return waitFor(e, "The topmen are aloft, casting off the gaskets. It takes them some minutes, and you will feel her begin to go.");
      return {
        say: `${e.met.has("more") ? "She goes the better for it, and would carry more yet." : "She has three small sails set, in a breeze that would carry a dozen. Tell the master to make sail."} Plain sail is everything she has for an ordinary day.`, line: "set plain sail",
        more: "You need not know the sails by name. More sail, less sail, and faster will all be understood. The names, when you want them, go up each mast from the deck: the course, the topsail, the topgallant and the royal.", topic: "sails",
        officer: { who: "master", words: "She'd carry plain sail in this, sir, and be the better for it. I don't care to be passed by a beer barge." },
      };
    }
    const hoy = mark(e.w, "hoy");
    if (Math.abs(norm180(me(e.w).ship.heading - 90)) > 25 && !e.met.has("ahead")) return { amiss: "You have turned out of the hoy's road, and nobody can win a race like that.", say: "Come back to her course, which is east.", line: "steer east", topic: "steering" };
    return { ...waitFor(e, `The hoy is ${far(e.w, hoy)} off. You are the faster now. Let her find it out.`), look: { id: "hoy", name: "the hoy" } };
  },
  ending: [
    "The sail is in. She leans to the wind still, but no longer as if she had a mind to lie down in it, and the sea goes hissing past. Somewhere astern the hoy's master is reefing too, and thinking his own thoughts about the Navy.",
    "More sail is more speed, up to the day when it is no mast. The master will tell you which day it is.",
  ],
};

// ---- 4. Up the wind ----

/** The nearest she lies to the wind and what she makes good: off it this much (deg), a mark can be fetched on the other tack. */
const LAID = 76;
const UP: Lesson = {
  id: "tack", seek: "boat", title: "Up the wind", about: "The place no ship can point at, and the zigzag that gets you there.",
  opening: [
    "The mark boat has your letters. She lies most of a mile off, and the wind is blowing straight from her to you.",
    "No ship can sail into the wind: the sails would only shake. The Pelican can point some seventy degrees away from it, and no nearer. So she goes up it crabwise, first with the wind on one cheek and then on the other.",
  ],
  create: (seed) => seaOf({ seed, heading: 90, wind: 0, kn: 13, objects: [createObject("mark-boat", { id: "boat", name: "the mark boat", ...at(355, 7), heading: 0, aliases: ["boat"] })] }),
  aims: [
    { id: "close", words: "Bring her as near the wind as she will go", met: (e) => !hoveTo(e.w) && speedKn(e.w) > 2.5 && offWind(e.w, me(e.w).ship.heading) < 80 },
    { id: "about", words: "Turn her through the wind, and set off the other way", met: (e) => e.heard.some((h) => h.read && /\b(?:tack|about|make for|work up|beat|wear|head for|go to|steer)\b/i.test(h.line)) && !goingAbout(e.w) && tack(e.w) === "starboard" && speedKn(e.w) > 2.5 },
    { id: "there", words: "Come within two cables of the boat", met: (e) => away(e.w, mark(e.w, "boat")) <= 2 * CABLE },
  ],
  book: (e) => {
    const boat = mark(e.w, "boat"), b = offWind(e.w, bearing(e.w, boat)), side = tack(e.w), rel = ((bearing(e.w, boat) - e.w.wind.meanDir + 540) % 360) - 180;
    if (hoveTo(e.w) || spilled(e.w)) return UNDER_WAY;
    if (goingAbout(e.w)) return waitFor(e, "Her head is swinging through the wind. For a minute she has nothing to drive her but the way she had on, and the whole ship's company is hauling.");
    if (making(e.w, "boat")) return waitFor(e, `The master is taking her up to the boat, and will turn her when he must. The boat is ${far(e.w, boat)} off.`);
    const close = offWind(e.w, me(e.w).ship.heading) < 80, order = me(e.w).crew.helm.order, asks = order.kind === "wind" || (order.kind === "course" && offWind(e.w, order.heading) < 78);
    // On the tack that leads away from it, and far enough across to fetch it on the other.
    const fetches = (side === "larboard" ? -rel : rel) >= LAID;
    if (e.met.has("about")) return {
      say: "You have seen how it is done. The master can do the rest of it, as many turns as it needs: give him the boat's name.", line: "make for the mark boat",
      more: "Each turn costs her a little ground and most of her speed. A captain with room takes a few long boards, and not many short ones.", topic: "tacking",
    };
    if (!close && !asks) return {
      say: "Lay her as near the wind as she will sail. Sailors call it full and by: the sails full, and she by the wind.", line: "full and by",
      more: "The dial at the foot of the page has the wind's arrow on it, and a dark wedge where she cannot go. Keep her head on the edge of the wedge.", topic: "steering",
      officer: { who: "master", words: "The boat's dead to windward, sir. We'll have to beat up to her. I'd have her full and by." },
    };
    if (!close) return waitFor(e, "She is coming up toward the wind.");
    if (fetches) return {
      say: "The boat is square off her side now, or a little behind it. If you turn her through the wind here, she will point up to the boat on the other side. That is to tack.", line: "tack",
      more: "She must be going well before she tries it, or she will stop half way with her head to the wind, which is called being in irons. The other way round is to wear: she turns her back to the wind, which never fails, and loses ground.", topic: "tacking",
      officer: { who: "master", words: "She'll fetch the boat on the other tack, sir. I'd put her about." },
    };
    return waitFor(e, `She is as near the wind as she will go, and every length she sails takes her across it as well as up. Let her run until the boat is square on her ${side === "larboard" ? "left hand" : "right hand"}, or a little behind it. Then turn her.`,
      `The boat bears ${Math.round(Math.abs(rel))} degrees from the wind. When it is ${LAID} or so she can be reached on the other tack.`);
  },
  ending: [
    "The mark boat's skiff pulls across with a boy in her bows holding a canvas bag above his head, and there are your letters, hardly wet.",
    "Anywhere up the wind is reached like that. And there lies the whole of the matter in a fight: a ship to windward of another may come down when she likes, and the other must zigzag up to her, two or three miles for every one, and be shot at all the way.",
  ],
};

// ---- 5. Stop her there ----

const STOP: Lesson = {
  id: "stop", seek: "boat", title: "Stop her there", about: "She has no brake. This is what she has.",
  opening: [
    "The mark boat has a man in her who fell off the hoy last night, and would be glad to be rid of him. She lies the better part of a mile ahead. You are to stop by her for as long as it takes to hand a wet man up the side.",
    "A ship has no brake and no reverse. She is stopped by laying one of her sails against the others, so that they push against each other and she lies between them, going nowhere: that is to heave to. Try it here first, where there is nothing to hit.",
  ],
  create: (seed) => seaOf({ seed, heading: 90, wind: 0, kn: 12, objects: [createObject("mark-boat", { id: "boat", name: "the mark boat", ...at(96, 9), heading: 0, aliases: ["boat"] })] }),
  aims: [
    { id: "stop", words: "Stop her, anywhere", met: (e) => ordered(e) && (hoveTo(e.w) || spilled(e.w)) && Math.abs(speedKn(e.w)) < 1.3 },
    { id: "go", words: "Get her going again", met: (e) => e.met.has("stop") && !hoveTo(e.w) && speedKn(e.w) > 2.5 },
    { id: "there", words: "Stop her within two cables of the mark boat", met: (e) => e.met.has("go") && away(e.w, mark(e.w, "boat")) <= 2 * CABLE && Math.abs(speedKn(e.w)) < 1.3 && (hoveTo(e.w) || spilled(e.w)) },
  ],
  book: (e) => {
    const boat = mark(e.w, "boat"), near = away(e.w, boat) <= 2 * CABLE, stopped = hoveTo(e.w) || spilled(e.w);
    if (!e.met.has("stop")) {
      if (stopped) return waitFor(e, "The main topsail is going back against the mast, and she is losing her way.");
      return {
        say: "Heave her to.", line: "heave to",
        more: "“Stop the ship” will be understood as well. It takes her a minute or two and some two hundred yards, and more if she was going fast. She will drift a little all the while, for the wind is still blowing on her.", topic: "helm",
        officer: { who: "master", words: "I'd heave her to, sir: the main topsail aback, and she'll lie quiet." },
      };
    }
    if (!e.met.has("go")) return me(e.w).crew.underWay ? waitFor(e, "The yards are coming round.") : making(e.w, "boat") ? waitFor(e, "She is gathering way again.") : { ...UNDER_WAY, say: "Good. She will lie like that all day. Now get her going again.", officer: { who: "master", words: "Shall we fill and stand on, sir? I'd get her under way." } };
    if (near && stopped) return waitFor(e, "She is losing the last of her way.");
    if (making(e.w, "boat") && !stopped) return waitFor(e, `The master is taking her to a place a little up the wind of the boat, and will heave her to there. The boat is ${far(e.w, boat)} off.`);
    const lost = stopped && !near && e.heard.some((h) => /\b(?:heave to|stop|bring to)\b/i.test(h.line) && h.t > 0) && away(e.w, boat) < 6 * CABLE;
    return {
      ...(lost ? { amiss: `She has stopped ${far(e.w, boat)} from the boat. ${Math.abs(offBow(e.w, boat)) > 90 ? "It was given a little late." : "It was given a little early."}` } : {}),
      say: "Now stop her beside the boat. The master will judge the distance for you, if you tell him where.", line: "bring to by the mark boat",
      more: "To do it by your own eye, make for the boat, and give the order to heave to when she is about a cable and a half ahead (three hundred yards). Everything after that is waiting to see whether you were right.", topic: "helm",
      officer: { who: "master", words: "Shall I bring her to by the mark boat, sir? Say the word." },
    };
  },
  answer: (q) => (q.kind === "could-carry-more" ? { line: "no", say: "He would like to carry more sail. You are about to stop her, and will only have to take it in again. Tell him no." } : undefined),
  ending: [
    "The boat pulls under the lee, and a man comes up the side in a blanket, smelling of beer, and says that he will never drink again. The boatswain leads him forward to be written down in the books as a volunteer.",
    "Stopped, she can send a boat away, take one in, wait for somebody, or fight her guns from a steady deck.",
  ],
};

// ---- 6. A place with nothing at it ----

/** The place: so many metres south of the mark boat, a mile. */
const PLACE_OFF = MILE, NEAR_PLACE = 2 * CABLE;
const placeOf = (e: Eye): { x: number; y: number } => { const b = mark(e.w, "boat"); return { x: b.x, y: b.y - PLACE_OFF }; };
const apart = (a: { x: number; y: number }, b: { x: number; y: number }): number => Maths.hypot(a.x - b.x, a.y - b.y);
const waymarks = (e: Eye) => e.w.waypoints ?? [];
/** The waypoint that will serve, if he has marked one. */
const right = (e: Eye) => waymarks(e).find((p) => apart(p, placeOf(e)) <= NEAR_PLACE);
const below = (e: Eye): boolean => stationOf(e.w).at === "below" && !stationOf(e.w).moving;
const called = (name: string): string => (name.length === 1 ? `waypoint ${name}` : name);

/** He has it off the chart: a line ruled from the ship to the place, or the master asked. Come there without it, he is not to be kept back for it. */
const ruledTo = (e: Eye): boolean => {
  const p = right(e);
  if (!p) return false;
  return e.ruled.some((l) => apart(l.b, p) <= NEAR_PLACE && apart(l.a, me(e.w).ship) <= 4 * CABLE) || apart(me(e.w).ship, placeOf(e)) <= NEAR_PLACE
    || e.heard.some((h) => h.asked && /\b(?:how (?:far|long|soon)|when|which way|where|course|bearing|distance)\b/i.test(h.line) && !/mark boat/i.test(h.line));
};

const CHART: Lesson = {
  id: "chart", seek: "boat", title: "A place with nothing at it", about: "Where the sea looks the same all round, there is the chart.",
  opening: [
    "The boatswain has a new black buoy lashed on deck, and it is in everybody's way. The dockyard wants it laid one mile due south of the mark boat, over a rock that nobody has hit yet.",
    "One mile south of the mark boat there is nothing whatever to see. You cannot tell the master to make for that. You can put a pencil mark on the chart, and tell him to make for the mark.",
  ],
  create: (seed) => seaOf({ seed, heading: 90, wind: 0, kn: 13, preset: "plain sail", speedKn: 6, objects: [createObject("mark-boat", { id: "boat", name: "the mark boat", ...at(80, 7), heading: 0, aliases: ["boat"] })] }),
  then: { there: (w) => { const v = me(w), b = mark(w, "boat"); w.objects.push(createObject("can", { id: "black", name: "the black buoy", x: b.x, y: Math.min(b.y - PLACE_OFF, v.ship.y - 40), heading: 0 })); } },
  aims: [
    { id: "below", words: "Go below to the chart", met: below },
    { id: "mark", words: "Mark the place: a mile south of the mark boat", met: (e) => !!right(e) },
    { id: "rule", words: "Find the course to it, and how long it will take", met: ruledTo },
    { id: "there", words: "Take her there", met: (e) => apart(me(e.w).ship, placeOf(e)) <= NEAR_PLACE },
  ],
  book: (e) => {
    const p = right(e), wrong = !p && waymarks(e).length ? waymarks(e).at(-1)! : null, at = stationOf(e.w);
    if (hoveTo(e.w) || spilled(e.w)) return UNDER_WAY;
    if (!e.met.has("below")) {
      if (at.moving) return waitFor(e, "You are on the ladder.");
      if (e.paused) return { say: "The chart is on the table in your cabin, under your feet. It takes you a few seconds of the ship's time to go down to it, and her clock is stopped. Let it run.", line: "resume", topic: "time" };
      return {
        say: "The chart is on the table in your cabin, under your feet. Go down to it. The officer of the watch will look after the ship.", line: "go below",
        more: "F6 takes you down, and up again. You see nothing of the sea from there, but they will shout down if they want you. You may give your orders from below as well: they carry through the skylight.", topic: "chart",
        officer: { who: "master", words: "The chart's below, sir, on your table. (go below)" },
      };
    }
    if (!p) return {
      ...(wrong ? { amiss: `The mark that you have made is ${apart(wrong, placeOf(e)) > 0.75 * MILE ? "a long way" : "some hundreds of yards"} from the place. South is toward the foot of the sheet.` } : {}),
      say: "Put a mark in the sea, one mile south of the mark boat.", line: "mark a waypoint a mile south of the mark boat",
      more: "Or do it by hand, on the chart. The Rule measures: press on the mark boat, pull straight down the sheet, and it tells you the bearing and the miles as you go. Then take Waypoint and click at the end of your line. A mark that you do not want goes under the eraser.", topic: "waypoints",
      officer: { who: "master", words: "A mile due south of the boat, sir. Shall we have a pencil mark there? (mark a waypoint a mile south of the mark boat)" },
    };
    const course = courseName(Math.round(bearing(e.w, p) / POINT) * POINT), minutes = aboutWords(away(e.w, p) / Math.max(me(e.w).ship.u, 0.5)), going = making(e.w, p.id) || pointedAt(e.w, p);
    if (!e.met.has("rule") && !going) {
      // A line laid off to somewhere that is not the place.
      const amiss = e.ruled.length ? { amiss: "The line that you have ruled goes somewhere else. Begin it at the ship, and end it on your mark." } : {};
      if (at.at !== "below") return { say: "Before she goes: which way is it, and how long will it take? The chart has that, and so has the master, who has been looking at it.", line: `how long to ${called(p.name)}?`, more: "The chart is below, on your table (go below, or F6). The rule is there, and does the same for any place on the sheet.", topic: "chart" };
      return {
        ...amiss, say: "Before she goes: which way is it, and how long will it take? Take up the rule, and lay the pointer on your mark. The course, the distance and the time stand beside it. Click there, and the line is pencilled.",
        key: { words: "Take up “Rule from the ship”", key: "rule-ship", line: `how long to ${called(p.name)}?` },
        more: "One end of that rule is held to the ship, at the place where the master reckons her to be. The time is the distance at the speed that she has now, so it is wrong as soon as she goes faster or slower. The other tools can wait until you want them. Rest the pointer on one and it says what it does.", topic: "chart",
        officer: { who: "master", words: `I can tell you how far it is, sir, and how long. (how long to ${called(p.name)}?)` },
      };
    }
    if (going) return waitFor(e, `She is on her way to ${called(p.name)}, ${far(e.w, p)} off.${at.at === "below" ? " Go on deck, if you like, and look at the sea where there is nothing. (F6)" : ""}`);
    return {
      say: `It lies ${course} of her, ${minutes} off as she goes now. Send her to it by its name. Or give the course that you have found: “steer ${course}”.`, line: `make for ${called(p.name)}`,
      more: "By its name, the master minds the wind and the drift for you, and says when she is there. By the course, that is your business. A captain who knows how long a thing will take knows whether there is time for it, and that is most of what the chart is for.", topic: "waypoints",
      officer: { who: "master", words: `I have your mark, sir. Shall we make for it? (make for ${called(p.name)})` },
    };
  },
  ending: [
    "Over it goes, with its sinker after it and a splash that wets the boatswain. It bobs up a few yards off and leans in the stream, where there was only water, and the master goes below to ink it in.",
    "What you mark on the chart is yours to use in any order. A captain who is chased by night, near rocks, does most of his work down there with a pencil.",
  ],
};

// ---- 7. A strange sail ----

const HER = "stranger";
const her = (e: Eye) => e.w.ships.find((v) => v.id === HER)!;
const known = (e: Eye) => { const k = knownOf(me(e.w), HER); return k && k.lostAt === undefined ? k : null; };
const herOff = (e: Eye): number => away(e.w, her(e).ship);
/** What they call her, as they know her. */
const byName = (e: Eye): string => (known(e)?.made?.rig === undefined ? "the strange sail" : "the lugger");
const HAIL = 4 * CABLE;
/**
 * Hers are up and he can see them: read by the watch, or plain to the eye. Once her name has been read on her stern the watch looks no longer for what she is,
 * and says nothing of her flag, though it flies before them all (a stranger waited three quarters of an hour for it, docs/review/lessons-stranger.md).
 */
const hersSeen = (e: Eye): boolean => { const k = known(e); return !!k && (k.made?.colours?.nation === "british" || (k.named && shown(her(e)) === "british" && canMakeOut(e.w, me(e.w), "deck", her(e), "colours"))); };

const goingBy = (v: Vessel, w: World): Pt => { const g = groundVelocity(v.ship, w.current); return { x: g.east, y: g.north }; };
/** Whether the man at the masthead will see her within the half hour: she going on as she is, and we on the course that the helmsman has been given. */
function willRaise(e: Eye): boolean {
  const o = me(e.w).crew.helm.order, a = me(e.w).ship, b = her(e).ship, vb = goingBy(her(e), e.w), kn = knots(Math.max(speedKn(e.w), 6));
  const va = o.kind === "course" ? { x: Maths.sin(toRad(o.heading)) * kn, y: Maths.cos(toRad(o.heading)) * kn } : goingBy(me(e.w), e.w);
  for (let t = 0; t <= 1800; t += 60) if (Maths.hypot(b.x - a.x + (vb.x - va.x) * t, b.y - a.y + (vb.y - va.y) * t) < 5 * MILE) return true;
  return false;
}
/** The course to meet her at seven knots, on a point of the compass, and never nearer the wind than the ship will lie. */
function courseToMeet(e: Eye): number {
  const a = me(e.w).ship, b = her(e).ship, vb = goingBy(her(e), e.w), kn = knots(7);
  let t = 0;
  for (let i = 0; i < 20; i++) t = Maths.hypot(b.x + vb.x * t - a.x, b.y + vb.y * t - a.y) / kn;
  const to = bearing(e.w, { x: b.x + vb.x * t, y: b.y + vb.y * t }), off = norm180(to - e.w.wind.meanDir);
  return norm360(Math.round((Math.abs(off) < 7 * POINT ? e.w.wind.meanDir + (off < 0 ? -7 : 7) * POINT : to) / POINT) * POINT);
}

const STRANGE: Lesson = {
  id: "strange", title: "What ship is that?", about: "A sail, and nobody knows whose.",
  opening: [
    "There is a haze this morning, and in it, says the pilot boat, there is a lugger with a great many men on her deck, coming down from the north-east. Luggers with a great many men on their decks come out of Saint-Malo and take merchantmen. They also come out of Guernsey, and do the same to the French.",
    "Look for her, go up to her, and find out which she is. She will be asking herself the same about you.",
  ],
  create: (seed) => {
    const w = seaOf({ seed, heading: 90, wind: 0, kn: 13, preset: "plain sail", speedKn: 6 });
    w.visibility = { clear: 7 * MILE };
    const v = addVessel(w, { id: HER, cls: LUGGER, name: "Hirondelle", preset: "double-reefed lugs", heading: 200, speedKn: 4, ...at(70, 76), weatherliness: estimateWeatherliness(LUGGER, "double-reefed lugs", 13) });
    v.nation = "british";
    issueOrder(w, { kind: "steer", heading: 200 }, v);
    return w;
  },
  // She answers his with hers, in no hurry.
  then: { ours: (w) => { showColours(w.ships.find((v) => v.id === HER)!, "british"); } },
  aims: [
    { id: "ask", words: "When she is seen, ask what they make of her", met: (e) => !!known(e) && e.heard.some((h) => h.read && h.t >= known(e)!.first.t && /\b(?:make of|make (?:her|out)|what|who|where|which|how|is she|friend|study|sight|identify)\b/i.test(h.line)) },
    { id: "ours", words: "Come within half a mile of her, and show her your colours", met: (e) => !!known(e) && herOff(e) <= 5 * CABLE && shown(me(e.w)) === "british" && e.heard.some((h) => h.read && /\b(?:colours?|colors?|flag|ensign|jack)\b/i.test(h.line)) },
    { id: "hers", words: "See what she shows you", met: hersSeen },
  ],
  book: (e) => {
    const k = known(e), chasing = making(e.w, HER) || (inHand(e.w) && helmOrder(e.w)?.kind === "chase");
    if (hoveTo(e.w) || spilled(e.w)) return UNDER_WAY;
    if (!k && !chasing && !willRaise(e)) return {
      say: `${knownOf(me(e.w), HER) ? "The haze has her again, and" : "She is out there in the haze, and"} you are not going the way to see her. She was seen in the north-east, going south-west. This is the course to fall in with her.`, line: `steer ${courseName(courseToMeet(e))}`,
      more: "A ship that you cannot see is found by asking where she must have got to by now. The pilot boat's news is not an hour old.", topic: "orders",
    };
    if (!k) return waitFor(e, knownOf(me(e.w), HER) ? "She is lost in the haze. The master will keep on for where she was." : "There is nothing to see yet. A man sits at the top of the mainmast for this, and he will sing out. Hold on as you are.", "On a clear day a ship is seen from the deck some ten miles off, and from the masthead at nearly twice that. In haze neither sees far.");
    if (!e.met.has("ask")) return {
      say: "There she is, or something is. Ask what they make of her, and ask again as she comes nearer: they will know more each time.", line: `what do you make of ${byName(e)}?`, look: { id: HER, name: "her" },
      more: "First she is a sail and nothing else. Then her masts can be counted, and that says what kind of vessel she is. Her colours come next, and her guns last. Hold down Tab for the glass, and you may study her yourself.", topic: "sight",
      officer: { who: "master", words: "A sail, sir, and that's all I can swear to yet. Ask me again when she's nearer." },
    };
    if (e.met.has("ours") && !chasing && herOff(e) > HAIL) return {
      say: `Yours are up, but she is ${far(e.w, her(e).ship)} off, and a flag is a small thing at that distance. Go up to her.`, line: `make for ${byName(e)}`, look: { id: HER, name: "her" },
      more: "An ensign is read with a glass at half a mile or so, and only when it blows out where you can see the flat of it. From dead astern it is a line.", topic: "colours",
    };
    if (e.met.has("ours")) return { ...waitFor(e, "Yours are up, and she has seen them. Watch for hers.", "Colours may be false. It was thought fair to come up to an enemy under his own flag, and shameful to fire a gun before you had put up the right one."), look: { id: HER, name: "her" } };
    if (herOff(e) <= HAIL || (herOff(e) <= 5 * CABLE && !chasing)) return {
      say: `She is ${far(e.w, her(e).ship)} off, and shows no colours. Show her yours. A ship that has seen a man-of-war's colours, and puts up none of her own, has as good as answered.`, line: "hoist our colours", look: { id: HER, name: "her" },
      more: "Your colours are the ensign, at the stern. An honest vessel answers it with her own. You may show false ones too, in this game as in life, until the moment you fire.", topic: "colours",
      officer: { who: "first-lieutenant", words: "Shall we show her our colours, sir? (hoist our colours)" },
    };
    if (chasing) return { ...waitFor(e, `You are going to her, and she is ${far(e.w, her(e).ship)} off.`, "To make for her is to point at her, and to go on pointing as she moves. To intercept her is to steer for the place where she will be, which is quicker if she holds her course."), look: { id: HER, name: "her" } };
    return {
      say: "Now go and see. The master will steer for where she is going to be, and not for where she is.", line: `intercept ${byName(e)}`, look: { id: HER, name: "her" },
      more: "“Make for her” will do as well: he points the ship at her, and follows as she moves. It takes longer.", topic: "orders",
      officer: { who: "master", words: `I'd steer to meet her, sir, and not follow her about. (intercept ${byName(e)})` },
    };
  },
  rest: 6,
  ending: [
    "A bundle runs up to her peak and breaks out red, with the Union in the corner. She is out of Guernsey, and there are sixty men along her rail, every one of whom has now put down whatever he was holding. Her captain takes his hat off. He had thought you were French.",
    "That was a friend. In the Channel, in 1796, you will not always be able to say so.",
  ],
};

// ---- 9. The guns ----

/** Near enough to turn her and fire (m); and further than this the gun captains would hold their fire. */
const TURN_AT = 3 * CABLE, CARRY = 4 * CABLE;
/** One long gun tried from far off is not it. */
const shot = (e: Eye): boolean => Object.values(gunsOf(me(e.w)).state).filter((g) => g.fired).length >= 3;
/** The side whose guns bear on the cask, of those run out (or, with `any`, of either). */
const bearSide = (e: Eye, any = false): GunSide | null => {
  const v = me(e.w), cask = mark(e.w, "cask"), st = gunsOf(v).state;
  return (v.cls.armament ?? []).find((g) => (any || st[g.id]?.want === "run-out") && bears(v, g, cask))?.side ?? null;
};
const HAND: Readonly<Record<GunSide, string>> = { starboard: "right", larboard: "left" };
/** Whether she will lie the course that puts the cask square off that side. */
const canTurnTo = (e: Eye, side: GunSide): boolean => offWind(e.w, squareTo(e, side)) > 70;
const squareTo = (e: Eye, side: GunSide): number => norm360(bearing(e.w, mark(e.w, "cask")) + (side === "starboard" ? -90 : 90));
/** Wait, where the lesson keeps the clock slow for him to see it (`slow`): x20 would be undone as soon as he had said it. */
const watch = (e: Eye, say: string): Page => (e.paused ? { say, line: "resume" } : { say });
const GUNS: Lesson = {
  id: "guns", seek: "cask", title: "The great guns", about: "Nine of them on a side, and a cask to fire at.",
  opening: [
    "There is a beef cask moored ahead of you with a flag on it. The first lieutenant has asked, twice and politely, whether the people might fire at something, and there are few things in the world less likely to fire back.",
    "The guns point out of her sides and hardly turn at all. It is the ship that is aimed. Go down to the cask, turn her side to it, and let them fire.",
  ],
  create: (seed) => {
    const w = seaOf({ seed, heading: 180, wind: 0, kn: 10, objects: [createObject("cask", { id: "cask", name: "the cask", ...at(183, 11), heading: 0, aliases: ["the mark", "target", "the target"] })] });
    w.practice = "cask";
    setGunTarget(w, "cask");
    return w;
  },
  aims: [
    { id: "quarters", words: "Send the people to their guns", met: (e) => atQuarters(e.w) },
    { id: "out", words: "Run the guns out on one side, and give them leave to fire", met: (e) => wantedOut(me(e.w)) > 0 && clearedForAction(e.w) && !!gunsOf(me(e.w)).fire },
    { id: "bear", words: "Turn her until they point at the cask", met: (e) => clearedForAction(e.w) && !!bearSide(e) && away(e.w, mark(e.w, "cask")) <= CARRY },
    { id: "fire", words: "Fire at it", met: shot },
  ],
  book: (e) => {
    const cask = mark(e.w, "cask"), off = offBow(e.w, cask), d = away(e.w, cask), v = me(e.w), look = { id: "cask", name: "the cask" };
    const out = wantedOut(v) > 0, side: GunSide = out ? (wantedOut(v, "starboard") ? "starboard" : "larboard") : canTurnTo(e, "starboard") ? "starboard" : "larboard", other: GunSide = side === "starboard" ? "larboard" : "starboard", on = bearSide(e);
    if (shot(e)) return waitFor(e, "There.");
    if ((hoveTo(e.w) || spilled(e.w)) && !(on && d <= CARRY)) return UNDER_WAY;
    if (!atQuarters(e.w)) return {
      say: "Every man has a place in a fight, and a drum sends him to it. It takes them six minutes to clear the ship and man the guns, so it is done in good time.", line: "beat to quarters",
      more: "Clearing for action is taking down the cabins, wetting the decks, putting out the fires and opening the magazine. Do it before you are sure that you need it. Nobody was ever dismissed the service for beating to quarters too early.", topic: "quarters",
      officer: { who: "first-lieutenant", words: "The people should be at quarters for this, sir." },
    };
    if (!clearedForAction(e.w)) return waitFor(e, Math.abs(off) < 90 ? "They are clearing for action. The cask is on her road, and will be there when they are ready." : "They are clearing for action. The cask will wait for them.");
    if (!out) return {
      say: `Run out the guns on one side. Take the ${HAND[side]} side, which sailors call ${side}.`, line: `run out the ${side} guns`,
      more: `Larboard is the left side as you look forward, and starboard the right. A gun run out is loaded, with its muzzle out of the port. It can fire then as soon as it points at something.${canTurnTo(e, other) ? "" : ` Not the ${other} side here: to turn that side to the cask she would have to lie nearer the wind than she can.`}`, topic: "gunnery",
      officer: { who: "first-lieutenant", words: `Shall I run them out, sir? (run out the ${side} guns)` },
    };
    if (!gunsOf(v).fire) return {
      say: on && d <= CARRY ? `They bear: the cask is out over the guns on her ${HAND[on]} side. Now tell the first lieutenant that they may fire.` : "Tell the first lieutenant to fire as they bear. Each gun will go off when it comes to point at the cask, and not before.", line: "fire as they bear",
      more: "You may keep them for one great broadside instead: “fire by broadsides”. It is slower, and very much louder.", topic: "gunnery",
      officer: { who: "first-lieutenant", words: "Loaded and run out, sir. May we fire as they bear?" },
    };
    if (on && d <= CARRY) return { ...watch(e, `They bear: the cask is out over the guns on her ${HAND[on]} side, and the gun captains are looking along them.`), look };
    if (d > TURN_AT) {
      if (making(e.w, "cask") || pointedAt(e.w, cask)) return { ...waitFor(e, `The cask is ${far(e.w, cask)} off, and ahead, where no gun points. Let her run down to it first. At three cables you can turn her.`), look };
      return {
        ...(on ? { amiss: `The guns point at it, but it is ${far(e.w, cask)} off, and most of them will not carry so far.` } : Math.abs(off) > 90 ? { amiss: "You are leaving the cask behind. It will wait." } : {}),
        say: "Go down to the cask. Three cables off is near enough.", line: "make for the cask", look, topic: "steering",
      };
    }
    if (v.yaw) return { ...watch(e, "She is turning. Watch the cask go round to her side."), look };
    // He turned her, and the cask is over guns that are not run out.
    const wrong = bearSide(e, true);
    if (!canTurnTo(e, side) && canTurnTo(e, other)) return { say: `With the wind where it is she cannot turn her ${HAND[side]} side to the cask. Run out the guns on the other.`, line: `run out the ${other} guns`, topic: "gunnery" };
    return {
      ...(wrong && wrong !== side ? { amiss: `You have the cask on her ${HAND[wrong]} hand, and the guns that are out are on the other side of her.` } : {}),
      say: `The guns have leave to fire, and say nothing, because not one of them points at the cask. They point square out of her ${HAND[side]} side, and can be swung no more than two points (a quarter of the way) towards her head or her stern. So turn the ship: the cask must lie square off that side, or near it.`,
      line: "bring the guns to bear on the cask", look,
      more: `The master turns her, and brings her back to her course when the guns have fired. That is to yaw. To do it with your own hands, give a course that puts the cask square off her side: here it is “steer ${courseName(Math.round(squareTo(e, side) / POINT) * POINT)}”. You see that they bear when you look out over that side and the cask is there. Or ask the first lieutenant: “do the guns bear?”`, topic: "gunnery",
      officer: { who: "first-lieutenant", words: `They've leave to fire, sir, and nothing to fire at: she must be turned till they bear. (bring the guns to bear on the cask)` },
    };
  },
  // She turns in less than a minute, and the guns go as the cask comes to them: at twenty times he would see none of it.
  slow: (e) => (clearedForAction(e.w) && away(e.w, mark(e.w, "cask")) <= CARRY && (me(e.w).yaw || bearSide(e)) ? 2 : undefined),
  rest: 12,
  ending: [
    "The guns go with a noise that is felt more than heard, and the smoke rolls away to leeward with the cask somewhere behind it, or part of a cask. A dog is barking below. The gun crews are already swabbing out, and every man of them is grinning.",
    "When your guns are silent in a fight, this is most often why: they have nothing in front of them. Say “bring the guns to bear on her”, and he will turn her.",
  ],
};

// ---- 10. Alongside ----

/** Up with her: near enough for the master to begin on the close work (m); and further than this he is still a long way behind. */
const UP_WITH = 2 * CABLE;
/** She lies alongside, near enough and still enough for a line to be thrown; with the master at it, when he says so, and not as she comes in and out of reach. */
const beside = (e: Eye): boolean => {
  const task = me(e.w).crew.task;
  return !!e.w.grapple || (mayGrapple(e.w).ok && (task?.kind !== "alongside" || task.reported));
};
const caught = (e: Eye, ...phases: string[]): boolean => !!e.w.grapple && phases.includes(e.w.grapple.phase);
const ALONGSIDE: Lesson = {
  id: "alongside", seek: "hoy", title: "Alongside", about: "To catch a vessel that will not stop, and go aboard her.",
  opening: [
    "A dockyard hoy left the Sound this morning with the Pelican's cheese in her, and the Pelican has got the hoy's whitewash, which the cook found out only when he had opened it. She is half a mile ahead. She has been hailed, but her master is deaf, and has gone on with his breakfast.",
    "So she must be caught, and held, and somebody must go across and speak to him. An enemy is taken in the same way, with more noise. Your people are at their quarters already, and very much amused.",
  ],
  create: (seed) => {
    const hoy = createObject("hoy", { id: "hoy", name: "the hoy", ...at(100, 5), heading: 100 });
    underWay(hoy, 100, knots(4));
    const w = seaOf({ seed, heading: 90, wind: 0, kn: 12, preset: "topsails", speedKn: 5, objects: [hoy] });
    beatToQuarters(w);
    // Cleared before he came on deck.
    const q = me(w).quarters!;
    q.since -= q.readyAt - w.t; q.readyAt = w.t; q.reported = true;
    w.toBoard = "hoy";
    return w;
  },
  aims: [
    { id: "up", words: "Come up with the hoy", met: (e) => away(e.w, mark(e.w, "hoy")) <= UP_WITH || beside(e) },
    { id: "beside", words: "Lie alongside her, at her own speed", met: beside },
    { id: "fast", words: "Grapple her, and have her held", met: (e) => caught(e, "fast", "boarding", "taken") },
    { id: "board", words: "Send your people across", met: (e) => caught(e, "taken") },
  ],
  book: (e) => {
    const hoy = mark(e.w, "hoy"), v = me(e.w), look = { id: "hoy", name: "the hoy" }, task = v.crew.task?.kind === "alongside" ? v.crew.task : null, going = making(e.w, "hoy") || !!task;
    if (caught(e, "boarding")) return { ...waitFor(e, "They are going over the rail, and one of them has a cheese knife."), look };
    if (!atQuarters(e.w)) return { amiss: "You have sent the people away from their quarters, and the boarders with them.", say: "Have them back. It is the armed men who go across.", line: "beat to quarters", topic: "quarters" };
    if (caught(e, "fast") && !clearedForAction(e.w)) return { ...waitFor(e, "She is fast to you, and will keep. The people are clearing for action, and the boarders are being given their cutlasses."), look };
    if (caught(e, "fast")) return {
      say: "She is fast to you, fore and aft, and goes where you go. Now somebody may cross.", line: "boarders away", look,
      more: "Fast means tied, and nothing to do with speed. Boarders go only when both ends of her are held, for a vessel held by one end swings away, with your people in her or between.", topic: "boarding",
      officer: { who: "first-lieutenant", words: "Fast fore and aft, sir. Shall they board? (boarders away)" },
    };
    if (caught(e, "throwing", "hauling")) return { ...waitFor(e, "The grapnels are flying: iron hooks, each with a line to it. Some of them miss, and are thrown again. One must hold at each end of her."), look };
    // Let go after she was held: her sails are down, and she drifts, which is no chase.
    if (!e.w.grapple && hoy.motion?.state !== "under way") return { amiss: "You have let her go before anybody had crossed. She has stopped, and her master, who has seen the hooks, has come on deck to look for you.", say: "You could go after her, but there is nothing to be learned from catching a thing that is not moving. Take it again from the beginning.", line: "begin again", topic: "lessons" };
    if (!task && (hoveTo(e.w) || spilled(e.w))) return UNDER_WAY;
    if (beside(e)) return {
      say: "She lies alongside, a few yards off, and the two of you go along like a pair in harness. That lasts as long as nobody does anything sudden. Throw the grapnels.", line: "grapple", look,
      more: "The grapnels are thrown by hand, so they reach some eight yards, and a line parts if the two ships are going at different speeds. If the men cannot reach her they say why, and you try again.", topic: "boarding",
      officer: { who: "first-lieutenant", words: "We could throw a line to her now, sir. (grapple)" },
    };
    if (away(e.w, hoy) > UP_WITH) {
      if (going) return { ...waitFor(e, `You are gaining on her, and she is ${far(e.w, hoy)} ahead.`, "A chase is won by the faster ship, and lost by the captain who points at the place where the other vessel was. The master points at her, and follows as she moves."), look };
      return {
        ...(Math.abs(offBow(e.w, hoy)) > 90 ? { amiss: "You are leaving her behind, and the cheese with her." } : {}),
        say: `She is ${far(e.w, hoy)} off, and makes four knots. You can do better than that. Go after her.`, line: "chase the hoy", look,
        more: "Come up from behind. It is the slow way, and the only one that leaves the two of you going in the same direction when you meet.", topic: "station",
        officer: { who: "master", words: "I can have her in ten minutes, sir. (chase the hoy)" },
      };
    }
    if (task?.reported) return { ...waitFor(e, "You lie beside her, but the two ships draw ahead and drop back by turns. The master is nursing you level with her. The grapnels go when she is square abreast, and within a few yards."), look };
    if (task) return { ...waitFor(e, "The master ranges up beside her, and spills the wind from his sails a little before he is there, so that you come to her side at her speed and not at your own. Listen to him: he says how far off she is, and how much too fast you are going."), look };
    return {
      say: "You are up with her. To go on as you are would be to hit her. The master must run up beside her and take the way off at the right moment, till the two ships go at one speed. Tell him which side: lee is the side away from the wind, and windward the side it comes from.",
      line: "lay the hoy aboard on her lee side", look,
      more: "On her lee side, she takes your wind a little, and you can sheer off at any time. On her windward side (“lay the hoy aboard to windward”) you take hers, and drift down on her whether you like it or not. To lay a ship aboard is to put yours against her side. You may also do it all yourself: “match speed with the hoy”, and small changes of course.", topic: "boarding",
      officer: { who: "master", words: "Which side of her, sir? (lay the hoy aboard on her lee side)" },
    };
  },
  rest: 6,
  ending: [
    "The boatswain's party goes over the rail with cutlasses and a barrow. The hoy's master looks up from his egg at eleven armed men, and asks them to speak louder. In a quarter of an hour the cheese is across, and so is a note to the dockyard, which the first lieutenant has been wanting to write for some years.",
    "To chase, to come up from behind, to take the way off, to hold her, and only then to board: it is the same with an enemy, who will be firing at you.",
    "You have the whole of it now: where she is to go, how fast, and what she does when she is there. What remains is that other people have captains too.",
  ],
};

/** In the order in which each thing is wanted. */
export const LESSONS: readonly Lesson[] = [TALK, BUOY, SAIL, UP, STOP, CHART, STRANGE, GUNS, ALONGSIDE];
export const lessonOf = (level: string | null): Lesson | null => LESSONS.find((l) => lessonLevel(l.id) === level) ?? null;
export type { Eye };
