/** Four plain questions of the rehearsal that nobody answered (docs/review/mission-2-rehearsal.md): at anchor or not, the morning, what is on the land, and whether there is light enough. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { alertsOf, createSession, execute, submit, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { ifLight } from "../../src/command/captain-said.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { layOffEntry } from "../../src/orders/channel-entry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
/** So far along the line (m), heading as given, under way or at her anchor. */
function put(along: number, t: number, heading = PILOTS_LINE, moored = false): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, 0), { heading, u: moored ? 0 : 2, v: 0, r: 0 }); w.t = t; delete w.reckoned; layOffEntry(w); delete w.channel!.planning;
  if (moored) {
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    Object.assign(tackleOf(me)[0]!, { where: "down", x: me.ship.x, y: me.ship.y, scope: 60, bitted: true, brokenOut: false });
    me.crew.moored = { x: me.ship.x, y: me.ship.y } as never;
  }
  return session(w);
}
const read = (line: string) => { const r = interpretOffline(line, contextFor(start())).reply; return r.kind === "directive" ? r.directive.intent : r.kind; };

describe("read", () => {
  it.each(["Are we at anchor or not?", "are we anchored, or not?"])("%s", (l) => expect(read(l)).toEqual({ kind: "ask", about: "anchor" }));
  it.each(["What becomes of us if we're still sat here at daybreak?", "What happens to us if we're still here in the morning?", "what if we are caught here at dawn?", "What happens if we're still in the pool when it gets light?"])("%s", (l) => expect(read(l)).toEqual({ kind: "ask", about: "hidden", of: "day" }));
  it.each([["What's that on the land, to the left?", "larboard"], ["What's that I can see over there on the land, to the left?", "larboard"], ["what is that thing on the hill to starboard?", "starboard"], ["what can we see on the shore?", undefined]])("%s", (l, side) =>
    expect(read(l!)).toEqual({ kind: "ask", about: "sight", of: "land", ...(side ? { side } : {}) }));
  it.each(["Is there still daylight enough for it?", "is there light enough?", "have we light enough to go in?", "is there enough daylight left?"])("%s", (l) => expect(read(l)).toEqual({ kind: "ask", about: "hour", of: "light" }));
  it("an order that hangs on the light, and on nothing else", () => {
    expect(ifLight("Is there still daylight enough? If so, in we go.")).toEqual({ ask: "Is there still daylight enough?", order: "in we go." });
    expect(ifLight("Is the anchor holding? If so, in we go.")).toBeNull();
  });
});

describe("answered", () => {
  it("at daybreak in the pool: the shore, the wood and the bar", () => {
    const said = say(put(0, at(18), PILOTS_LINE + 90, true), "What becomes of us if we're still sat here at daybreak?");
    expect(said).toMatch(/Day breaks about [a-z' ]+ in the morning, sir, and she'd lie in plain sight of the shore\./); expect(said).toMatch(/bar shuts at .*till the morning tide\. I'd have her out before it/);
  });
  it("the bar shut on her, when it opens", () => expect(say(put(0, at(20, 30), PILOTS_LINE + 90, true), "what happens to us if we're here in the morning?")).toMatch(/We needn't be, sir, if all goes well with her: there's water on the bar again about [a-z ']+ in the morning\. Day breaks about/));
  it("outside the sands: out to sea before then", () => { const said = say(put(-5000, at(18)), "what if we're still here at dawn?"); expect(said).toMatch(/no landing them by day|can't lie in that wood for another day/); expect(said).toMatch(/well out to sea before then/); });

  it("what is on the land: the marks on that side, named, and where they lie left to him; one that he has taken given with its bearing", () => {
    const s = put(-3000, at(15, 30), 150); const said = say(s, "What's that on the land, to the right?");
    expect(said).toMatch(/Of the pilot's marks, sir, you should have .* to starboard\. A glass will tell you which is which\. \(what does the .* bear\?\)/); expect(said).not.toMatch(/Nothing in sight/);
    expect(say(s, "what's that on the land to the left?")).toMatch(/Nothing upon the land to larboard|pilot's marks/);
    say(s, "what does the mill bear?"); expect(say(s, "what can we see on the land?")).toMatch(/the mill, bearing south[a-z ]* when you had it, sir\. And of the pilot's marks you should have .*ruined spire/);
  });
  it("in the dark, nothing", () => expect(say(put(0, at(20), PILOTS_LINE + 90, true), "what's that on the shore?")).toMatch(/too dark to make out anything upon the land/));

  it("light enough, and she goes in; too little, and she does not", () => {
    const s = put(-4000, at(15, 40)), said = say(s, "Is there still daylight enough for it? If so, in we go.");
    expect(said).toMatch(/Yes, sir\. The marks will show/); expect(ours(s.clock.world).order?.spec.kind).toBe("make-for");
    const late = put(-9000, at(16, 30)), no = say(late, "Is there still daylight enough for it? If so, in we go.");
    expect(no).toMatch(/No, sir\. The marks will be gone at .*, and we can't be at the entry before that\./); expect(ours(late.clock.world).order?.spec.kind).not.toBe("make-for");
    expect(say(put(-4000, at(17, 30)), "is there light enough?")).toMatch(/No, sir\. The light's gone, and the marks with it\./);
  });

  it("two questions of the water in one line, and their one answer once", () => {
    const said = say(put(-5000, at(15)), "is there enough water for us yet, and how long before it shuts us in?");
    expect(said).not.toMatch(/don't understand/); expect(said.match(/Not yet, Captain\. She'll have enough from/g)).toHaveLength(1);
  });
  it("and once in the game as it is played too, where a line may go on to Jev", async () => {
    const said = (await submit(put(-5000, at(15)), "is there enough water for us yet, and how long before it shuts us in?")).join("\n");
    expect(said.match(/Not yet, Captain\. She'll have enough from/g)).toHaveLength(1);
  });
  it("\"do as he says\", with an offer standing before him since a while ago: the first order of it", () => {
    const w = start(), s = session(w); w.levelOrders!.proposed = { words: levelStep(w)!.remind!, t: w.t - 600 };
    expect(alertsOf(s).find((a) => a.kind === "choice")?.answers).toEqual(["ask the master for help", "lay off the entry for me"]);
    expect(say(s, "do as he says, Mr Penhallow")).not.toMatch(/don't understand/);
  });
});
