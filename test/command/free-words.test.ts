/**
 * Whole sentences of a captain who does not use the game's words, in the pilot's channel (docs/review/mission-2-rehearsal.md): each was typed on the page
 * on 2026-12-29 and was not understood, or was taken for something else. Read offline, before Jev is asked, by `freeWords` (free-words.ts).
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { isRemark } from "../../src/command/free-words.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import type { Directive } from "../../src/orders/directive.ts";

const place = (id: string, name: string, aliases: string[] = []) => ({ id, name, aliases, place: true as const });
const COAST: ParseContext = { presets: ["topsails"], marks: [place("entry", "the entry"), place("rock", "the seaweed rock", ["rock"]), place("mill", "the windmill", ["mill"]), place("cove", "the cove")] };
const OFFING: ParseContext = { ...COAST, service: "land", lieOff: "larboard", ours: { boats: [], prizes: [] } };
const IN: ParseContext = { ...COAST, service: "land", ours: { boats: [], prizes: [] } };
const POOL: ParseContext = { ...COAST, service: "take-off", outward: true, ours: { boats: ["first-cutter"], prizes: [] } };

const read = (line: string, ctx: ParseContext): unknown => {
  const r = interpretOffline(line, ctx);
  if (r.unresolved || r.reply.kind !== "directive") return r.reply.kind === "clarify" ? r.reply.question : null;
  const all: unknown[] = [];
  for (let d: Directive | undefined = r.reply.directive; d; d = d.then) all.push(d.intent);
  return all.length === 1 ? all[0] : all;
};
/** What the plain order is read as: the free words are to be read as the same. */
const same = (line: string, order: string, ctx: ParseContext) => { const want = read(order, ctx); expect(want, order).toBeTruthy(); expect(read(line, ctx), line).toEqual(want); };

describe("a course with talk round it is the course", () => {
  it.each([
    ["Right, south then, and hold her there.", "steer south"],
    ["South, and keep them lined up.", "steer south"],
    ["Steer south now and hold her so.", "steer south"],
    ["South-southeast then, till they come together again.", "steer south southeast"],
    ["Come left to south-southeast, and quickly.", "steer south southeast"],
    ["North by west then, and steer small.", "steer north by west"],
    ["Due south, please, and don't dawdle.", "steer south"],
    ["south by west it is, until the rock comes under the mill", "steer south by west"],
    ["All right, make it southeast by south, quick as you like.", "steer southeast by south"],
  ])("%s", (line, order) => { same(line, order, IN); });
  it("a course with another order after it is not cut down to the course", () => {
    expect(read("south, and get the boats out", IN)).not.toEqual(read("steer south", IN));
    expect(read("south, or should it be southwest?", IN)).toBeNull();
    expect(read("don't steer south, and hold her there", IN)).toBeNull();
  });
});

describe("the bar, the pool and the pilot asked after", () => {
  it.each([
    ["Is there water enough for us to go in yet?", "is there enough water on the bar", IN],
    ["What time does the water let us in over the bar?", "is there enough water on the bar", OFFING],
    ["When's the soonest we can cross?", "is there enough water on the bar", OFFING],
    ["When have we got to be out of here by, at the latest?", "is there enough water on the bar", POOL],
    ["How long have we got before the tide shuts us in?", "is there enough water on the bar", POOL],
    ["When does the pilot want to leave?", "is there enough water on the bar", POOL],
    ["How far is it to the pool?", "where is the pool", IN],
    ["How far to go to this pool? And get the anchor ready, will you.", "where is the pool then get the anchor ready", IN],
    ["How's the rock looking?", "are we on the line", IN],
    ["What course should I be steering to keep that rock under the mill?", "what course should I steer", IN],
    ["How many d'you think we'll get away with by then?", "how many trips can we make", POOL],
    ["How much water has she got? I don't like the look of that sand.", "how much water is under us", IN],
    ["Where's the entry from here, and how much water have we got under us?", "where is the entry then how much water is under us", OFFING],
    ["when should we turn round so as to be there by quarter to four?", "when should we go about", OFFING],
  ] as const)("%s", (line, order, ctx) => { same(line, order, ctx); });
});

describe("the ship taken to the entry, off it and in", () => {
  it.each([
    ["All right, you take her, Mr Penhallow, and work her up to that entry for me.", "make for the entry", OFFING],
    ["Beat up to the entry, I mean, I've drawn it already.", "make for the entry", OFFING],
    ["She's yours. Tack her up to the entry whichever way you think best, and tell me when we're nearly there.", "make for the entry", OFFING],
    ["Turn her round now and head for the entry.", "make for the entry", OFFING],
    ["Go about, put the big sails back on her and steer for the entry.", "tack then make more sail then make for the entry", OFFING],
    ["Stand off to windward and come back to it when there's water on the bar.", "stand off", OFFING],
    ["take her out again and fetch her back here at a quarter to four.", "stand off", OFFING],
    ["Beat out to sea for half an hour, then we'll come back.", "stand off", OFFING],
    ["You steer her in, pilot, I'll watch.", "take her in", IN],
    ["Take her in for me, Mr Penhallow, and do what Renouf tells you.", "take her in", IN],
  ] as const)("%s", (line, order, ctx) => { same(line, order, ctx); });
});

