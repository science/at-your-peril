/** Going to a thing, in a landsman's words, and "the buoy" when there is only one in sight (learning-the-ropes.md): a newcomer has no other name for it. */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { createObject } from "../../src/objects/objects.ts";
import { seaOf } from "../../src/learn/sea.ts";

const world = (more = false) => seaOf({ seed: 1, heading: 90, wind: 0, kn: 12, objects: [
  createObject("can", { id: "red", name: "the red buoy", x: 1500, y: -500 }), createObject("mark-boat", { id: "boat", name: "the mark boat", x: 1500, y: 500, aliases: ["boat"] }),
  ...(more ? [createObject("can", { id: "2", name: "No. 2", x: 900, y: 500 })] : []),
] });
const read = (line: string, more = false) => { const r = interpretOffline(line, contextFor(world(more))).reply; return r.kind === "directive" ? r.directive.intent : r; };

describe("going to what he can see", () => {
  for (const line of ["go to the red buoy", "make for the buoy", "steer for the buoy", "sail to the buoy", "take us to the red buoy", "head to the buoy", "get to the buoy", "Go to the buoy."])
    it(line, () => expect(read(line)).toEqual({ kind: "make-for", target: "red" }));
  it("with two buoys in sight he is asked which", () => expect(read("make for the buoy", true)).not.toHaveProperty("target"));
  it("and quarters are no mark", () => expect(read("go to quarters")).not.toHaveProperty("target"));
});
