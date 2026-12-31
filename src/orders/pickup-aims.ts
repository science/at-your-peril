/**
 * The pickup's aims (mission-2-joined.md, J5): what its orders ask at each moment, and the first lieutenant's reminder
 * of the next step, as the landing's (landing-aims.ts) with the party ashore to be taken off.
 */
import { onErrand, SURF_MOST } from "./landing.ts";
import { counselUnanswered, mayComeAgain } from "./surf-counsel.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { bearingWords } from "./bearing-words.ts";
import { boatName, boatOfficerName, boatVessel, noBoatLeft, shoreBoat } from "./boats.ts";
import { answerReminder, lastSeenLantern, toldTomorrow } from "./lanterns.ts";
import { boatAwayStep, closeItWords, dayStep, lateLight, lyingOff } from "./landing-aims.ts";
import { aboutTimeWords, eveningHour } from "../core/clock.ts";
import { KEPT_WAITING } from "./cove-rounds.ts";
import { makingFor, type LevelStep } from "./level-orders.ts";
import { LATE_BY, passageNow } from "./stand-in-offer.ts";
import { onlyTooFar, tideTooLate } from "./boat-tide.ts";
import { LANTERN_RANGE } from "./clarity.ts";
import { ours, type World } from "./world.ts";

/** Lying off to show them two lights: the hour of theirs, where to look for it if it is late, and closer in if ours was not made out. */
function toShowTwo(world: World, cove: { id: string; x: number; y: number; name: string }): LevelStep {
  const aim = "Watch for their light, and show them two, for tomorrow night. Then stand out.", l = world.lanterns![0]!;
  if (world.service!.twoUnseen) return { aim: "Close them, and show them two lights, for tomorrow night. Then stand out.", remind: `${world.service!.twoUnseen.off > LANTERN_RANGE ? "They can't have made out our two, sir, from so far off." : "Their light's still showing, sir: they've not made out our two."} We might close them, and I'll show them again; or we must go without a word to them. (take us closer to the land; or come back tomorrow)` };
  const late = lastSeenLantern(world) ? null : lateLight(world, l.from);
  return late ? { aim, remind: `No light yet from the shore, sir. The cove bears ${bearingWords(world, reckonedOf(world), cove)}: ${late}`, late: true } : { aim };
}

/** Their light is due and has not been seen, and men on the beach would account for it (cove-rounds.ts). */
const keptWaiting = (world: World, from: number): boolean => !!world.coveRounds && !world.service?.drivenOff && world.t >= from && world.t < from + KEPT_WAITING;

/** The boat fired on, or kept off till the tide would wait no longer, and come back without them: they lie close, and will show their light again when they dare. Null when it is seen. */
function drivenStep(world: World, again: boolean): LevelStep | null {
  const off = world.service?.drivenOff;
  if (!off || lastSeenLantern(world) || tideTooLate(world)) return null;
  const aim = `Lie off, darkened, and watch for their light again${again ? "; or come back tomorrow" : ""}.`;
  if (world.t < off.t + SOLDIERS_LOOK) return { aim };
  return { aim, remind: `They've not shown it again, sir. ${again ? "Shall we go on waiting for it, or come back tomorrow? (come back tomorrow)" : "It's the last night that we were given, and I'd wait for it till daylight."}` };
}
/** He looks for nothing from them for so long after the shots (s), and says so when the boat is back. ESTIMATE. */
const SOLDIERS_LOOK = 2 * 3600;

