/**
 * The watch on vessels, what the captain is told (docs/design/the-watch-on-vessels.md, V3): an
 * order about a vessel is answered with the watch's figure for her, or with how long until there is
 * one; and the captain may ask the watch about a vessel at any time.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";

const hoy = () => createSession(SCENARIOS.hoy!.create(1), { autoPause: "off" });
/** Run the game to `t`, and return what was said on the way. */
const run = (s: Session, t: number) => {
  const said: string[] = [];
  while (s.clock.world.t < t) { runTo(s.clock, Math.min(t, s.clock.world.t + 10)); said.push(...tick(s, 0)); }
  return said;
};
/** Sail for the hoy as the user's session did, so that she slips; by ten minutes she has gathered her way. */
const underWay = (s: Session) => {
  execute(s, "set course 240");
  execute(s, "set topsails");
  run(s, 600);
};

describe("the reply to an order about a vessel", () => {
  it("names her figure, when the watch has it", () => {
    const s = hoy();
    underWay(s);
    expect(execute(s, "match speed with the hoy")).toEqual(["Master: Match the hoy's speed, aye aye, sir. I have the sails, sir. I make her four knots, steering W by N."]);
    // He has said it: no second telling a moment later.
    expect(run(s, 660).filter((l) => /I make the hoy/.test(l))).toEqual([]);
  });

  it("does not say the same figure again within two minutes; after that, or when it has changed, it does", () => {
    const s = hoy();
    underWay(s);
    execute(s, "match speed with the hoy");
    run(s, 630);
    expect(execute(s, "give us half a knot on her")).toEqual(["Master: Half a knot over the hoy's speed, aye aye, sir."]);
    run(s, 800);
    expect(execute(s, "match her speed")).toEqual(["Master: Match the hoy's speed, aye aye, sir. I make her four knots, steering W by N."]);
  });

  it("of a vessel lying still, says so", () => {
    const s = hoy();
    run(s, 90);
    expect(execute(s, "match speed with the hoy")).toEqual(["Master: Match the hoy's speed, aye aye, sir. I have the sails, sir. She is making next to no way."]);
  });

  it("with her course and speed in one order, the figure comes after both", () => {
    const s = hoy();
    underWay(s);
    expect(execute(s, "match course and speed with the hoy")).toEqual(["Master: Match the hoy's speed, aye aye, sir. And steer the hoy's course. I have the ship now, sir. I make her four knots, steering W by N."]);
  });

  it("before the watch has her figure, the order is taken and held, and he says how long; then he says her figure", () => {
    const s = hoy();
    run(s, 20);
    expect(execute(s, "match speed with the hoy")).toEqual(["Master: Match the hoy's speed, aye aye, sir. I have the sails, sir. I shall have her course and speed in half a minute."]);
    expect(ours(s.clock.world).crew.station).not.toBeNull(); // taken
    expect(run(s, 60)).toContain("[08:00] Master: The hoy is making next to no way, sir.");
  });
});

describe("the captain's question to the watch", () => {
  it("is answered with how she bears, how far off, and her course and speed", () => {
    const s = hoy();
    underWay(s);
    expect(execute(s, "what do you make of the hoy?")[0]).toMatch(/^Master: The hoy bears [NSEW][A-Za-z ]*, [a-z ]+, (half a cable|a cable|a cable and a half|[a-z -]+ cables|[a-z -]+ miles|[a-z -]+ yards) off, sir\. I make her four knots, steering W by N\.$/);
    for (const line of ["where is the hoy", "how does the hoy bear?", "what's the hoy doing", "how fast is she going", "what is her course and speed"])
      expect(execute(s, line)[0], line).toMatch(/^Master: The hoy bears .* off, sir\. I make her four knots, steering W by N\.$/);
  });

  it("before there is a figure, says how long", () => {
    const s = hoy();
    expect(execute(s, "what do you make of the hoy?")).toEqual(["Master: The hoy bears SW, right ahead, seven cables off, sir. I shall have her course and speed in a minute."]);
    run(s, 20);
    expect(execute(s, "what do you make of the hoy?")[0]).toMatch(/I shall have her course and speed in half a minute\.$/);
  });

  it("changes nothing: no order is given, and nothing the master is about is left off", () => {
    const s = hoy();
    underWay(s);
    execute(s, "match speed with the hoy");
    const station = ours(s.clock.world).crew.station;
    execute(s, "what do you make of her?");
    expect(ours(s.clock.world).crew.station).toBe(station);
  });

  it("is a question about a vessel only: a buoy or a word the game does not know goes to the parser as before", () => {
    const s = hoy();
    expect(execute(s, "what do you make of the weather?").join(" ")).not.toMatch(/bears/);
    expect(execute(s, "where is the cutter").join(" ")).not.toMatch(/bears/);
  });
});
