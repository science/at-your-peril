/**
 * Orders misread in mission 2's levels (docs/review/misread-orders.md, 2026-12-28): some 3,200 lines that a player who knows little of the sea
 * would type, put through the offline parser. Those read as something else than they say come first: the captain was answered as though obeyed.
 * Each line here is held to mean what a line of the lexicon's own means.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { contextFor, type ParseContext } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { beginRaid } from "../../src/orders/raid-ashore.ts";
import type { World } from "../../src/orders/world.ts";
import { offErquyPoint, RAID_COVE } from "../orders/battery-support.ts";
import { keptWorld } from "../support/kept.ts";

const kept = (level: string) => keptWorld(() => SCENARIOS[level]!.create(1));
const landing = kept("landing"), pickup = kept("pickup-watched"), raid = kept("raid-night"), chase = kept("first-command"), fog = kept("thick-weather");
const pilots = keptWorld(() => pilotsLevel(1));

const away = (ctx: ParseContext, boat = "first-cutter"): ParseContext => ({ ...ctx, ours: { prizes: [], boats: [boat] } });
/** The moments of the mission, as the parser sees them. */
const AT: Record<string, () => ParseContext> = {
  "off the cove": () => contextFor(landing()),
  "the boat away": () => away(contextFor(landing())),
  "the four to be fetched": () => contextFor(pickup()),
  "off the pilot's bay": () => contextFor(pilots()),
  "in the pool": () => ({ ...contextFor(pilots()), service: "take-off", outward: true }),
  "in the pool, both boats away": () => ({ ...contextFor(pilots()), service: "take-off", outward: true, ours: { prizes: [], boats: ["first-cutter", "jolly-boat"] } }),
  "off the battery": () => contextFor(raid()),
  "the party ashore": () => ({ ...contextFor(raid()), raid: "ashore" }),
  "the convoy in sight": () => contextFor(chase()),
};
/** The orders a line is read as, or "unread", or the question asked. */
function reads(line: string, ctx: ParseContext): unknown {
  const r = interpretOffline(line, ctx);
  if (r.unresolved) return "unread";
  if (r.reply.kind !== "directive") return r.reply.kind === "clarify" ? r.reply.question : r.reply.kind;
  const all: unknown[] = [];
  for (let d: typeof r.reply.directive | undefined = r.reply.directive; d; d = d.then) { const { named: _, ...order } = d.intent as { named?: true }; all.push(order); } // that a boat was named is no part of it: test/orders/named-boat.test.ts
  return all;
}
/** The moment, the line in plain words, and the line of the lexicon's own that it means; "" where it is better unread. */
type Meant = [moment: string, line: string, means: string];
const each = (moment: string, rows: Record<string, string[]>): Meant[] => Object.entries(rows).flatMap(([means, lines]) => lines.map((l): Meant => [moment, l, means]));
const held = (moment: string, line: string, means: string) => {
  const ctx = AT[moment]!(), read = reads(line, ctx);
  if (!means) return expect(read, line).toBe("unread");
  const meant = reads(means, ctx);
  expect(Array.isArray(meant), `${means} is an order`).toBe(true);
  expect(read, line).toEqual(meant);
};

