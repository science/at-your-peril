/**
 * "Are any guns still with shot and powder on the larboard side?" (the user's UAT, 2026-12-10): the
 * question went unanswered ("You'd best ask that of the officer who keeps that reckoning, sir"). Now
 * the first lieutenant answers it: what each side's guns hold, one side if it is named, the powder
 * the gunner has left, and at the mark how many of the shot allowed have been fired.
 */
import { describe, expect, it } from "vitest";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { gunsInHand } from "../../src/present/guns-state.ts";

const mark = () => createSession(SCENARIOS["great-guns"]!.create(1), { autoPause: "off" });
const intentOf = (w: World, line: string) => {
  const r = interpretOffline(line, contextFor(w)).reply;
  return r.kind === "directive" ? r.directive.intent : r;
};
/** Each side's guns loaded or not, by side. */
function holding(w: World, starboard: boolean, larboard: boolean) {
  for (const [id, s] of Object.entries(gunsOf(ours(w)).state)) {
    const full = id.includes("starboard") ? starboard : larboard;
    s.loaded = full ? { shot: "round", blank: false, fresh: true } : null;
    s.busy = null;
  }
}

describe("asking what is in the guns", () => {
  it("is read by the lexicon, with a side if one is named, the lee or weather side as said", () => {
    const w = mark().clock.world;
    expect(intentOf(w, "are any guns still with shot and powder on the larboard side?")).toEqual({ kind: "ask", about: "guns", side: "larboard" });
    expect(intentOf(w, "Which guns are loaded?")).toEqual({ kind: "ask", about: "guns" });
    expect(intentOf(w, "are the starboard guns loaded?")).toEqual({ kind: "ask", about: "guns", side: "starboard" });
    expect(intentOf(w, "how many guns are still loaded on the port side?")).toEqual({ kind: "ask", about: "guns", side: "larboard" });
    expect(intentOf(w, "are the lee guns loaded?")).toEqual({ kind: "ask", about: "guns", side: "lee" });
    expect(intentOf(w, "how much powder have we left?")).toEqual({ kind: "ask", about: "guns" });
    expect(intentOf(w, "report the state of the guns")).toEqual({ kind: "ask", about: "guns" });
    // The pre-UAT playtest's (T19), when the guns fell silent for want of men.
    expect(intentOf(w, "why are the guns not firing?")).toEqual({ kind: "ask", about: "guns" });
    expect(intentOf(w, "how many guns can we work?")).toEqual({ kind: "ask", about: "guns" });
    expect(intentOf(w, "why are the larboard guns silent?")).toEqual({ kind: "ask", about: "guns", side: "larboard" });
  });

  it("is not read into orders to the guns, or other questions about them", () => {
    const w = mark().clock.world;
    expect(intentOf(w, "load the larboard guns")).toMatchObject({ kind: "load", side: "larboard" });
    expect(intentOf(w, "Mr Hale, have the guns loaded, if you please")).not.toMatchObject({ kind: "ask" });
    expect(intentOf(w, "tell the larboard guns to load")).not.toMatchObject({ kind: "ask" });
    for (const line of ["man the guns", "are the guns run out?", "are the guns loaded with grape?", "how many rounds have we fired at the cask?", "is the cask in range?"]) {
      expect(intentOf(w, line), line).not.toMatchObject({ kind: "ask", about: "guns" });
    }
  });

  it("is answered by the first lieutenant: the side asked of, the other side, the powder and the allowance at the mark", () => {
    const s = mark(), w = s.clock.world;
    holding(w, true, false);
    gunsOf(ours(w)).powder!.left = 0;
    expect(execute(s, "are any guns still with shot and powder on the larboard side?")).toEqual([
      "First lieutenant: None of the larboard guns has a round in it, sir; all twenty-two starboard guns have. Round shot, laid for her hull. Laid on the cask. The gunner has no more powder to serve.",
    ]);
  });

  it("names how many of a side are loaded, the powder left, and the shot fired at the mark of those allowed", () => {
    const s = mark(), w = s.clock.world;
    holding(w, true, true);
    const st = gunsOf(ours(w));
    for (const side of ["starboard", "larboard"]) for (const [, g] of Object.entries(st.state).filter(([id]) => id.includes(side)).slice(0, 3)) g.loaded = null;
    const ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("not a mark");
    Object.assign(ex.progress, { started: true, startT: 0, fired: 30 });
    st.powder!.left = 25;
    const [line] = execute(s, "which guns are loaded?");
    const count = (side: string) => Object.entries(st.state).filter(([id, g]) => id.includes(side) && g.loaded).length;
    expect(count("starboard")).toBeLessThan(22);
    expect(line).toBe(gunsInHand(w));
    expect(line).toMatch(/^First lieutenant: Nineteen of the twenty-two starboard guns have a round in them, sir; nineteen of the twenty-two larboard guns have\. /);
    expect(line).toMatch(/The gunner has twenty-five rounds of the allowance left to serve, and we have fired thirty of the eighty-eight shot allowed at the cask\.$/);
  });

  it("speaks of the lee side by the wind as it is", () => {
    const s = mark(), w = s.clock.world;
    holding(w, true, false);
    // The trial opens on a beam reach with the wind on her larboard side: her lee side is the starboard.
    expect(execute(s, "are the lee guns loaded?")[0]).toMatch(/^First lieutenant: All twenty-two starboard guns have a round in them, sir; none of the larboard guns has\./);
  });
});