export function pickupStep(world: World): LevelStep | null {
  const cove = world.shorePlaces?.find((p) => p.id === "cove");
  if (!cove) return null;
  const me = ours(world), party = world.shoreParties?.find((p) => p.kind === "passengers");
  if (onErrand(world, "take-off")) return boatAwayStep(world, "with the passengers");
  // Fast on the ground, she is to be got off before she is to go anywhere: he asked to stand out to sea with her sitting on the sand (a newcomer's play, 2026-12-30).
  const fast = !!me.ship.aground;
  if (fast && world.service?.ended) return { aim: `${party?.where === "ship" ? "The passengers are aboard, but the ship" : "There is no more to be done of it tonight, and the ship"} is fast aground: get her off.` };
  const day = dayStep(world);
  if (day) return day;
  if (party?.where === "ship") return {
    aim: "Done: the passengers are aboard. Stand out to sea before daylight.",
    remind: "We have them all aboard, sir: there's nothing to keep us here. Shall we stand out to sea before daylight? (stand out to sea)",
  };
  if (party?.where === "boat") return { aim: "Wait for the cutter to come back with the passengers." };
  if (noBoatLeft(world)) {
    return {
      aim: "No boat is left that will swim: they cannot be taken off tonight. Stand off the land.",
      remind: "There's not a boat left that will swim, sir: we can't take them off tonight. We should stand off the land before daylight.",
    };
  }
  // Blowing too hard, and his officers have said so (T218): the answer first, as at the landing.
  if (counselUnanswered(world)) {
    const again = mayComeAgain(world);
    return {
      aim: again ? "Tell the first lieutenant whether to risk the boat, or come back tomorrow." : "Tell the first lieutenant whether to risk the boat: it is the last night.",
      ...(world.officers.inquiry?.kind === "surf-counsel" ? {} : { remind: `It's no easier for the boat yet, sir, and I'll tell you when it is. ${again ? "Shall we wait, or send her as it is, or come back tomorrow? (come back tomorrow; or take off the shore party)" : "There's no other night. Shall we wait, or send her as it is? (take off the shore party)"}` }),
    };
  }
  const again = mayComeAgain(world), gone = again ? "Shall we show them two lights, and come back tomorrow? (come back tomorrow)" : "It was the last night that we were given. Shall we stand out to sea? (stand out to sea)";
  const over = again ? "Stand out, and come back tomorrow." : "It was the last night: stand out to sea.";
  if (toldTomorrow(world) && again) return { aim: "They have had two lights, for tomorrow night. Stand out, and come back tomorrow.", remind: "They've had our two lights, sir, and will look for us tomorrow night. Shall we stand out? (come back tomorrow)" };
  // The two lights agreed to, and not shown yet or not made out: there is nothing else to be done tonight (2026-12-29).
  if (world.service?.tellTomorrow && again) return toShowTwo(world, cove);
  const off = drivenStep(world, again);
  if (off) return off;
  if (onlyTooFar(world)) {
    const aim = `Stand in for ${cove.name} again, and send the boat from there.`;
    return makingFor(world) ? { aim } : { aim, remind: `The cove bears ${bearingWords(world, reckonedOf(world), cove)}, sir, and that's too far to send a boat: she'd be back at the bar after it had shut. There's time yet, if we stand in for it now. Shall we? (make for ${cove.name})` };
  }
  if (tideTooLate(world)) return { aim: `It is too late in the tide to send the boat in. ${over}`, remind: `It's too late in the tide to send a boat in, sir: she'd not be out over the bar again before it shut. ${gone}` };
  const lantern = world.lanterns?.[0];
  if (lantern?.answered !== undefined) {
    const id = shoreBoat(world), boat = boatName(me.cls, id);
    // The boat has been in and found too much surf (T218): no asking to send her again until it goes down.
    if (world.service?.tooRough && world.sea.waveHeight > SURF_MOST) {
      const again = mayComeAgain(world);
      return { aim: `Too much surf on the beach: lie off until it goes down${again ? ", or come back tomorrow" : ""}.`, remind: `There's still too much surf on that beach, sir. Shall we lie off till it goes down${again ? ", or come back tomorrow night? (come back tomorrow)" : "? This is the last night they'll wait."}` };
    }
    // Hoisting out by order: he does not ask for it again; and swayed out ready, she wants only the way off the ship (as at the landing).
    const work = me.boats.work;
    if (work?.kind === "hoist-out" && work.boat === id) return work.held
      ? { aim: `Heave to, so that the ${boat} can be lowered, and take the passengers off.`, remind: `The ${boat}'s swayed out, sir, and there's too much way on the ship to lower her. Shall we heave to? (heave to)` }
      : { aim: `Wait for the ${boat} to be hoisted out, and take the passengers off at the cove.` };
    if (!boatVessel(world, id)) return { aim: `Hoist out the ${boat} and take the passengers off at the cove.`, remind: `Their light's answered, sir: shall we hoist out the ${boat} and send in for them? (hoist out the ${boat})`, task: true };
    const officer = boatOfficerName(me.cls, id);
    return { aim: `Send the ${boat} in to take the passengers off.`, remind: `The ${boat}'s in the water, sir: shall ${officer} go in for them? (take off the shore party)`, task: true };
  }
  if (lastSeenLantern(world)) return { aim: "Answer their light, then send in for them.", remind: answerReminder(world), task: true };
  const where = bearingWords(world, reckonedOf(world), cove);
  if (lantern && keptWaiting(world, lantern.from) && lyingOff(world, cove)) return {
    aim: "Lie off the cove, darkened, and watch for their light: it may be late, with men about the beach.",
    remind: `No light yet from the shore, sir; but there may be men on the beach, and they'll not show it till those are gone. I'd give them until ${aboutTimeWords(lantern.from + KEPT_WAITING)} before I thought that we had mistaken the place.`,
  };
  if (lantern && world.t >= lantern.from) {
    const late = lateLight(world, lantern.from);
    return { aim: "Lie off the cove, darkened, and watch for their light.", remind: `No light yet from the shore, sir. The cove bears ${where}: ${late ?? `we should lie within a mile or two of it, darkened, and keep a sharp lookout.${closeItWords(world, cove)}`}`, ...(late ? { late: true as const } : {}) };
  }
  const due = eveningHour(lantern?.from ?? 12 * 3600), when = `${due.hour} ${due.part}`;
  if (lyingOff(world, cove)) return { aim: `Lie off the cove, darkened, until ${when}, and watch for their light.` };
  // As the master makes it, the wind being where it is, she'll not be there by then: he does not ask for what the master has just said is two hours off (2026-12-30).
  if (lantern && world.t + passageNow(world, cove) > lantern.from + LATE_BY) return { aim: `Close the cove, darkened: their light should show at ${when}.`, remind: `The cove bears ${where}, sir. We'll not be off it by ${due.hour}, when their light should show, with the wind as it is, and the sooner we begin the better.${closeItWords(world, cove)}` };
  return { aim: `Close the cove, darkened, by ${when}, when their light should show.`, remind: `The cove bears ${where}, sir. We should be off it, darkened, by ${due.hour}, when their light should show.${closeItWords(world, cove)}` };
}