describe("read as something else than they said", () => {
  it.each([
    ...each("off the cove", {
      "land the passengers": ["send the agents ashore", "send in the people", "land the passengers now", "land the passengers and come back"],
      "stand out": ["leave the bay", "head for the open sea", "stand off", "run out", "leave without them"],
      "stand in": ["run in"],
      "show a light": ["light the lantern", "answer the signal", "repeat the signal"],
      "man the pumps": ["pump out the water", "pump the water out"],
      "": ["leave them", "leave the boat", "leave her there", "leave the anchor"],
    }),
    ...each("the boat away", {
      "recall the cutter": ["send the cutter home", "tell the cutter to go home", "call them off", "call the boat off", "bring her home", "bring her alongside", "recall the landing party", "return to the ship"],
      "hoist in the cutter": ["take the cutter in"],
      "where are the passengers": ["what are they doing"],
      "stand in": ["stand in to meet the boat"],
    }),
    ...each("the four to be fetched", { "fetch them": ["send them in", "load them into the boat", "bring the men in"] }),
    // Typed by a newcomer on the whole mission's play, and not understood (docs/review/mission-2-night-of-the-28th.md).
    ...each("off the pilot's bay", {
      "is there enough water on the bar": ["how long till there is water on the bar?", "how long until the tide serves?", "when does the tide serve?", "how long before there's enough water over the bar?"],
      "are we on the line": ["which are the marks?", "Renouf, which are the marks?", "how are the marks?"],
      "are we aground": ["why are we aground?", "what is holding her?", "what are we stuck on?"],
      "what would you advise": ["how do we get in?", "how do I take her in?"],
    }),
    ...each("off the pilot's bay", { "ask the pilot": ["where is the pilot"], "is there enough water on the bar": ["can we get out tonight"] }),
    ...each("off the battery", {
      "storm the battery": ["send the men in", "send the marines ashore", "send them in now", "land them", "land everyone", "send the boats in", "send the marines to the battery", "send the men to take the battery", "send the cutter in"],
      "land the party at the cove to take the battery": ["land them at the cove", "land the marines at the cove", "send the cutter to the cove"],
      "": ["is the battery manned", "is the battery firing at us"],
    }),
    ...each("the party ashore", {
      "recall the party": ["fall back", "bring them off", "take the men off", "pick up the party", "get everyone off", "send the boat for them", "send the cutter to bring them off"],
      "how is the party": ["is the battery taken", "is the battery ours"],
      "": ["send the cutter in", "leave them there"],
    }),
  ])("%s: '%s' is '%s'", held);

  it("the cutter still aboard is taken in to the shore, not hoisted in", () => {
    expect(reads("take the cutter in", AT["off the cove"]!())).toEqual(reads("send the cutter in", AT["off the cove"]!()));
  });

  it.each(["port", "steer to port", "go to port", "bring her to port", "hard to port", "come to port"])("'%s' is a turn, and how far is asked: she was stood out to sea", (line) => {
    expect(reads(line, AT["off the cove"]!())).toBe("How far to port, sir?");
  });

  it.each(["will we get off", "can we get off", "shall we get off"])("'%s' asks when she will float, and not of the surf", (line) => {
    expect(reads(line, AT["in the pool"]!())).toEqual([{ kind: "ask", about: "float" }]);
  });

  it("her fresh water still goes by its name", () => {
    expect(reads("pump out the fresh water", AT["in the pool"]!())).toEqual(reads("start the water", AT["in the pool"]!()));
  });

  it("on a night when the lights speak to the boat, one light calls her off still", () => {
    expect(reads("call the boat off", { ...AT["the boat away"]!(), boatLights: true })).toEqual([{ kind: "show-light", count: 1 }]);
  });

  it("the light on the bar is no way to the cove once the passengers are landed", () => {
    const ctx = { ...AT["in the pool"]!(), ours: { prizes: [], boats: ["jolly-boat"] } };
    expect(reads("steer for the light", ctx)).toEqual([{ kind: "stand-out" }]);
  });

  it("a party told to come back is not called back before it has landed", () => {
    expect(reads("send the cutter in and bring her back", AT["off the cove"]!())).toEqual(reads("send the cutter in", AT["off the cove"]!()));
  });

  it("the battery on the point is the gun there, and not the one on the cape", () => {
    const at = (line: string) => execute(createSession(raid(), { scenario: "raid-night", seed: 1, autoPause: "off" }), line).join("\n");
    expect(at("storm the battery on the point")).toMatch(/To take the gun on the point/);
    expect(at("storm the gun on the point")).toMatch(/To take the gun on the point/);
    expect(at("storm the battery")).toMatch(/To take the battery on the cape/);
  });

  it("a landing or a raid begun is the order, and no exercise on a board", () => {
    const at = (w: World, level: string, line: string) => execute(createSession(w, { scenario: level, seed: 1, autoPause: "off" }), line).join("\n");
    expect(at(landing(), "landing", "begin the landing")).toBe(at(landing(), "landing", "land the passengers"));
    expect(at(raid(), "raid-night", "begin the raid")).toBe(at(raid(), "raid-night", "storm the battery"));
  });

  it("a ship hidden in the fog since the start is not named", () => {
    const s = createSession(fog(), { scenario: "thick-weather", seed: 1, autoPause: "off" });
    for (const line of ["what is that ship", "who is she"]) expect(execute(s, line).join("\n")).toMatch(/Nothing in sight/);
  });

  it("the parser knows a party that is away", () => {
    const w: World = offErquyPoint();
    expect(contextFor(w).raid).toBeUndefined();
    beginRaid(w, { battery: "battery", leader: "first-lieutenant", men: 30, marines: 0, boats: ["first-cutter"], place: RAID_COVE.id, work: "spike" });
    expect(contextFor(w).raid).toBe("ashore");
  });
});

