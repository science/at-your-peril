/**
 * The sloop has three boats, and whoever speaks of two of them names them (T305; the user, playing, 2026-12-31: "We now have three boats but in the dialog with the pilot and master I get
 * this 'You have settled that both boats are to be in the water before the friends show their light' which is wrong"). "Both boats" is still an order that he may give.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { boatsEach } from "../../src/command/plain-service.ts";
import { readyBoatsAnswer } from "../../src/cli/deck.ts";
import { contextFor } from "../../src/command/context.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { cloneWorld, ours } from "../../src/orders/world.ts";
import { lieOutsideWords } from "../../src/present/channel-words.ts";
import { thingLooked } from "../../src/present/wait-words.ts";
import { at, cutter, four, inPool, say } from "../support/pool.ts";

const TWO = "send the cutter and the jolly boat for the soldiers";
const met = (at0 = at(16, 45)) => { const p = inPool(at0); Object.assign(four(p.w), { where: "ashore", place: "cove", met: true }); soldiersOf(p.w)!.place = "cove"; return p; };

it("nothing that is said in the game speaks of both boats, or of the two boats", () => {
  const said: string[] = [];
  for (const dir of ["src/present", "src/orders", "src/exercise", "src/exercise/books"]) for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
    readFileSync(`${dir}/${f}`, "utf8").split("\n").forEach((l, i) => { if (!/^\s*(\*|\/\/|\/\*)/.test(l) && /["`][^"`]*\b(both|the two|two) boats\b/i.test(l.replace(/\s\/\/ .*$/, "").replace(/\/\*\*.*?\*\//g, "")) && !/some of them in two boats/.test(l)) said.push(`${dir}/${f}:${i + 1}`); });
  }
  expect(said).toEqual([]);
});

describe("the order that he puts to the captain", () => {
  it.each([["all aboard", []], ["the launch in the water", ["hoist out the launch", "wait 12"]], ["all in tow", ["tow all three boats", "wait 20"]], ["the two at it", ["send both boats for the soldiers", "wait 8"]]] as [string, string[]][])("is what both boats is, %s", (_n, first) => {
    const [a, b] = [TWO, "send both boats for the soldiers"].map((line) => { const { s } = met(); for (const f of first) say(s, f); return say(s, line); });
    expect(a).toBe(b); expect(a).toMatch(/jolly boat/);
  });
  it("all the boats made ready, by the words of the help, is the three", () => {
    expect(boatsEach("ready all boats", contextFor(inPool().w))).toEqual(["clear away the cutter", "clear away the jolly boat", "clear away the launch"]);
  });
});

describe("the officers at sea", () => {
  it("a yes to the boats ready before the light names them", () => { expect(readyBoatsAnswer(inPool().w).join()).toMatch(/^Hoist out the cutter and the jolly boat, aye aye, sir\. The .* first, .*they'll both lie ready alongside in/); });
  it("anchored outside, he says which go for the one load", () => {
    const { w } = inPool(at(16)); Object.assign(ours(w).ship, onTheLine(-2350, 0));
    expect(lieOutsideWords(w, { how: "there" } as never, false).lieutenant ?? "").toMatch(/the four in the cutter, and the jolly boat in with her, and one load of the soldiers back in the two of them/);
  });
  it("told to wait for the boats, he names the two that are away, and says all when it is the three", () => {
    const { s, w } = met(); say(s, "send both boats for the soldiers"); say(s, "wait 8");
    expect(thingLooked(w, "boats")).toMatch(/till the cutter and the jolly boat are back and done with the soldiers/);
    say(s, "send the launch for the soldiers"); expect(thingLooked(w, "boats")).toMatch(/till all the boats are back/);
  });
  it("sent before the light by one order, two are named and three are all", () => {
    const { s } = inPool(at(16, 15)); expect(say(s, "send both boats for the soldiers")).toMatch(/Are they to go all the same/);
    const three = inPool(at(16, 15)); say(three.s, "hoist out the cutter"); say(three.s, "wait 5"); say(three.s, "put the passengers in the cutter"); say(three.s, "wait 14"); expect(cutter(three.w)).toBeDefined();
    const both = { ...three.s, clock: { ...three.s.clock, world: cloneWorld(three.w) } } as typeof three.s;
    expect(say(both, "send both boats for the soldiers")).toMatch(/have them up out of her, and send the cutter and the jolly boat in without them\?/);
    expect(say(three.s, "send all the boats for the soldiers")).toMatch(/have them up out of her, and send all three boats in without them\?/);
  });
  it("the launch after the others says whose turn is before hers", () => { const { s } = met(); expect(say(s, "send all the boats for the soldiers")).toMatch(/The hands will have her out after the cutter, and she'll be away in/); });
});
