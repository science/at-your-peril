/**
 * An order of several parts joined by "then": each is done when the one before it is, and one that is not taken up is said (the pilot's pool, 2026-12-30: "weigh, then pull her ahead, then let
 * go the anchor", in one line, let go the anchor that was still down and lost it).
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { inPool, say } from "../support/pool.ts";

/** Half a minute at a time, and what is asked on the way answered: yes where `yes` has the kind of question, else no. */
function run(s: Session, w: World, minutes: number, done: () => boolean = () => false, yes: string[] = []): string {
  let said = "";
  for (let i = 0; i < minutes * 2 && !done(); i++) { said += `\n${say(s, "wait 0.5")}`; const q = w.officers.inquiry; if (q) said += `\n${say(s, yes.includes(q.kind) ? "yes" : "no")}`; }
  return said;
}
/** At sea, close-hauled under her topsails with way on. */
const sea = (): { s: Session; w: World } => { const w = SCENARIOS.demo!.create(1), s = createSession(w, { scenario: "demo", seed: 1, autoPause: "off" }); say(s, "fill away"); run(s, w, 5); return { s, w }; };
const drop = (w: World) => ours(w).anchors!.find((a) => a.where === "down")?.at;

describe("each part of an order when the one before it is done", () => {
  it.each(["weigh, then pull her ahead a hundred yards, then let go the anchor", "weigh anchor and then pull her ahead 100 yards, and then drop the anchor"])("%s: she is anchored again farther on", (line) => {
    const { s, w } = inPool(), from = { ...drop(w)! }, first = say(s, line);
    expect(first).not.toMatch(/down already|not up yet/);
    expect(first).toMatch(/When that's done, sir: pull her ahead (?:a hundred|100) yards, then (?:let go|drop) the anchor\./);
    const said = run(s, w, 25, () => !w.inTurn && !!ours(w).crew.moored, ["row-her"]);
    expect(said).not.toMatch(/down already|not gone on/);
    expect(ours(w).crew.moored).toBeTruthy();
    const to = drop(w)!, yards = Math.hypot(to.x - from.x, to.y - from.y) / 0.9144;
    expect(yards).toBeGreaterThan(50); expect(yards).toBeLessThan(260);
  });
  it.each([["yes", 100], ["a hundred and fifty yards", 150], ["150", 150]] as const)("no distance said: he asks how far, and %s is the answer for the whole line", (answer, yards) => {
    const { s, w } = inPool(), line = "weigh, then pull her ahead, then let go the anchor";
    expect(say(s, line)).toMatch(/How far ahead, sir\? A hundred yards\?/); expect(w.inTurn).toBeUndefined();
    expect(say(s, answer)).toMatch(/When that's done, sir: .*then let go the anchor\./);
    const run = w.inTurn!.rest.intent; expect(run.kind).toBe("keep-on");
    expect(w.inTurn!.rest.then!.intent).toMatchObject({ kind: "anchor", what: "let-go" });
    expect((run as { distanceNm: number }).distanceNm * 1852 / 0.9144).toBeCloseTo(yards, 0);
  });
  it("a boat between two orders for the ship: she is hove to, then the boat, then the course", () => {
    const { s, w } = sea(), first = say(s, "heave to, then hoist out the cutter, then steer north");
    expect(first).toMatch(/When that's done, sir: hoist out the cutter, then steer north\./);
    expect(ours(w).boats.work).toBeNull();
    run(s, w, 12, () => !!ours(w).boats.work); expect(ours(w).order).toBeNull(); expect(ours(w).crew.manoeuvre?.kind).toBe("heave-to");
    run(s, w, 15, () => ours(w).order?.spec.kind === "steer" || ours(w).order?.spec.kind === "under-way");
    expect(ours(w).boats.boats["first-cutter"]!.stage).toBe("afloat"); expect(w.inTurn).toBeUndefined();
  });
  it("orders for the ship alone are done in turn, as they were", () => {
    const { s, w } = sea(); const said = say(s, "tack, then steer east-south-east, then heave to") + run(s, w, 30, () => ours(w).crew.manoeuvre?.kind === "heave-to" && !ours(w).order);
    expect(said).toMatch(/Now steer ESE\..*Now heave to\./s); expect(said).toMatch(/Hove to, sir/);
  });
  it("the mizzen topsail backed, the boat put in the water, and then she fills", () => {
    const { s, w } = sea();
    const first = say(s, "back the mizzen topsail, drop the jolly boat, then fill and stand on");
    expect(first).not.toMatch(/don't understand/);
    expect(ours(w).boats.work?.boat).toBe("jolly-boat"); expect(first).toMatch(/When that's done, sir: fill and stand on\./);
    if (w.officers.inquiry) say(s, "yes"); // the master would heave to, to lower her
    run(s, w, 15, () => !w.inTurn);
    expect(ours(w).boats.boats["jolly-boat"]!.stage).toBe("afloat");
    expect(run(s, w, 4)).not.toMatch(/not gone on/);
  });
});

describe("a part that is not taken up is said", () => {
  it("the first belayed: the rest is not gone on to, and he says what it was", () => {
    const { s, w } = inPool(); say(s, "weigh, then pull her ahead a hundred yards, then let go the anchor"); say(s, "wait 0.5");
    const said = say(s, "belay the anchor") + run(s, w, 1);
    expect(said).toMatch(/not gone on to the rest of it, sir: pull her ahead a hundred yards, then let go the anchor\./); expect(w.inTurn).toBeUndefined();
  });
  it("another order for the helm takes its place", () => {
    const { s, w } = sea(); say(s, "tack, then hoist out the cutter"); say(s, "wait 0.5");
    expect(say(s, "steer south")).toMatch(/not gone on to the rest of it, sir: hoist out the cutter\./);
    run(s, w, 10); expect(ours(w).boats.boats["first-cutter"]!.stage).toBe("stowed");
  });
  it("orders shows what is to follow", () => {
    const { s } = sea(); say(s, "tack, then hoist out the cutter");
    expect(say(s, "orders")).toMatch(/To follow: hoist out the cutter/);
  });
});

describe("after a wait", () => {
  it("a deck order waits with the rest", () => {
    const w = SCENARIOS.landing!.create(1), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" });
    expect(w.sky?.dark).toBeFalsy();
    execute(s, "wait until dark, then hoist out the cutter");
    if (!w.sky?.dark) expect(ours(w).boats.boats["first-cutter"]!.stage).toBe("stowed");
    for (let i = 0; i < 12 && w.officers.inquiry; i++) execute(s, "no");
    expect(w.sky?.dark).toBe(true); expect(ours(w).boats.work?.boat ?? "afloat").toMatch(/first-cutter|afloat/);
  });
});
