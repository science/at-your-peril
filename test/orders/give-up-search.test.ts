/**
 * The search given up (the user, 2027-01-01: "he should offer once"; docs/review/mission-1-newcomer.md, question 4): a captain who had lost the whole convoy searched an empty sea
 * for three hours. After an hour and a half with nothing seen the first lieutenant offers to go home, once. A no is kept until something has been sighted, and lost again.
 */
import { describe, expect, it } from "vitest";
import { knowTheFrenchIn } from "../support/briefed.ts";
import { alertsOf, createSession, execute } from "../../src/cli/session.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

/** Every one of them seen now, and then gone over the horizon. */
function seenAndLost(w: World): void {
  const us = ours(w);
  w.ships.slice(1).forEach((v, i) => Object.assign(v.ship, { x: us.ship.x + (10 + 3 * i) * CABLE, y: us.ship.y + 10 * CABLE }));
  keepKnown(w, us);
  for (const v of w.ships.slice(1)) v.ship.x += 90 * NAUTICAL_MILE;
  keepKnown(w, us);
}
function searching() {
  const w = knowTheFrenchIn(createFirstCommand(1)); seenAndLost(w);
  return { w, s: createSession(w, { autoPause: "off" }) };
}
/** So many seconds run, the clock put on by `skip` first; no said to everything else, and the offers to go home that were made, each answered so. */
function offers(s: ReturnType<typeof searching>["s"], skip: number, answer: "no" | null = "no", seconds = 120): string[] {
  const w = s.clock.world, made: string[] = [];
  w.t += skip;
  for (let i = 0; i < seconds * 2; i++) {
    stepWorld(w);
    const q = w.officers.inquiry;
    if (q?.kind !== "give-up-search") { if (q) execute(s, "no"); continue; }
    made.push(alertsOf(s).find((a) => a.kind === "question")!.text);
    if (answer === null) break;
    execute(s, answer);
  }
  return made;
}

describe("the offer to give up the search", () => {
  it("not for the first hour and a quarter; then once, with what is left undone and what it would mean, and its two buttons", () => {
    const { s } = searching();
    expect(offers(s, 600)).toEqual([]); expect(offers(s, 3600)).toEqual([]);
    const made = offers(s, 1000, null);
    expect(made).toHaveLength(1);
    expect(made[0]).toContain("Nothing has been seen of the convoy this hour and a half, sir. The Vigilante and the Furet have not struck. We should have nothing to show the Admiral for the day, and there's time yet to look for them. Shall we give up the search, and make for the rendezvous?");
    expect(alertsOf(s).find((a) => a.kind === "question")!.answers).toEqual(["yes", "no"]);
  });

  it("yes ends the day", () => {
    const { s, w } = searching(); offers(s, 5400, null);
    expect(execute(s, "yes").join("\n")).toContain("With none of them in sight, you make sail for the rendezvous off Ushant, and the day is done.");
    expect(w.convoy!.ended).toBe("made-port");
  });

  it("a no is kept for the day", () => {
    const { s } = searching();
    expect(offers(s, 5400)).toHaveLength(1);
    for (const skip of [600, 1800, 3600]) expect(offers(s, skip), String(skip)).toEqual([]);
  });

  it("so is a no to the same question when the captain's own order raised it", () => {
    const { s } = searching();
    expect(execute(s, "head to port").join("\n")).toMatch(/There's none of them in sight now, sir\..*Shall we give up the search, and make for the rendezvous\?/);
    execute(s, "no");
    expect(offers(s, 5400)).toEqual([]);
  });

  it("something sighted for a while and lost again: once more, and not before another hour and a half", () => {
    const { s, w } = searching(), us = ours(w), furet = w.ships.find((v) => v.id === "furet")!;
    expect(offers(s, 5400)).toHaveLength(1);
    for (let i = 0; i < 2 * 400; i++) { Object.assign(furet.ship, { x: us.ship.x + 15 * CABLE, y: us.ship.y + 15 * CABLE }); stepWorld(w); if (w.officers.inquiry) execute(s, "no"); }
    furet.ship.x += 90 * NAUTICAL_MILE;
    expect(offers(s, 3600)).toEqual([]);
    expect(offers(s, 1700)).toHaveLength(1);
  });

  it("with an escort beaten there is something to show for the day, and he says nothing of that", () => {
    const { s, w } = searching(), v = w.convoy!.vessels.find((x) => x.id === "vigilante")!;
    rulingsOf(w.ships.find((x) => x.id === "vigilante")!).beaten = { t: 0, why: "men" }; Object.assign(v, { state: "struck", struckAt: w.t - 7200 });
    const [said] = offers(s, 5400, null);
    expect(said).toContain("The Vigilante has struck, and nobody of ours is in her. The Furet has not struck. Shall we give up the search");
    expect(said).not.toContain("nothing to show");
  });

  it("his question where to look for them, left unanswered, does not keep it from being asked", () => {
    const { s, w } = searching(); w.t += 3600;
    for (let i = 0; i < 240 && w.officers.inquiry?.kind !== "convoy-lost"; i++) stepWorld(w);
    expect(w.officers.inquiry?.kind).toBe("convoy-lost"); w.t += 1800;
    for (let i = 0; i < 240 && w.officers.inquiry?.kind !== "give-up-search"; i++) stepWorld(w);
    expect(w.officers.inquiry?.kind).toBe("give-up-search"); expect(s.dayEnded).toBe(false);
  });

  it("not in the last half hour before the fog, nor before any of them has been seen", () => {
    const late = searching(); late.w.convoy!.endsAt = late.w.t + 6900;
    expect(offers(late.s, 5400)).toEqual([]);
    const w = createFirstCommand(1); for (const v of w.ships.slice(1)) v.ship.x += 90 * NAUTICAL_MILE;
    expect(offers(createSession(w, { autoPause: "off" }), 5400)).toEqual([]);
  });
});
