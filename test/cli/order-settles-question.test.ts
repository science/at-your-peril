/**
 * An order on deck that does what an officer has just asked about answers him (T193, 1; the first command typed through,
 * 2026-12-22). After "send the cutter" the prompt still asked "Shall I send the cutter?", and the clock waited on it.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, interruptPrompt, type Session } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import { showColours } from "../../src/orders/colours.ts";
import type { DeckIntent } from "../../src/orders/directive.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { PRIZE_WAIT_S } from "../../src/orders/lieutenant.ts";
import type { Inquiry } from "../../src/orders/officers.ts";
import { settles } from "../../src/orders/settles.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const question = (kind: Inquiry["kind"], proposal: OrderSpec, more: Partial<Inquiry> = {}): Inquiry =>
  ({ kind, role: "first-lieutenant", nature: "objective", facts: {}, proposal, at: 0, matter: kind, ...more });

describe("an order that does what an officer asked about", () => {
  it("'send the cutter' closes his offer of the cutter, and starts the clock", () => {
    const s = play(), w = s.clock.world, us = ours(w), mj = w.ships.find((v) => v.id === "marie-jeanne")!;
    showColours(us, "own");
    Object.assign(mj.ship, { x: us.ship.x + 2 * CABLE, y: us.ship.y, u: 0, v: 0 });
    for (const id of ["vigilante", "furet"]) Object.assign(w.ships.find((v) => v.id === id)!.ship, { x: us.ship.x + 400 * CABLE, y: us.ship.y });
    keepKnown(w, us);
    Object.assign(w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!, { state: "struck", struckAt: w.t - PRIZE_WAIT_S - 10, byUsSince: null, weighAt: Infinity });
    for (let i = 0; i < 240 && w.officers.inquiry?.kind !== "prize-waiting"; i++) stepWorld(w);
    expect(interruptPrompt(s, [])).toContain("Shall I send the cutter?");
    s.clock.paused = true;
    expect(say(s, "send the cutter to take possession of the Marie-Jeanne")).toContain("Hoist out the cutter, aye aye, sir.");
    expect(w.officers.inquiry?.kind).not.toBe("prize-waiting");
    if (!w.officers.inquiry) expect(s.clock.paused).toBe(false);
  });

  it("'beat to quarters' closes 'Shall I beat to quarters?'; an order about something else leaves it open", () => {
    const s = play(), w = s.clock.world;
    w.officers.inquiry = question("to-quarters", { kind: "quarters", beat: "to" });
    s.clock.paused = true;
    say(s, "hoist French colours");
    expect(w.officers.inquiry?.kind).toBe("to-quarters");
    expect(s.clock.paused).toBe(true);
    say(s, "beat to quarters");
    expect(w.officers.inquiry).toBeNull();
    expect(s.clock.paused).toBe(false);
  });

  it("an order refused leaves his question open", () => {
    const s = play(), w = s.clock.world;
    w.officers.inquiry = question("buoy-offered", { kind: "anchor", deck: { kind: "anchor", what: "veer", scope: "long" } });
    expect(say(s, "veer more cable")).toContain("We're not at anchor, sir");
    expect(w.officers.inquiry?.kind).toBe("buoy-offered");
  });
});

describe("which order settles which offer", () => {
  const possess: OrderSpec = { kind: "colours", show: "own", then: { how: "possess", target: "furet", boat: "cutter" } };
  it.each<[string, DeckIntent, OrderSpec, boolean]>([
    ["another boat to the same prize", { kind: "boat", what: "possess", boat: "jolly-boat", vessel: "furet" }, possess, true],
    ["a boat to another prize", { kind: "boat", what: "possess", boat: "cutter", vessel: "vigilante" }, possess, false],
    ["the beat to quarters", { kind: "quarters", beat: "to" }, { kind: "quarters", beat: "to" }, true],
    ["the retreat, asked to beat to quarters", { kind: "quarters", beat: "retreat" }, { kind: "quarters", beat: "to" }, false],
    ["both sides run out, asked of one", { kind: "guns", work: "run-out" }, { kind: "guns", work: "run-out", side: "larboard" }, true],
    ["the other side run out", { kind: "guns", work: "run-out", side: "starboard" }, { kind: "guns", work: "run-out", side: "larboard" }, false],
    ["the cable cut, asked to slip", { kind: "anchor", what: "cut" }, { kind: "anchor", deck: { kind: "anchor", what: "slip" } }, true],
    ["the anchor let go, asked to come to", { kind: "anchor", what: "let-go" }, { kind: "anchor", deck: { kind: "anchor", what: "come-to" } }, true],
    ["the cable buoyed, asked to anchor", { kind: "anchor", what: "buoy" }, { kind: "anchor", deck: { kind: "anchor", what: "come-to" } }, false],
    ["the leak fothered", { kind: "repair", what: "leak" }, { kind: "repair", what: "leak" }, true],
    ["the mast fished, asked of the leak", { kind: "repair", what: "mast" }, { kind: "repair", what: "leak" }, false],
    ["the leadsman stopped", { kind: "lead", what: "stop" }, { kind: "leadsman-out" }, true],
    ["the boat recalled", { kind: "boat", what: "recall", boat: "cutter" }, { kind: "recall-boat", boat: "cutter" }, true],
    ["men to the pumps", { kind: "pumps" }, { kind: "pumps", from: "guns" }, true],
    ["the pumps secured, asked for men", { kind: "pumps", stop: true }, { kind: "pumps" }, false],
    ["a gun to windward", { kind: "gun", to: "windward" }, { kind: "signal-gun", to: "windward" }, true],
    ["every sail filled, asked of one", { kind: "trim-sail", work: "fill" }, { kind: "fill", groups: ["main"], name: "the main topsail" }, true],
    ["the main shivered, asked of the mizzen", { kind: "trim-sail", work: "shiver", groups: ["main"] }, { kind: "shiver", groups: ["mizzen"], name: "the mizzen topsail" }, false],
    ["fire at the ship he would engage", { kind: "fire", how: "as-they-bear", target: "furet" }, { kind: "go-for", target: "furet", name: "Furet" }, true],
    ["fire at another", { kind: "fire", how: "as-they-bear", target: "vigilante" }, { kind: "go-for", target: "furet", name: "Furet" }, false],
    ["an order on deck, asked about the course", { kind: "cease-fire" }, { kind: "tack" }, false],
    ["the sweeps out", { kind: "sweeps", work: "out" }, { kind: "sweeps", work: "out" }, true],
  ])("%s", (_, act, proposal, yes) => {
    expect(settles(act, proposal)).toBe(yes);
  });
});
