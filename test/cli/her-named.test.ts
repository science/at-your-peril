/**
 * "Her" is the vessel last named, and questions answered in order (the deck worker's replay of the user's first command,
 * seed 27205, 2026-12-18): "close with her to 1.5 cables running parallel" just after the Vigilante was named was
 * answered "Which vessel?", her name as the answer was not understood, nor the order with her name in it; "fire a
 * warning shot across her bows" just after the Marie-Jeanne was named asked "At which vessel?"; the question whether
 * to hoist our own colours first stood after our colours were hoisted by order.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { CABLE } from "../../src/core/units.ts";
import { colours, nationOf } from "../../src/orders/colours.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { inquiryQuestion } from "../../src/present/text.ts";
import { ours } from "../../src/orders/world.ts";

function game(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("her, the vessel last named", () => {
  it("reads 'close with the Vigilante to 1.5 cables running parallel' offline: a station on her beam at a cable and a half", () => {
    const s = game(), w = s.clock.world;
    const r = interpretOffline("close with the Vigilante to 1.5 cables running parallel", contextFor(w));
    expect(r.unresolved).toBeFalsy();
    expect(r.reply).toMatchObject({ kind: "directive", directive: { intent: { kind: "keep-station", target: "vigilante", mode: "station", position: { part: "beam" } } } });
    const range = (r.reply as { directive: { intent: { position: { range: number } } } }).directive.intent.position.range;
    expect(range).toBeCloseTo(1.5 * CABLE, -1);
  });

  it("'close with her' just after the Vigilante was named means her", () => {
    const s = game(), w = s.clock.world;
    say(s, "what do you make of the Vigilante");
    expect(say(s, "close with her to 1.5 cables running parallel")).not.toMatch(/Which vessel/);
    expect(ours(w).crew.station?.vessel ?? ours(w).order?.spec.kind).toBe("vigilante");
  });

  it("asked which vessel, her name alone is the answer", () => {
    const s = game(), w = s.clock.world;
    expect(say(s, "close with her to 1.5 cables running parallel")).toMatch(/Which vessel/);
    expect(say(s, "the Vigilante")).not.toMatch(/don't understand/);
    expect(ours(w).crew.station?.vessel ?? ours(w).order?.spec.kind).toBe("vigilante");
  });

  it("a warning shot across her bows just after the Marie-Jeanne was named is at her", () => {
    const s = game(), w = s.clock.world;
    say(s, "beat to quarters");
    say(s, "what do you make of the Marie-Jeanne");
    const said = say(s, "fire a warning shot across her bows");
    expect(said).not.toMatch(/At which vessel/);
    // Under French colours the first lieutenant asks to hoist ours first, the shot at her.
    const target = (w.officers.inquiry?.proposal as { then?: { target?: string } } | undefined)?.then?.target ?? gunsOf(ours(w)).warnedLast;
    expect(target).toBe("marie-jeanne");
  });

  it("a vessel named long ago is not 'her'", () => {
    const s = game(), w = s.clock.world;
    say(s, "what do you make of the Vigilante");
    say(s, "wait 15");
    expect(contextFor(w).named).toBeUndefined();
  });
});

describe("the offer of the cutter to a struck vessel, asked again in short", () => {
  // Asked again as the captain gives another order, it was "Shall I hoist our own colours first?" (its proposal carries
  // our colours, flying already, only to carry the boat), and his yes sent the cutter.
  it("is the cutter, not the colours", () => {
    const s = game(), w = s.clock.world;
    const q = { kind: "prize-waiting" as const, role: "first-lieutenant" as const, facts: { name: "Furet", range: "a cable", boat: "cutter" },
      proposal: { kind: "colours" as const, show: "own" as const, then: { how: "possess" as const, target: "furet", boat: "cutter" } } };
    expect(inquiryQuestion(q, w)).toBe("Shall I send the cutter?");
  });
});

describe("the colours question, once our colours fly", () => {
  it("is dropped when our own colours are hoisted by order, and the fire it held back is given", () => {
    const s = game(), w = s.clock.world;
    say(s, "beat to quarters");
    say(s, "wait 8");
    say(s, "run out the guns");
    expect(say(s, "fire on the Vigilante as they bear")).toMatch(/our own colours first/);
    expect(say(s, "hoist our colours")).toMatch(/Our colours, aye aye[\s\S]*1st Lieut/);
    expect(colours(ours(w))).toBe(nationOf(ours(w)));
    expect(w.officers.inquiry?.kind).not.toBe("false-colours");
    expect(gunsOf(ours(w)).fire).toBe("as-they-bear");
    expect(gunsOf(ours(w)).target).toBe("vigilante");
  });
});