describe("the boats, by the words for them", () => {
  it.each([
    ["put the boats in the water, both of them", "hoist out both boats", { ...POOL, ours: { boats: [], prizes: [] } }],
    ["Get the jolly boat out as well.", "hoist out the jolly boat", POOL],
    ["Get the little boat out too.", "hoist out the jolly boat", POOL],
    ["Send the jolly boat too.", "send the jolly boat for soldiers", POOL],
    ["I said both. Send the little boat too.", "send the jolly boat for soldiers", POOL],
    ["Send the jolly boat in as well, for the soldiers.", "send the jolly boat for soldiers", POOL],
    ["Get both boats in there and fetch those men off.", "send both boats for the soldiers", POOL],
    ["The jolly boat can fetch soldiers as well, can't she? Off she goes.", "send the jolly boat for soldiers", POOL],
    ["Could the jolly boat go back in for a few more of them?", "send the jolly boat for soldiers", POOL],
    ["One more load each.", "send both boats for the soldiers", POOL],
    ["We'll pick the boats up outside. One more load each.", "send both boats back for one more load and meet us outside", POOL],
    ["both boats go back for one more load, and they'll find us outside the bar, not here.", "send both boats back for one more load and meet us outside", POOL],
    ["One more trip for both of them, but tell them not to come back here: we'll take the ship out now and pick them up out in deep water.", "send both boats back for one more load, then weigh and go out, and pick them up outside", POOL],
  ] as const)("%s", (line, order, ctx) => { same(line, order, ctx as ParseContext); });
});

describe("the way out and home", () => {
  it.each([
    ["Keep the lights in line, one ahead and one astern.", "keep the lights in line"],
    ["give way with the sweeps and head for that light at the bar.", "out sweeps then stand out"],
    ["That's everybody, then. Get us home to Jersey, and tell the men well done.", "go home"],
  ])("%s", (line, order) => { same(line, order, POOL); });
});

describe("more of a landsman's sentences", () => {
  const NONE: ParseContext = { ...POOL, ours: { boats: [], prizes: [] } };
  it.each([
    ["Bring her round to south by east, would you, and keep a sharp eye on those marks.", "steer south by east", IN],
    ["Let's have her on south southwest until the rock's back where it should be.", "steer south southwest", IN],
    ["Are we too far over to the left?", "are we on the line", IN],
    ["Which way do we need to go?", "what course should I steer", IN],
    ["Slow her down a bit, we're going too fast for my liking.", "slow down", IN],
    ["Stop her here, please, and put the anchor down.", "heave to then let go the anchor", IN],
    ["Can we go in now or is it too early?", "is there enough water on the bar", IN],
    ["Just stop her here and we'll wait for the water", "wait here until there is water on the bar", { ...IN, lieOff: "larboard" }],
    ["Renouf, you tell me what to steer, I'm no hand at these marks", "what course should I steer", IN],
    ["Are we going to have enough water under her by the time we get there?", "is there enough water on the bar", IN],
    ["South southeast then, and shout when they're close", "steer south southeast", IN],
    ["Are they coming together?", "are we on the line", IN],
    ["Damnation. How do we get her off again?", "what would you advise", IN],
    ["South by east, steady so, and tell me when we're at the pool", "steer south by east", IN],
    ["South, and steady", "steer south", IN],
    ["Is this the place, then?", "where is the pool", IN],
    ["We'll turn her round to face the sea after that", "turn her head out", POOL],
    ["Right, both boats for the soldiers, as many trips as they can manage, and don't dawdle", "send both boats for the soldiers", POOL],
    ["Can the jolly boat fetch some of the soldiers while she's gone?", "send the jolly boat for the soldiers", POOL],
    ["Send the jolly boat in as well, for the soldiers.", "send the jolly boat for the soldiers", POOL],
    ["Are we drifting away from them? Where's the cutter got to?", "where are we then where is the cutter", POOL],
    ["Take us back in closer to the bar and anchor there.", "anchor outside the sands", { ...POOL, lieOff: "larboard" }],
    ["Get us away from this sand, straight out to sea a mile or so and then stop again for the jolly boat.", "stand off the sand", { ...POOL, lieOff: "larboard" }],
    ["Round to south, then. Lovely.", "steer south", IN],
    ["I don't like this. Heave to, heave to, and let me think.", "heave to", IN],
    ["All right, take her out again for a bit and we'll come back at a quarter to four. What's the hurry?", "stand off", { ...IN, lieOff: "larboard" }],
    ["It's black as your hat. Can we still get in, Renouf, or have we left it too late?", "is there enough water on the bar", IN],
    ["Anchor her here then, and put the lights out", "anchor here then darken ship", IN],
    ["Off you go with our four then, Mr Lisle, and the jolly boat for as many of the soldiers as she'll hold", "land the passengers then send the jolly boat for the soldiers", IN],
    ["We're too far out, then. Take her in till there's a bottom we can anchor in, and have the cutter ready.", "anchor outside the sands then have the cutter ready", IN],
    ["Then there's no more we can do. Up anchor and home to Jersey.", "weigh anchor then go home", POOL],
    ["Work her up to that entry, and don't let me run her ashore.", "make for the entry", IN],
    ["Now then, away with the cutter and our four friends, and be quick, there's the soldiers to think of", "land the passengers", IN],
    ["Answer them, and carry on in to where we'll anchor", "answer the light then anchor outside the sands", IN],
    ["Show them our light, Mr Ashby, and then away with the four of them", "answer the light then land the passengers", IN],
    ["Was that the bar?", "is there enough water on the bar", IN],
    ["Pilot, can you still get us in?", "is there enough water on the bar", IN],
    ["All right, find us somewhere safe outside the sands to anchor and get the cutter over the side", "anchor outside the sands then hoist out the cutter", NONE],
    ["Good. Have the cutter ready in the water, and tell our four to get their things together", "hoist out the cutter", NONE],
    ["One light back to them, and then send our four in. God speed to them.", "answer the light then land the passengers", NONE],
    ["How long can we sit here like this before we're on the sand?", "what would you advise", IN],
    ["Stand off then, as the pilot says", "stand off", { ...IN, lieOff: "larboard" }],
    ["Very well, off we go again until Renouf says so", "stand off", { ...IN, lieOff: "larboard" }],
    ["There'll be water enough now. Turn her round and take her back to the entry, please.", "make for the entry", IN],
    ["How far is it to the entry?", "how far off is the entry", IN],
    ["Take her to the entry, we may as well be early", "make for the entry", IN],
    ["I've changed my mind. Go back out.", "stand out", IN],
    ["Swing her round so she's pointing into the wind, let her stop, and then drop the anchor.", "round her up into the wind then let go the anchor", IN],
    ["Right, get the four of them into the cutter and send her in.", "land the passengers", NONE],
    ["Show them one light and off with the boat, then", "answer the light then land the passengers", IN],
    ["Over the side with her, and Mr Lisle's to take care of the old priest", "hoist out the cutter", NONE],
    ["Put our guests ashore, Mr Lisle, and be quick about it.", "land the passengers", NONE],
    ["How many have we got aboard so far?", "how many have we got", POOL],
    ["Get the anchor up and the oars out, we're off.", "weigh anchor then out sweeps then stand out", POOL],
    ["Is it time we were going?", "is there enough water on the bar", POOL],
    ["What happens if we miss the tide?", "is there enough water on the bar", POOL],
    ["Leave the boats to follow us.", "meet us outside", POOL],
  ] as const)("%s", (line, order, ctx) => { same(line, order, ctx as ParseContext); });
});

