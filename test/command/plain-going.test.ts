/** Going to a thing, in a landsman's words, and "the buoy" when there is only one in sight (learning-the-ropes.md): a newcomer has no other name for it. */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { landsmanPlace } from "../../src/command/landsman.ts";
import { entryAt } from "../../src/orders/channel-entry.ts";
import { contextFor } from "../../src/command/context.ts";
import { createObject } from "../../src/objects/objects.ts";
import { seaOf } from "../../src/learn/sea.ts";

const world = (more = false) => seaOf({ seed: 1, heading: 90, wind: 0, kn: 12, objects: [
  createObject("can", { id: "red", name: "the red buoy", x: 1500, y: -500 }), createObject("mark-boat", { id: "boat", name: "the mark boat", x: 1500, y: 500, aliases: ["boat"] }),
  ...(more ? [createObject("can", { id: "2", name: "No. 2", x: 900, y: 500 })] : []),
] });
const read = (line: string, more = false) => { const r = interpretOffline(line, contextFor(world(more))).reply; return r.kind === "directive" ? r.directive.intent : r; };

describe("going to what he can see", () => {
  for (const line of ["go to the red buoy", "make for the buoy", "steer for the buoy", "sail to the buoy", "take us to the red buoy", "head to the buoy", "get to the buoy", "turn toward the buoy", "point her at the buoy", "aim for the buoy", "set sail for the red buoy", "Go to the buoy."])
    it(line, () => expect(read(line)).toEqual({ kind: "make-for", target: "red" }));
  it("with two buoys in sight he is asked which", () => expect(read("make for the buoy", true)).not.toHaveProperty("target"));
  it("and quarters are no mark", () => expect(read("go to quarters")).not.toHaveProperty("target"));
});

/** The first words that a newcomer has, with no service to read them (learning-the-ropes.md). */
describe("a newcomer's words", () => {
  const rows: [string, object][] = [
    ["sail north", { kind: "steer", course: { kind: "absolute", deg: 0 } }], ["go south east", { kind: "steer", course: { kind: "absolute", deg: 135 } }], ["sail to the west", { kind: "steer", course: { kind: "absolute", deg: 270 } }],
    ["hoist the sails", { kind: "shift-sail", by: "more" }], ["get moving", { kind: "under-way" }], ["resume course", { kind: "under-way" }], ["start sailing", { kind: "under-way" }],
    ["fire the cannons", { kind: "fire", how: "as-they-bear" }], ["fire the guns", { kind: "fire", how: "as-they-bear" }],
    ["where am I?", { kind: "ask", about: "position" }], ["what can I do?", { kind: "ask", about: "task" }], ["help me", { kind: "ask", about: "task" }], ["I'm lost", { kind: "ask", about: "task" }],
  ];
  for (const [line, intent] of rows) it(line, () => expect(read(line)).toEqual(intent));
  it("shoot at a thing", () => expect(read("shoot at the red buoy")).toMatchObject({ kind: "fire", target: "red" }));
  it("the chart and the map are below", () => { for (const l of ["open the chart", "look at the map", "show me the chart"]) expect(landsmanPlace(l)?.to, l).toBe("below"); });
  it("a waypoint so far from a buoy, which the chart has in ink", () => {
    expect(read("mark a waypoint a mile south of the red buoy")).toMatchObject({ kind: "waypoint", what: "mark", at: { kind: "bearing", place: "red", bearing: 0, nm: 1 } });
    const w = world(), at = entryAt(w, { kind: "bearing", place: "red", bearing: 0, nm: 1 })!;
    expect([Math.round(at.x), Math.round(at.y)]).toEqual([1500, -500 - 1852]);
  });
});

/** One who sails, or has read of it, or commands ships in other games. */
describe("other people's words for it", () => {
  const same = (lines: string[], order: string) => { for (const l of lines) it(`${l}: ${order}`, () => { const want = read(order); expect(want, order).toHaveProperty("kind"); expect((want as { kind: string }).kind).not.toBe("no-order"); expect(read(l)).toEqual(want); }); };
  same(["lay her close hauled on the starboard tack"], "full and by on the starboard tack");
  same(["sail close hauled", "haul our wind", "haul to the wind", "point as high as you can", "head up as high as she'll go"], "full and by");
  same(["prepare to tack", "helms alee", "lee ho"], "tack");
  same(["gybe", "jibe"], "wear");
  same(["tack towards the red buoy", "beat up to the red buoy", "plot a course to the red buoy", "lay in a course for the red buoy"], "make for the red buoy");
  same(["reef the main"], "take in a reef");
  same(["douse the topgallants", "strike the topgallants"], "take in the topgallants");
  same(["stop next to the mark boat", "stop alongside the mark boat", "stop at the mark boat", "bring her up beside the mark boat", "stop near the mark boat"], "bring to by the mark boat");
  same(["come left to 090", "turn to 90", "make your heading 90", "change course to 090"], "steer 90");
  same(["all ahead full"], "make more sail");
  same(["ahead slow"], "take in sail");
  same(["pass the red buoy to starboard", "pass the red buoy on our right", "keep the red buoy to starboard"], "leave the red buoy to starboard");
  same(["battle stations", "general quarters", "man the guns", "prepare for battle"], "beat to quarters");
  same(["roll out the guns", "open the gunports"], "run out the guns");
  same(["where's the wind?", "wind speed", "what's the wind doing?"], "how is the wind");
  same(["how far to the red buoy?", "how long to the red buoy?"], "how far is the red buoy");
  same(["go around the red buoy", "sail round the red buoy"], "round the red buoy");
  same(["make it go faster", "set more sails"], "make more sail");
  same(["wait here", "stay here"], "heave to");
  it("a point of sail is asked about", () => { for (const l of ["beam reach", "run before the wind", "bear away onto a broad reach"]) expect(read(l), l).toMatchObject({ kind: "clarify", verb: "steer" }); });
});
