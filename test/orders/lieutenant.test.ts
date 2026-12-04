/**
 * The first lieutenant notices threats to the objectives (docs/design/first-lieutenant.md): from
 * his own reckoning he sees danger minutes ahead and asks; the officer of the watch cries out at
 * close quarters whatever anyone has said.
 */
import { describe, expect, it } from "vitest";
import { createTrial } from "../../src/exercise/trials.ts";
import { createObject } from "../../src/objects/objects.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import type { GameEvent, World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

/** Running south before a moderate breeze, a buoy dead ahead `m` metres off, under a course the captain gave. */
function runningAt(m: number): World {
  const w = frigateAtSea({ preset: "all sail", heading: 180, windKn: 13, speedKn: 8 }); // the sail the master would carry
  issueOrder(w, { kind: "steer", heading: 180 });
  w.objects.push(createObject("can", { id: "7", name: "the Mewstone buoy", x: w.ship.x, y: w.ship.y - m }));
  return w;
}

/** Sail until the event comes (an `Inquiry` from the first lieutenant only). */
const until = (w: World, type: string, seconds = 900) => {
  const his = (e: GameEvent) => e.type === type && (type !== "Inquiry" || e.data?.role === "first-lieutenant");
  const ev: GameEvent[] = [];
  for (const end = w.t + seconds; w.t < end && !ev.some(his);) ev.push(...sail(w, 0.5));
  return { all: ev, hit: ev.find(his) };
};

describe("standing into danger", () => {
  it("a buoy dead ahead on the captain's course: the first lieutenant asks about three minutes out", () => {
    const w = runningAt(1600); // about seven minutes off
    const { hit } = until(w, "Inquiry");
    expect(hit?.data).toMatchObject({ role: "first-lieutenant", kind: "standing-into-danger" });
    const passAt = w.officers.lieutenant.reckoning!.closest[0]!.t; // as he reckons it
    expect(passAt - hit!.t).toBeGreaterThan(170);
    expect(passAt - hit!.t).toBeLessThanOrEqual(181);
    expect(hit!.significance).toBe(2);
    const words = describeEvent(hit!, w)!;
    expect(words).toMatch(/^First lieutenant: The Mewstone buoy is right ahead, sir, and closing\./);
    expect(words).toMatch(/Shall I alter course a point to (larboard|starboard)\?$/);
    expect(w.officers.inquiry?.proposal).toMatchObject({ kind: "steer" });
  });

  it("yes: she alters a point and passes clear, with no touch and no cry", () => {
    const w = runningAt(1600);
    until(w, "Inquiry");
    issueOrders(w, [answerInquiry(w, true)!]);
    const after = sail(w, 400);
    expect(after.some((e) => e.type === "ContactStarted")).toBe(false);
    expect(after.some((e) => e.type === "CloseQuarters")).toBe(false);
  });

  it("no: the officer of the watch cries out under a minute from it, at significance 3", () => {
    const w = runningAt(1600);
    until(w, "Inquiry");
    answerInquiry(w, false);
    const { all, hit } = until(w, "CloseQuarters");
    expect(all.some((e) => e.type === "Inquiry")).toBe(false); // nobody asks again
    expect(hit?.significance).toBe(3);
    expect(hit?.data).toMatchObject({ object: "7" });
    expect(Number(hit!.data!.inSeconds)).toBeLessThan(50);
    expect(describeEvent(hit!, w)).toMatch(/^The Mewstone buoy close aboard, right ahead, sir!/);
  });

  it("the next mark of a trial: he proposes the master take her round it on its proper side", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" }); // what the master would carry: he stays quiet
    // The captain cons her straight at No. 1, allowing for her leeway, twice as she closes it.
    const no1 = w.objects.find((o) => o.id === "1")!;
    const aim = () => {
      const drift = (Math.atan2(w.ship.v, w.ship.u) * 180) / Math.PI; // leeway, to starboard positive
      const bearing = (Math.atan2(no1.x - w.ship.x, no1.y - w.ship.y) * 180) / Math.PI;
      issueOrder(w, { kind: "steer", heading: (bearing - drift + 720) % 360 });
    };
    aim();
    sail(w, 120);
    aim();
    sail(w, 180);
    aim();
    const { hit } = until(w, "Inquiry", 900);
    expect(hit?.data).toMatchObject({ role: "first-lieutenant", kind: "standing-into-danger" });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "round", mark: "1", name: "No. 1", side: "starboard" });
    expect(describeEvent(hit!, w)).toMatch(/Shall I have the master take her round it, leaving it to starboard\?$/);
  });

  it("while the master is conning her round the course, he leaves the pilotage to him", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "sail-course" });
    const ev = sail(w, 1800, (types) => types.includes("Finished"));
    expect(ev.some((e) => e.type === "Finished")).toBe(true);
    expect(ev.filter((e) => (e.type === "Inquiry" && e.data?.role === "first-lieutenant") || e.type === "CloseQuarters")).toEqual([]);
  });
});

describe("his reckoning", () => {
  it("none with nothing in the sea to forecast against", () => {
    const w = frigateAtSea();
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 120);
    expect(w.officers.lieutenant.reckoning).toBeNull();
  });

  it("made when an order is given, kept while she sails as he reckoned, made again on a new order", () => {
    const w = runningAt(3000);
    sail(w, 1);
    const first = w.officers.lieutenant.reckoning!;
    expect(first.at).toBeLessThanOrEqual(1);
    sail(w, 30);
    expect(w.officers.lieutenant.reckoning!.at).toBe(first.at);
    issueOrder(w, { kind: "steer", heading: 190 });
    sail(w, 1);
    expect(w.officers.lieutenant.reckoning!.at).toBeGreaterThan(first.at);
  });
});
