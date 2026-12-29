/**
 * The orders Jev was taught at the re-record of 2026-12-28 (docs/review/rerecord-queue.md): rounding her up, the sweeps asked after, the boats met outside,
 * turning from the fire, the pilot's channel, the chart's waypoints and lightening her. Jev names the order and the words give its values, with stubbed answers:
 * the live answers are in the commands fixture's recordings.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { VERBS, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { normalise } from "../../src/command/normalise.ts";

const place = (id: string, name: string) => ({ id, name, aliases: [], place: true as const });
const SEA: ParseContext = { presets: ["topsails"], marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }], vessels: ["hoy"] };
const CHANNEL: ParseContext = { presets: ["topsails"], marks: [place("entry", "the entry"), place("spire", "the ruined spire"), place("tree", "the lone tree"), place("cove", "the cove")] };
const read = (line: string, verb: Verb, ctx = SEA, question = 0.01) => {
  const a: JevAnswers = {
    verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? 0.96 : 0.04 / (VERBS.length - 1)])) as Record<Verb, number> },
    question, negated: 0.01, offTopic: 0.01, multi: 0.01,
  };
  return decide(normalise(line).text, a, ctx, { single: true });
};
const exact = (intent: unknown) => ({ status: "exact", intent });
const NM = 1852 / 0.9144; // yards in a mile

describe("the verbs taught on 2026-12-28", () => {
  it.each<[string, Verb, unknown]>([
    ["use what way she has to point her at the breeze and stop", "round_up", { kind: "round-up" }],
    ["we'll be waiting for them clear of the banks", "boats_meet_outside", { kind: "meet-outside" }],
    ["swing her clear of their fire", "turn_away", { kind: "turn-away" }],
    ["she draws too much, get rid of the fresh water", "lighten_ship", { kind: "lighten", what: "water" }],
    ["two of the guns will have to go over the side", "lighten_ship", { kind: "lighten", what: "guns", count: 2 }],
    ["let some of her guns go over the side", "lighten_ship", { kind: "lighten", what: "guns" }],
    ["she must float higher than this", "lighten_ship", { kind: "lighten" }],
    ["put the jolly boat in the channel with a lantern for us to steer by", "send_guide_boat", { kind: "guide", want: "lie" }],
    ["let the jolly boat go in front and we'll follow her light out", "send_guide_boat", { kind: "guide", want: "lead" }],
    ["bring her head round a shade nearer the east", "edge_toward", { kind: "steer", course: { kind: "toward", side: "east", deg: 3 } }],
    ["she wants to go a lot further over to the west", "edge_toward", { kind: "steer", course: { kind: "toward", side: "west", deg: 12 } }],
    ["she wants to go over to the west", "edge_toward", { kind: "steer", course: { kind: "toward", side: "west", deg: 6 } }],
    ["put a cross on my chart where we are", "mark_waypoint", { kind: "waypoint", what: "mark" }],
    ["note this spot on the chart and call it the gap", "mark_waypoint", { kind: "waypoint", what: "mark", name: "the gap" }],
    ["put a cross on the chart at 48 39.22 N 2 28.45 W", "mark_waypoint", { kind: "waypoint", what: "mark", at: { kind: "position", lat: 48 + 39.22 / 60, lon: -(2 + 28.45 / 60) } }],
  ])("%s", (line, verb, intent) => {
    const got = read(line, verb);
    expect(got.status).toBe("exact");
    expect(JSON.parse(JSON.stringify(got, (_k, v: unknown) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v)))).toEqual(JSON.parse(JSON.stringify(exact(intent), (_k, v: unknown) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v))));
  });

  it("asks which way her head is to go, when the words name neither", () => {
    expect(read("bring her head round a shade", "edge_toward").status).toBe("clarify");
  });

  it("asks where a place is to be marked, when a place is named and how it bears is not", () => {
    expect(read("put a cross on the chart somewhere near the cove", "mark_waypoint", CHANNEL).status).toBe("clarify");
    expect(read("put a cross on the chart a mile north of the cove", "mark_waypoint", CHANNEL)).toEqual(exact({ kind: "waypoint", what: "mark", at: { kind: "bearing", place: "cove", bearing: 180, nm: 1 } }));
  });

  it("reads the marks on the land by their names", () => {
    expect(read("how is that old spire lying from us by the compass", "take_bearing", CHANNEL, 0.97)).toEqual(exact({ kind: "measure", what: "bearing", of: "spire" }));
    // A place that the orders do not name is asked after as any place is.
    expect(read("get me the compass on the battery", "take_bearing")).toEqual(exact({ kind: "ask", about: "bearing", of: "battery" }));
    expect(read("get me the compass on that", "take_bearing").status).toBe("clarify");
    expect(read("put the sextant on the tree and the church", "measure_angle", CHANNEL)).toEqual(exact({ kind: "measure", what: "angle", of: "tree", and: "spire" }));
    expect(read("put the sextant on the tree", "measure_angle", CHANNEL).status).toBe("clarify");
    expect(read("give me a shout once the spire and the tree have opened to 84 degrees", "wait_for_angle", CHANNEL)).toEqual(exact({ kind: "measure", what: "wait", of: "spire", and: "tree", deg: 84 }));
    expect(read("give me a shout once the tree bears southwest", "wait_for_angle", CHANNEL)).toEqual(exact({ kind: "measure", what: "wait", of: "tree", deg: 225 }));
    expect(read("give me a shout once the tree is right", "wait_for_angle", CHANNEL).status).toBe("clarify");
    expect(read("have we got the two of them lined up yet", "ask_marks", CHANNEL, 0.97)).toEqual(exact({ kind: "measure", what: "line" }));
  });

  it("the way in laid off: by the master, by the captain at a position, or how it is done", () => {
    expect(read("work out for me where the channel starts", "lay_off_entry")).toEqual(exact({ kind: "lay-off", what: "master" }));
    expect(read("teach me how to find where the channel starts", "lay_off_entry", CHANNEL, 0.9)).toEqual(exact({ kind: "lay-off", what: "how" }));
    expect(read("pencil in the pool for me, master, where we're to lie", "lay_off_entry", CHANNEL)).toEqual(exact({ kind: "lay-off", what: "master", part: "pool" }));
    expect(read("I make the entry at 48 39.22 N 2 28.45 W, put it down there", "lay_off_entry", CHANNEL)).toMatchObject(exact({ kind: "lay-off", what: "mark", at: { kind: "position" } }));
  });

  it("how to work up to a place", () => {
    expect(read("what's the best way of working up to the entry against this wind", "ask_beat", CHANNEL, 0.97)).toEqual(exact({ kind: "ask", about: "beat", of: "entry" }));
    expect(read("what's the best way of working up there against this wind", "ask_beat", CHANNEL, 0.97).status).toBe("clarify");
  });

  it("the bar, the pool and the jolly boat asked after are the pilot's to answer, in his channel alone", () => {
    expect(read("how many feet will there be on the bar", "ask_depth", CHANNEL, 0.97)).toEqual(exact({ kind: "measure", what: "bar" }));
    expect(read("how many feet will there be on the bar", "ask_depth", SEA, 0.97)).toEqual(exact({ kind: "ask", about: "depth" }));
    expect(read("whereabouts is this pool from here", "ask_bearing", CHANNEL, 0.97)).toEqual(exact({ kind: "measure", what: "pool" }));
    expect(read("can you see the jolly boat's light", "ask_boats", CHANNEL, 0.97)).toEqual(exact({ kind: "measure", what: "jolly-boat" }));
  });
});

describe("words a line of the fixture found wanting", () => {
  it.each<[string, Verb, unknown]>([
    ["let her ride here with her head to the offing", "come_to_anchor", { kind: "anchor", what: "moor", head: "out" }],
    ["park her here pointing back out to sea", "come_to_anchor", { kind: "anchor", what: "moor", head: "out" }],
    ["drop the hook on the seaward side of the sandbanks", "come_to_anchor", { kind: "anchor", what: "come-to", outside: true }],
    ["have the rowers standing by their oars in case it falls calm", "sweeps", { kind: "sweeps", work: "ready" }],
    ["the oars only, I want no canvas on her", "sweeps", { kind: "sweeps", work: "out", alone: true }],
    ["let them know ashore with the lanterns that it'll be tomorrow night", "show_light", { kind: "show-light", count: 2 }],
    ["note on the chart that we go about here onto larboard", "mark_waypoint", { kind: "waypoint", what: "mark", tack: "larboard" }],
    ["have the jolly boat pick up the royalists from the shore", "take_off_party", { kind: "take-off", boat: "jolly-boat", party: "soldiers" }],
  ])("%s", (line, verb, intent) => expect(read(line, verb)).toEqual(exact(intent)));

  it("a place marked before and spoken of by its letter is never marked again under a new name", () => {
    expect(read("I want waypoint B known as the gap from now on", "mark_waypoint").status).toBe("clarify");
  });
});

describe("verbs known before, with values they had not", () => {
  it("on as she is, for a distance or a time", () => {
    expect(read("let her run on as she's going for a couple of miles", "steady")).toEqual(exact({ kind: "keep-on", distanceNm: 2 }));
    expect(read("no change for another mile", "steady")).toEqual(exact({ kind: "keep-on", distanceNm: 1 }));
    expect(read("leave her as she is this next half hour", "steady")).toEqual(exact({ kind: "keep-on", minutes: 30 }));
    expect(read("as we are for the next ten minutes", "steady")).toEqual(exact({ kind: "keep-on", minutes: 10 }));
  });

  it("the sweeps made ready, moving her, turning her, and asked after", () => {
    expect(read("get those long oars laid out handy, we may want them", "sweeps")).toEqual(exact({ kind: "sweeps", work: "ready" }));
    expect(read("give her a hundred yards or so with the oars", "sweeps")).toEqual(exact({ kind: "sweeps", work: "out", run: 100 / NM }));
    expect(read("spin her on the spot with the oars", "sweeps")).toEqual(exact({ kind: "sweeps", work: "out", turn: "about" }));
    expect(read("dig the oars in and stop her", "sweeps")).toEqual(exact({ kind: "sweeps", work: "stop" }));
    expect(read("what use are the oars to us here", "ask_sweeps", SEA, 0.97)).toEqual(exact({ kind: "ask", about: "sweeps" }));
    expect(read("use the long oars to point her bows out to sea", "sweeps", CHANNEL)).toEqual(exact({ kind: "sweeps", work: "out", turn: "out" }));
    expect(read("get the oars going till we're on the line again", "sweeps", CHANNEL)).toEqual(exact({ kind: "sweeps", work: "out", to: "line" }));
  });

  it("anchored with her head out, or outside the sands", () => {
    expect(read("fetch up here with her bows toward the sea", "come_to_anchor")).toEqual(exact({ kind: "anchor", what: "moor", head: "out" }));
    expect(read("bring up and have her lying with her nose out to seaward", "come_to_anchor")).toEqual(exact({ kind: "anchor", what: "moor", head: "out" }));
    expect(read("find us a berth clear of the banks and let the boats see to it", "come_to_anchor")).toEqual(exact({ kind: "anchor", what: "come-to", outside: true }));
  });

  it("an anchor laid out by the compass or to windward", () => {
    expect(read("row the kedge away to the northwest", "lay_out_anchor")).toEqual(exact({ kind: "anchor", what: "kedge", anchor: "kedge", toward: 315 }));
    expect(read("take the stream anchor off to the westward in the launch", "lay_out_anchor")).toEqual(exact({ kind: "anchor", what: "kedge", anchor: "stream", toward: 270 }));
    expect(read("get the kedge out up to windward of us", "lay_out_anchor")).toEqual(exact({ kind: "anchor", what: "kedge", anchor: "kedge", windward: true }));
  });

  it("a boat recalled without noise, or with a gun", () => {
    expect(read("get the cutter back here without anyone hearing", "recall_boat")).toEqual(exact({ kind: "boat", what: "recall", boat: "first-cutter", quietly: true }));
    expect(read("get the cutter back, and no gun", "recall_boat")).toEqual(exact({ kind: "boat", what: "recall", boat: "first-cutter", quietly: true }));
    expect(read("let off a gun so the cutter knows to come back", "recall_boat")).toEqual(exact({ kind: "boat", what: "recall", boat: "first-cutter", gun: true }));
  });

  it("the soldiers brought off", () => {
    expect(read("get those Bretons off the beach in the jolly boat", "take_off_party")).toEqual(exact({ kind: "take-off", boat: "jolly-boat", party: "soldiers" }));
  });
});

/** Jev's answer with its figures as he gave them: the verbs in order, and what he made of it as a question, a refusal, or no matter of the ship's. */
const figures = (verbs: Partial<Record<Verb, number>>, of: { question?: number; negated?: number; offTopic?: number } = {}): JevAnswers => {
  const probabilities = Object.fromEntries(VERBS.map((v) => [v, verbs[v] ?? 0])) as Record<Verb, number>;
  const choice = (Object.keys(verbs) as Verb[]).reduce((a, b) => (verbs[a]! >= verbs[b]! ? a : b));
  return { verb: { choice, probabilities }, question: of.question ?? 0.04, negated: of.negated ?? 0.1, offTopic: of.offTopic ?? 0.1, multi: 0.2 };
};
const heard = (line: string, a: JevAnswers, ctx = SEA) => decide(normalise(line).text, a, ctx, { single: true });

