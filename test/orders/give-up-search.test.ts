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
import { searchOffer } from "../../src/orders/going-home.ts";
import { possess } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { has, quietScene, run, struckAt } from "./prize-scene.ts";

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

  /** One of them taken by our boat, the rest over the horizon; `before` is done first, as soon as the boat is in the water. */
  function prizeTaken(before: (w: World) => void = () => {}): { w: World; taken: number } {
    const w = quietScene(createFirstCommand(1));
    if (!hoistOut(w).ok) throw new Error("no cutter");
    run(w, 1200, has("BoatHoistedOut")); before(w);
    struckAt(w, "marie-jeanne", 0, 3 * CABLE); possess(w, "marie-jeanne");
    run(w, 1800, has("PrizeTaken", "marie-jeanne"));
    expect(w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state).toBe("taken");
    return { w, taken: w.t };
  }

  it("the only one of them ever seen is our prize: he counts from when she was taken, and never from nothing", () => {
    const { w, taken } = prizeTaken();
    expect(searchOffer(w)).toMatchObject({ due: taken + 5400, facts: { since: "3" } });
    w.officers.enabled = true;
    expect(offers(createSession(w, { autoPause: "off" }), 600)).toEqual([]);
    const made = offers(createSession(w, { autoPause: "off" }), 4700, null);
    expect(made).toHaveLength(1); expect(made[0]).toContain("Nothing has been seen of the convoy this hour and a half, sir.");
  });

  it("the others lost long before a prize was taken: from the taking of her, for she was of the convoy, and seen", () => {
    const { w, taken } = prizeTaken((x) => {
      const us = ours(x), furet = x.ships.find((v) => v.id === "furet")!;
      Object.assign(furet.ship, { x: us.ship.x + 15 * CABLE, y: us.ship.y + 15 * CABLE }); run(x, 120);
      furet.ship.x += 90 * NAUTICAL_MILE; run(x, 60); x.t += 3600;
      expect(us.known!.list.furet).toMatchObject({ deck: false, masthead: false });
    });
    expect(searchOffer(w)!.due).toBe(taken + 5400);
  });

  it("a prize put in a world with no word of when she was taken: from the day's start", () => {
    const w = createFirstCommand(1); seenAndLost(w); w.t = 600;
    for (const x of w.convoy!.vessels) if (x.id !== "marie-jeanne") delete ours(w).known!.list[x.id];
    w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state = "taken";
    expect(searchOffer(w)).toMatchObject({ due: 5400, facts: { since: "3" } });
  });
});
