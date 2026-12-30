/**
 * What is said of the things a captain waits for (orders/waits.ts): that it has come, when it is looked for, or that it is not to be had, each by the officer
 * whose business it is. By docs/references/period-language.md. Invented.
 */
import { aboutTimeWords } from "../core/clock.ts";
import { barLeft, barWater, channelStage, marksUntil, pilotAway } from "../orders/channel.ts";
import { boatName } from "../orders/boats.ts";
import { momentOf } from "../orders/clarity.ts";
import { errandBoat } from "../orders/landing.ts";
import { moonAnswer } from "../orders/master-asks.ts";
import { ferryLeft, soldiersOf } from "../orders/ferry.ts";
import { mayComeAgain, whyNotAnotherNight } from "../orders/surf-counsel.ts";
import { ours, type World } from "../orders/world.ts";
import { marksSeen } from "../orders/channel-sight.ts";
import { waitLook, type WaitLook, type WaitThing } from "../orders/waits.ts";
import { DAYLIGHT_LUX, luxAt } from "../weather/light.ts";
import { barWords } from "./channel-words.ts";
import { spoken } from "./speaker.ts";
import { SURF_EASED, SURF_FAIR } from "./text.ts";

const TIDE: Partial<Record<WaitThing, string>> = { "high-water": "high water", "low-water": "low water", tide: "the tide turns", ebb: "the ebb makes", flood: "the flood makes" };
const NO_TIDE = "There's no tide to speak of here, sir.";

/** The hour he looks for it, if it is not upon us: ", which should be about a quarter past six in the evening". */
const looked = (world: World, told?: number): string => (told === undefined ? "" : told - world.t < 450 ? ", and it can't be many minutes" : `, which should be about ${aboutTimeWords(told)}`);

/** By then the light has gone for the marks, and she is outside with them to go in by. */
function noMarksBy(world: World, t: number): boolean {
  return channelStage(world) === "offing" && !world.service?.ended && (t > marksUntil(world) || luxAt(world.origin, momentOf(world) + (t - world.t) * 1000) < DAYLIGHT_LUX);
}

/** Tomorrow, where the night may still be left for it. */
const tomorrow = (world: World): string => (world.service && whyNotAnotherNight(world) === null && mayComeAgain(world) ? " (come back tomorrow)" : "");

const ROCK_FAR = "It's too far off to make it out in the dark, sir. We should have to be nearer the shore.";
/** The white rock: by day it is there to be seen; in the dark it shows, and not for long. */
const rockWords = (world: World): string => (waitLook(world, "rock").is !== "here" ? ROCK_FAR : marksSeen(world) ? "The white rock's in sight now, sir. (what does the white rock bear?)" : "There's the white rock, sir, very faint, through the glass. It won't last. (what does the white rock bear?)");

/** It is so already. */
export function thingHere(world: World, what: WaitThing): string {
  switch (what) {
    case "bar": return barWords(world);
    case "afloat": return spoken("master", "She's afloat, sir.");
    case "ebb": return spoken("master", "It's ebbing already, sir.");
    case "flood": return spoken("master", "The flood's making already, sir.");
    case "moonset": return spoken("master", moonAnswer(world));
    case "moonrise": return spoken("officer-of-the-watch", "The moon's up now, sir.");
    case "surf": return spoken("first-lieutenant", SURF_FAIR);
    default: return thingCome(world, what);
  }
}

/** It is not to be had, and nothing is run on. */
export function thingNot(world: World, what: WaitThing, look: Extract<WaitLook, { is: "not" }>): string {
  const at = look.told === undefined ? null : aboutTimeWords(look.told);
  switch (what) {
    case "bar": {
      if (look.why === "none") return spoken("master", "There's no bar here that I know of, sir.");
      const his = !pilotAway(world), sir = his ? "Captain" : "sir", dark = look.told !== undefined && noMarksBy(world, look.told);
      const shut = at ? `Not on this tide, ${sir}. The bar's shut till about ${at}${dark ? ", and there'll be no light for the marks at that hour" : ""}.` : `Not on this tide, ${sir}.`;
      return spoken(his ? "pilot" : "master", `${shut}${tomorrow(world)}`);
    }
    case "afloat": return spoken("master", "She'll not lift on this tide, sir, for all our waiting. She must be lightened, or hove off. (lighten her; or lay out an anchor)");
    case "high-water": case "low-water": case "tide": case "ebb": case "flood":
      return spoken("master", look.why === "none" ? NO_TIDE : `That's a long while off, sir: ${TIDE[what]!.replace(/^the tide turns$/, "the turn")}${what === "ebb" || what === "flood" ? " again" : ""} at about ${at}. (call me at ${hourOf(look.told!)})`);
    case "moonset": case "moonrise":
      if (look.why === "none") return spoken("master", "There's no moon to wait for, sir: it's the dark of the moon.");
      return spoken("master", `${what === "moonset" ? "She'll be up till after daybreak" : "Not before daybreak"}, sir. ${moonAnswer(world)}`);
    case "rock": return spoken("officer-of-the-watch", look.why === "far" ? ROCK_FAR : "There's no white rock here that I know of, sir.");
    case "boats":
      return look.why === "lying" ? spoken("first-lieutenant", "The jolly boat's to stay down the channel with her light, sir, and won't come back to us till we're out by her. (recall the jolly boat)")
        : spoken("first-lieutenant", "We've no boat away, sir.");
    case "surf": {
      if (look.why === "none") return spoken("master", "We've nobody to send to a beach here, sir.");
      if (look.why === "far") return spoken("master", "It's too far off to tell yet, sir: we must stand in nearer the beach to see it. (take us in closer)");
      return spoken("master", `${look.why === "wind" ? "I see no sign of it tonight, sir, while the wind stands as it does." : "It's going down, sir, but it won't be fit for the boat before day."}${tomorrow(world)}`);
    }
  }
}

