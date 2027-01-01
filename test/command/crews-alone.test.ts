/**
 * The boats sent with their crews alone, in the many ways a captain says it (the boats played by a newcomer, 2026-12-30): who is left in the ship may stand anywhere in the order, both boats
 * may be named in one breath, and to go in to meet our friends is to go without the four, who go to be met.
 */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { bothOut, at } from "../support/pool.ts";

const ctx = contextFor(bothOut(at(15, 45)).w);
const read = (line: string): unknown[] => {
  const r = interpretOffline(line, ctx).reply, out: unknown[] = [];
  if (r.kind === "directive") for (let d: typeof r.directive | undefined = r.directive; d; d = d.then) { const { named: _, ...order } = d.intent as { named?: true }; out.push(order); } // named or not: test/orders/named-boat.test.ts
  return out;
};
const words = (line: string) => JSON.stringify(read(line));
const alone = (boat: string) => ({ kind: "take-off", boat, party: "soldiers", without: true });

describe("with their crews alone", () => {
  it.each([
    "send the cutter and the jolly boat in with nobody but their crews", "send both boats in, but keep our guests here", "send both boats in now without the count", "send both boats ashore, the passengers stay here",
    "send the boats in empty", "both boats to the beach, crews only", "send in the boats with the crews alone", "pull in to the cove with both boats, crews only", "take both boats in and leave the four aboard",
    "fetch the soldiers with both boats, but leave the four aboard", "send both boats to meet our friends", "launch both boats for the beach without the passengers", "leave the french here and send both boats in",
  ])("both boats: %s", (line) => {
    const said = words(line);
    expect(said).toContain(JSON.stringify(alone("first-cutter"))); expect(said).toContain(JSON.stringify(alone("jolly-boat")));
  });
  it.each([
    "take the cutter to the beach with just the crew and wait for the frenchmen", "leave the french aboard and send the cutter", "the cutter is to go in without passengers", "shove off without them",
    "cutter away, without the count", "send the cutter in empty", "send Mr Lisle in to meet our friends", "send the cutter to look for our friends", "send the cutter in to see if our friends are there",
    "have the cutter make contact with the royalists", "send the cutter in alone", "send the cutter without anybody but her crew",
  ])("the cutter: %s", (line) => { expect(read(line)).toEqual([alone("first-cutter")]); });
  it.each(["send the jolly boat in to find our friends", "send the jolly boat to the cove, nobody but the crew"])("the jolly boat: %s", (line) => { expect(read(line)).toEqual([alone("jolly-boat")]); });

  it.each(["don't send the cutter without the passengers", "send the passengers in without the count", "send the cutter in with the passengers and the jolly boat empty", "man the cutter without the passengers", "sail without the cutter", "why did the cutter go in empty?"])("not that: %s", (line) => {
    expect(words(line)).not.toContain('"without":true');
  });
});

describe("the launch with the others (T289)", () => {
  const boats = (line: string) => read(line).map((x) => (x as { kind: string; boat: string }).kind === "take-off" ? (x as { boat: string }).boat : JSON.stringify(x));
  it.each(["send all the boats for the soldiers", "send every boat for the soldiers", "send all three boats in to fetch the soldiers", "bring off the soldiers with all the boats", "send all the boats in without the passengers",
    "send the launch, the cutter and the jolly boat for the soldiers"])("all three: %s", (line) => { expect(boats(line)).toEqual(["first-cutter", "jolly-boat", "launch"]); });
  it.each(["send both boats for the soldiers", "send both boats in without the passengers"])("both are the two smaller: %s", (line) => { expect(boats(line)).toEqual(["first-cutter", "jolly-boat"]); });
  it.each(["send the launch for the soldiers", "use the launch for the soldiers", "send the launch in for the soldiers", "send the launch in to wait for the soldiers"])("the launch alone: %s", (line) => { expect(boats(line)).toEqual(["launch"]); });
  it.each(["launch the boats", "launch the cutter"])("and to launch a boat is to put her in the water: %s", (line) => { expect(words(line)).not.toMatch(/take-off|"launch"/); });
});

describe("sent to wait, and sent for the soldiers", () => {
  it.each([["send the cutter to the cove and have her lie off till the soldiers come down", "first-cutter"], ["row the jolly boat to the cove and have her wait there", "jolly-boat"], ["send the cutter in and let her wait for the soldiers", "first-cutter"]])("%s", (line, boat) => {
    expect(read(line)).toEqual([expect.objectContaining({ kind: "take-off", boat })]);
  });
  it.each(["fetch the soldiers with both boats", "bring off the soldiers in both boats", "use both boats to fetch the soldiers"])("%s", (line) => {
    expect(read(line)).toEqual([expect.objectContaining({ kind: "take-off", boat: "first-cutter" }), expect.objectContaining({ kind: "take-off", boat: "jolly-boat" })]);
  });
  it("in the cutter is into the shore's hands, and into the cutter is down into her", () => {
    expect(read("send the passengers in the cutter")).toEqual([expect.objectContaining({ kind: "land", boat: "first-cutter" })]);
    expect(read("send the passengers into the cutter")).toEqual([expect.objectContaining({ kind: "embark", boat: "first-cutter" })]);
  });
  it.each(["send them both in again", "launch both boats for the beach", "send both of them back in"])("the two of them, bare: %s", (line) => {
    expect(read(line)).toEqual([expect.objectContaining({ boat: "first-cutter" }), expect.objectContaining({ boat: "jolly-boat" })]);
  });
  it("which boat does what, in a breath", () => {
    expect(read("have the cutter take the four and the jolly boat the soldiers")).toEqual([expect.objectContaining({ kind: "land", boat: "first-cutter" }), expect.objectContaining({ kind: "take-off", boat: "jolly-boat" })]);
  });
  it.each(["put the passengers in the cutter when she comes back", "put them back in the cutter", "actually, put the four in the cutter"])("down into her: %s", (line) => {
    expect(read(line)).toEqual([expect.objectContaining({ kind: "embark", boat: "first-cutter" })]);
  });
  it.each([["send the jolly boat in instead", "jolly-boat"], ["actually, send the cutter in", "first-cutter"], ["send the cutter in anyway", "first-cutter"]])("changed his mind: %s", (line, boat) => {
    expect(read(line)).toEqual([expect.objectContaining({ boat })]);
  });
  it.each(["why are they waiting there?", "have they found anybody?", "how many have we got?"])("asked: %s", (line) => { expect(read(line)).toEqual([expect.objectContaining({ kind: "ask" })]); });
});
