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
    ["fire the cannons", { kind: "fire", how: "as-they-bear" }], ["fire!", { kind: "fire", how: "as-they-bear" }], ["fire the guns", { kind: "fire", how: "as-they-bear" }],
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