describe("the pickup, the ship outside and the boat to go in", () => {
  const NIGHT: ParseContext = { presets: ["topsails", "all plain sail"], marks: [{ id: "cove", name: "the cove", aliases: [], place: true, seaward: 349 }], service: "take-off", boatChannel: true };
  it.each([
    ["When could a boat get in over the bar this evening?", "when does the bar shut"],
    ["Whereabouts is this cove of theirs then? I can't make it out at all.", "where is the cove"],
    ["Is it safe for the boat, honestly? I don't want to drown anybody.", "how is the surf"],
    ["Show them ours, one light, and get the cutter ready to go in", "answer the light then hoist out the cutter"],
    ["All right, off she goes then, and tell them to be quick about it", "send the boat"],
    ["Home to Jersey, Mr Penhallow, as quick as she'll go", "take us home"],
    ["We've got them all, let's be off home", "take us home"],
    ["Six miles! Good God. Take us back in towards the cove, as fast as you like", "make for the cove"],
    ["Very well, we'll lie off here in ten fathoms and keep a sharp lookout for their light", "wait here for the light"],
    ["Has the boat got to the beach yet, do you think?", "where is the boat"],
    ["How long will the boat be gone?", "how long will the trip take"],
    ["When will the boat be back?", "where is the boat"],
    ["How far have we drifted from where she left us?", "how far off is the cove"],
    ["Lie off in about ten fathoms and keep a sharp lookout for their light", "wait here for the light"],
    ["How far is it to the cove from here?", "how far off is the cove"],
    ["Go back in and look for her", "make for the cove"],
  ] as const)("%s", (line, order) => { same(line, order, NIGHT); });
});

it("elsewhere the words of the channel are left to be read as they were", () => {
  const sea: ParseContext = { presets: ["topsails"], marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }], vessels: ["hoy"] };
  for (const line of ["One more load each.", "How's the rock looking?"]) expect(read(line, sea), line).not.toEqual(read(line, POOL) ?? "none");
});

it("a word of how it is to be done is no order of its own", () => { for (const l of ["Handsomely now.", "Gently does it.", "Nice and slow", "don't let me run her ashore"]) expect(isRemark(l), l).toBe(true); expect(isRemark("Gently to the north")).toBe(false); });