describe("not read, and an order there is for them", () => {
  it.each([
    ...each("off the cove", {
      "send the cutter in": ["send a boat", "send it ashore", "send out the boat", "send the cutter out", "send her back in", "send mr lisle"],
      "send the jolly boat in": ["send the small boat in"],
      "hoist out the cutter": ["get the boat out", "put her in the water", "lower away", "launch the boats"],
      "away the cutter": ["get the boat away", "boat away"],
      "land the passengers": ["land", "land now", "take them to the beach", "drop them off", "let them go", "send them all ashore", "start the landing"],
      "leave it for tonight": ["call off the landing", "give up for tonight", "abort"],
      "darken ship": ["kill the lights", "cover the lights", "go dark", "put that light out"],
      "show lights": ["turn the lights back on"],
      "show a light": ["flash a light", "signal the shore", "give them the signal", "hang out a lantern"],
      "show 2 lights": ["flash twice"],
      "stand in": ["take us in a bit", "go back in", "a little closer"],
      "stand out": ["back off", "pull out", "out to sea"],
      "lie a mile off the cove": ["lie a mile off", "anchor a mile off"],
      "heave to": ["keep her here", "stop the ship here", "stay here"],
      "let go the anchor": ["put down the anchor", "throw the anchor over", "let the anchor go"],
      "prepare the anchors": ["get ready to anchor"],
      "what can you see": ["is there anyone on the beach", "is the coast clear"],
      "send the glass aloft": ["send a man up the mast"],
      "how far is the cove": ["how close are we"],
      "take in sail": ["less sail", "too fast"],
    }),
    ...each("the boat away", {
      "recall the cutter": ["call them back", "bring the cutter in", "get the boat out of there", "tell mr lisle to come back", "come back", "recall", "signal the recall", "recall the boats"],
      "hoist in the cutter": ["hoist the boat up", "get it aboard", "stow the boat", "hoist the boats in"],
      "where is the boat now": ["where is she", "is she back yet", "can you see the boat"],
      "where are the passengers": ["where are they", "did they make it", "what happened"],
    }),
    ...each("the four to be fetched", { "fetch them": ["go in for them", "rescue them", "send a boat for them", "bring our people back", "take them aboard"] }),
    ...each("off the pilot's bay", {
      "take her in": ["take her in by the marks", "cross the bar", "go up the channel", "let the pilot take her in", "pilot, take her in", "stay on the line"],
      "are we on the line": ["are we on the marks", "how far off the line are we", "where are the marks"],
      "is there enough water on the bar": ["can we cross the bar", "when can we go in"],
      "when must we weigh": ["when must we leave"],
      "where does the bar lie": ["where is the bar", "where is the bar located", "Renouf, where is the bar located?", "pilot, where is the bar located?"],
      "take a bearing of the spire": ["where is the spire"],
      "make for the entry": ["go to the entrance"],
      "take a sounding": ["check the depth", "sound"],
      "how deep is it": ["how deep", "depth"],
      "when is high water": ["is the tide coming in"],
      "steady as she goes": ["hold this course", "keep her straight"],
      "5 degrees to larboard": ["a little to the left", "left a bit"],
      "5 degrees to starboard": ["steer a little to starboard", "right a bit"],
    }),
    ...each("in the pool", {
      "fetch them": ["get the rest", "one more trip", "bring them all off", "start loading"],
      "how many are left": ["how many more", "is that everyone", "how is it going"],
      "stand out": ["go out by the channel", "time to go", "run for it", "follow the jolly boat"],
      "turn her head out": ["turn her to face out", "point her out to sea"],
      "out sweeps": ["use the oars"],
      "weigh anchor": ["pull up the anchor", "raise the anchor", "anchors aweigh"],
      "heave short": ["get ready to leave"],
      "let go the small bower": ["drop another anchor"],
      "give her more cable": ["let out more rope"],
      "lay out an anchor astern": ["put out an anchor astern"],
      "lay out an anchor": ["take an anchor out in the boat"],
      "start the water": ["dump the water overboard"],
      "heave the guns overboard": ["get rid of the guns"],
      "are we aground": ["we're stuck", "is she off yet", "why have we stopped"],
      "when will she float": ["will the tide lift us"],
      "is she making water": ["are we leaking"],
    }),
    ...each("off the battery", {
      "storm the battery": ["attack the battery", "take the fort", "spike the guns", "start the raid", "where can we land"],
      "land the party to destroy the battery": ["blow up the battery", "destroy the guns"],
      "storm the battery on point": ["take the gun on the point"],
    }),
    ...each("the party ashore", {
      "recall the party": ["call off the attack", "withdraw", "retreat", "tell them to come back", "sound the recall"],
      "how is the party": ["how goes the raid", "have they taken the battery", "where are the men", "any news", "what was that firing", "where is the boat", "is the boat back"],
      "wait for the boat": ["wait for the party"],
    }),
  ])("%s: '%s' is '%s'", held);

  it("the boats together are an order to each that is meant", () => {
    const ctx = AT["in the pool, both boats away"]!(), pool = AT["in the pool"]!();
    expect(reads("recall both boats", ctx)).toEqual([...reads("recall the cutter", ctx) as [], ...reads("recall the jolly boat", ctx) as []]);
    expect(reads("get the boats aboard", ctx)).toEqual(reads("recall both boats", ctx));
    expect(reads("send the boats for the rest", pool)).toEqual([...reads("send the cutter for them", pool) as [], ...reads("send the jolly boat for them", pool) as []]);
  });
});

describe("what must not be taken for more than it says", () => {
  it.each([
    ["the boat away", "tell the cutter to go in again", "recall"], ["off the cove", "get mr ashby back", "trim-sail"], ["off the cove", "forget it", "another-night"],
    ["the party ashore", "stop them", "withdraw"], ["the party ashore", "signal the men", "withdraw"], ["off the cove", "turn back", "boat"],
  ])("%s: '%s' is no %s", (moment, line, not) => expect(JSON.stringify(reads(line, AT[moment]!()))).not.toContain(`"${not}"`));

  it.each(["take the brig", "attack her", "send the cutter in", "bring her home", "leave her", "run out", "run in", "fall back", "stand off", "call it off"])("with a convoy in sight '%s' is as it was, and none of the coast's words", (line) => {
    const read = JSON.stringify(reads(line, AT["the convoy in sight"]!()));
    expect(read).not.toMatch(/"(?:land|take-off|storm|withdraw|stand-in|another-night|show-light)"/);
  });
});
