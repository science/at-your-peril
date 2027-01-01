/**
 * The jolly boat or the launch done with her work, and nothing more ordered of her: at anchor she lies where she came in, manned, till the captain has an order for her (an independent player's three nights,
 * 2027-01-01: the launch was put on a painter a moment after "I've kept her alongside", and the jolly boat hoisted in untold, seven minutes before she was wanted at the bar).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { execute } from "../../src/cli/session.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { onBeach, soldiersOf } from "../../src/orders/ferry.ts";
import { AS_YOU_SEND, leaveWanted } from "../../src/orders/kergoat-leave.ts";
import type { World } from "../../src/orders/world.ts";
import { at, four, lightAnswered, sessionOf } from "../support/pool.ts";
import { JOLLY, LAUNCH, lies, menIn, nameOf, threeInTow, works } from "../support/three-in-tow.ts";

describe.each([JOLLY, LAUNCH])("the %s, back with her last load at anchor", (id) => {
  let w: World; const said: string[] = [], name = nameOf[id]!;
  const say = (l: string) => { const r = execute(sessionOf(w), l); said.push(...r); return r.join("\n"); };
  beforeAll(() => {
    w = threeInTow(); w.t = at(17, 40); lightAnswered(w);
    Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say(`send the ${name} for the soldiers`);
    for (let i = 0; i < 160 && !soldiersOf(w)!.ferried!.held; i++) { say("wait 0.5"); if (leaveWanted(w)) say(AS_YOU_SEND); }
  }, 300_000); // as long as a test may take
  it("is kept alongside, as he says she is", () => {
    expect(said.join("\n")).toMatch(/I've kept her alongside/); expect(menIn(w, id)).toBe(0); expect(onBeach(w)).toBeGreaterThan(0);
    expect(works(w, id)).toBe(false); expect(lies(w, id)).toBe(true);
    expect(say("where are the boats?")).toMatch(new RegExp(`The ${name}(?:'s| is) alongside`));
  });
  it("and lies there yet a quarter of an hour later", () => {
    for (let i = 0; i < 30; i++) say("wait 0.5");
    expect(boatVessel(w, id)).toBeTruthy(); expect(lies(w, id)).toBe(true);
  });
  it("and goes again by the words he gives for it", () => {
    const given = /\(([^()]*) sends her again\)/.exec(said.join("\n"))![1]!; say(given); say("wait 4"); expect(works(w, id)).toBe(true);
  });
});

describe("the jolly boat sent in, and then wanted at the bar with the lantern", () => {
  it("turns back before she is in to the beach, and he says what became of that trip", () => {
    const w = threeInTow(), s = sessionOf(w), said: string[] = [], say = (l: string) => said.push(...execute(s, l)); w.t = at(17, 50); lightAnswered(w);
    Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say("send the jolly boat for the soldiers"); say("wait 4"); say("send the jolly boat to the bar with a light");
    for (let i = 0; i < 40 && !["going", "lying"].includes(w.channel!.guide?.stage ?? ""); i++) say("wait 0.5");
    expect(w.channel!.guide?.stage).toMatch(/going|lying/); expect(said.join("\n")).toMatch(/The jolly boat turned back before she was in to the beach, sir, and brought nobody\. She's away to the bar with the lantern\./);
  });
});