/** An hour as `call me at` takes it: "half past six in the morning". */
const hourOf = (t: number): string => aboutTimeWords(t).replace(/ o'clock/, "");

/** What the officer of the watch says of the wait as it begins: "we'll lie here till there's water on the bar, which should be about ...". */
export function thingLooked(world: World, what: WaitThing, told?: number): string {
  switch (what) {
    case "bar": return `till there's water on the bar${looked(world, told)}${told !== undefined && noMarksBy(world, told) ? "; but the light will be gone for the marks by then" : ""}`;
    case "afloat": return `till the tide lifts her${looked(world, told)}`;
    case "moonset": return `till the moon's down${looked(world, told)}`;
    case "moonrise": return `till the moon's up${looked(world, told)}`;
    case "boats": return `till ${boatsNamed(world)}`;
    case "surf": return `till there's less surf on that beach${told === undefined ? "" : `, and I'd not look for it before ${aboutTimeWords(told)}`}`;
    case "high-water": case "low-water": return `till ${TIDE[what]}${looked(world, told)}`;
    default: return `till ${TIDE[what]}${looked(world, told)}`;
  }
}

/** "the cutter's back", "both boats are back, and have done with the soldiers". */
function boatsNamed(world: World): string {
  const f = soldiersOf(world)?.ferried, b = errandBoat(world), both = !!f?.jolly && (!!b || !!f.boat), ferrying = ferryLeft(world) > 0 && (!!f?.jolly || !!f?.boat);
  const who = both ? "both boats are back" : f?.jolly || (!b && !f?.boat && world.channel?.guide?.stage === "coming") ? "the jolly boat's back" : b ? `the ${boatName(ours(world).cls, b.id)}'s back` : f?.boat ? `the ${boatName(ours(world).cls, f.boat)}'s back` : "the boat's back";
  return ferrying ? `${who} and done with the soldiers` : who;
}

/** It has come. */
export function thingCome(world: World, what: WaitThing): string {
  switch (what) {
    case "bar": {
      const left = barLeft(world), his = !pilotAway(world), sir = his ? "Captain" : "sir";
      return spoken(his ? "pilot" : "master", `There's water on the bar now, ${sir}${left ? `, and there will be for ${left}` : ""}.${barWater(world) && noMarksBy(world, world.t) ? " But there's no light for the marks." : ""}`);
    }
    case "afloat": return spoken("master", "She's afloat, sir.");
    case "high-water": return spoken("master", "It's high water, sir: the tide has done making.");
    case "low-water": return spoken("master", "It's low water, sir: the tide has done ebbing.");
    case "ebb": return spoken("master", "The tide has turned, sir, and the ebb's making.");
    case "flood": return spoken("master", "The tide has turned, sir, and the flood's making.");
    case "tide": return spoken("master", "The tide has turned, sir.");
    case "moonset": return spoken("officer-of-the-watch", "The moon's set, sir.");
    case "moonrise": return spoken("officer-of-the-watch", "The moon's up, sir.");
    case "boats": return spoken("first-lieutenant", Object.values(ours(world).boats.boats).some((b) => b?.stage === "stove") ? "We've no boat away now, sir." : "The boats are all back with us, sir.");
    case "surf": return spoken("first-lieutenant", SURF_EASED);
    case "rock": return spoken("officer-of-the-watch", rockWords(world));
  }
}

/** What the officers say of it as it comes, by an event of its own: not said twice. */
export const SAID_ALREADY: Partial<Record<WaitThing, RegExp>> = { moonset: /The moon's set, sir/, moonrise: /Moon's rising, sir/, surf: /The sea's gone down, sir/ };