describe("a plain word settles what Jev had wrong at the re-record of 2026-12-28", () => {
  it.each<[string, Verb, unknown]>([
    ["will we have the flood under us this afternoon", "ask_float", { kind: "ask", about: "tide" }],
    ["we'll be waiting for them clear of the banks", "wait_for", { kind: "meet-outside" }],
    ["let them find us in the offing when they've loaded", "stand_out", { kind: "meet-outside" }],
    ["give me a call when you see their light", "wait_for_angle", { kind: "wait-for", what: "light" }],
    ["drop the hook on the seaward side of the sandbanks", "let_go_anchor", { kind: "anchor", what: "come-to", outside: true }],
    ["note on the chart that we go about here onto larboard", "alter_course", { kind: "waypoint", what: "mark", tack: "larboard" }],
    ["bear down on the hoy", "handle_sail", { kind: "keep-station", target: "hoy", mode: "close" }],
    ["get after the hoy", "handle_sail", { kind: "keep-station", target: "hoy", mode: "close" }],
  ])("%s", (line, verb, intent) => expect(read(line, verb, SEA, /^will/.test(line) ? 0.97 : 0.04)).toEqual(exact(intent)));

  it("the entry put down at a position is the entry marked, and not a waypoint", () => {
    expect(read("I make the entry at 48 39.22 N 2 28.45 W, put it down there", "mark_waypoint", CHANNEL)).toMatchObject(exact({ kind: "lay-off", what: "mark" }));
    expect(read("mark a waypoint for me a mile north of the entry", "mark_waypoint", CHANNEL)).toMatchObject(exact({ kind: "waypoint", what: "mark" }));
  });

  it("the men's pull to a battery is how near she lies, and to nothing else", () => {
    const long = "would the men have a long pull of it from where we are";
    expect(read(long, "ask_arrival", { ...SEA, raid: "ahead" }, 0.96)).toEqual(exact({ kind: "ask", about: "how-close" }));
    expect(read(long, "ask_arrival", SEA, 0.96)).toEqual(exact({ kind: "ask", about: "arrival" }));
  });

  it("holding on as she is, and waiting, sound like a refusal and are none; a word of refusal is still asked about", () => {
    expect(heard("leave her as she is this next half hour", figures({ steady: 0.84 }, { negated: 0.91 }))).toEqual(exact({ kind: "keep-on", minutes: 30 }));
    expect(heard("leave her be till the water lifts her", figures({ wait_for: 0.9 }, { negated: 0.91 }))).toEqual(exact({ kind: "wait-for", what: "afloat" }));
    expect(heard("do not wait for the light", figures({ wait_for: 0.9 }, { negated: 0.97 })).status).toBe("escalate");
    expect(heard("have the guns let go", figures({ fire_broadside: 0.9 }, { negated: 0.91 })).status).toBe("escalate");
  });

  it("a question whose answer only informs is answered, or asked back, sooner than not understood", () => {
    expect(heard("what do you say to this weather", figures({ ask_weather: 0.99 }, { question: 0.96, offTopic: 0.89 }))).toEqual(exact({ kind: "ask", about: "weather" }));
    expect(heard("what's for dinner today", figures({ ask_weather: 0.5 }, { question: 0.96, offTopic: 0.89 })).status).toBe("escalate");
    expect(heard("what have we got loaded and ready", figures({ ask_guns: 0.66, ask_guns_ready: 0.21 }, { question: 0.89 })).status).toBe("clarify");
    expect(heard("what are the breakers doing", figures({ ask_work: 0.24, ask_sweeps: 0.14, ask_surf: 0.1 }, { question: 0.97 }))).toEqual(exact({ kind: "ask", about: "surf" }));
    expect(heard("have all the guns got crews?", figures({ man_guns: 0.63, ask_guns_ready: 0.1 }, { question: 0.94 }))).toEqual(exact({ kind: "ask", about: "guns", crews: true }));
    expect(heard("I'd take it kindly if you'd tell me how you see things", figures({ ask_advice: 0.64, make_of: 0.24 }, { question: 0.82, offTopic: 0.83 }))).toEqual(exact({ kind: "ask", about: "advice" }));
  });
});
