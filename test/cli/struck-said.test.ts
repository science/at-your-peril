/**
 * T154 (the user's UAT, 2026-12-20): "Any question about the status of a ship should include "surrendered" or "struck"
 * if that status is true - including just "what do you make of the [name]"". Her state leads every answer about her.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { snapshot } from "../../src/inspect/frame.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Put her `miles` to the east of our sloop. */
function bring(s: Session, id: string, miles: number): void {
  const w = s.clock.world, me = ours(w).ship, v = w.ships.find((x) => x.id === id)!;
  v.ship.x = me.x + miles * NAUTICAL_MILE;
  v.ship.y = me.y;
}
function strike(w: World, id: string, state: "struck" | "taken" = "struck"): void {
  const cv = w.convoy!.vessels.find((x) => x.id === id)!;
  cv.state = state;
  cv.struckAt = w.t;
}
const asked = (w: World, line: string) => {
  const r = interpretOffline(line, contextFor(w)).reply;
  return r.kind === "directive" ? r.directive.intent : r;
};

describe("a ship that has struck is said to have struck (T154)", () => {
  it("make-of of a struck escort: her state first, then her bearing", () => {
    const s = play();
    bring(s, "vigilante", 0.8);
    strike(s.clock.world, "vigilante");
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/master: Vigilante has struck, sir\. She bears E, /);
  });

  it("make-of of a struck merchant, and of our prize", () => {
    const s = play();
    bring(s, "deux-freres", 0.6);
    strike(s.clock.world, "deux-freres");
    expect(say(s, "what do you make of the Deux Frères?")).toMatch(/has struck, sir\. She bears E, /);
    strike(s.clock.world, "deux-freres", "taken");
    expect(say(s, "what do you make of the Deux Frères?")).toMatch(/Deux Frères is our prize, sir\. She bears E, /);
  });

  it("the user's line at t 2937.5 of the UAT journal of 2026-12-21: 'has the deux freres struck?' is the struck question", () => {
    const s = play();
    bring(s, "deux-freres", 0.6);
    strike(s.clock.world, "deux-freres");
    expect(say(s, "has the deux freres struck?")).toMatch(/Yes, sir: Deux Frères has struck\./);
  });

  it("one not struck is said as before", () => {
    const s = play();
    bring(s, "vigilante", 0.8);
    expect(say(s, "what do you make of the Vigilante?")).not.toMatch(/struck/);
  });

  it("out of sight: she had struck when last seen", () => {
    const s = play();
    bring(s, "vigilante", 0.8);
    say(s, "what do you make of the Vigilante?");
    strike(s.clock.world, "vigilante");
    say(s, "wait 1");
    bring(s, "vigilante", 40);
    say(s, "wait 1");
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/Vigilante had struck when last seen, sir\. She is out of sight/);
  });

  it("has she struck? yes, our prize, and no with her colours flying or none shown", () => {
    const s = play();
    bring(s, "vigilante", 0.8);
    expect(say(s, "has the Vigilante struck?")).toMatch(/No, sir: (?:her colours are still flying|she shows none)\./);
    strike(s.clock.world, "vigilante");
    expect(say(s, "has the Vigilante struck?")).toMatch(/Yes, sir: Vigilante has struck\./);
    strike(s.clock.world, "vigilante", "taken");
    expect(say(s, "is the Vigilante ours?")).toMatch(/Yes, sir: Vigilante is our prize\./);
  });

  it("the words: surrendered, given up, hauled down her colours, is she ours", () => {
    const s = play(), w = s.clock.world;
    for (const line of ["has the vigilante surrendered", "has she given up?", "has the vigilante hauled down her colours?", "is she ours?", "is the vigilante ours", "has she surrendered yet"]) {
      expect(asked(w, line), line).toMatchObject({ kind: "ask", about: "struck" });
    }
  });

  it("her mark on the deck and her label in the god view say struck once she has", () => {
    const s = play(), w = s.clock.world;
    bring(s, "vigilante", 0.8);
    const mark = () => captainFrame(w).things.find((t) => t.id === "vigilante");
    const god = () => snapshot(w).ships.find((f) => f.id === "vigilante");
    expect(mark()?.struck).toBeUndefined();
    expect(god()?.struck).toBeUndefined();
    strike(w, "vigilante");
    expect(mark()?.struck).toBe("struck");
    expect(god()?.struck).toBe("struck");
  });
});
