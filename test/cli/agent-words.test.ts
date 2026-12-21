/**
 * T82: orders the agent typed in its UAT of the first command (docs/review/first-command-agent-uat-2026-12-16.md,
 * "Orders the game did not understand"), each read offline now and answered as it was meant.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { CABLE } from "../../src/core/units.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { ours, type World } from "../../src/orders/world.ts";

const NOT_READ = /I don't understand|No such sail plan|Steer what course/;
function game(): { s: Session; w: World } {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return { s: r.session, w: r.session.clock.world };
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** What was said, without who said it (the second time an officer speaks his name is shorter). */
const words = (said: string) => said.replace(/^[^:\n]+: /gm, "");

describe("the agent's words (T82)", () => {
  it("'close the Vigilante to a cable and a half' closes her to a cable and a half", () => {
    const { s, w } = game();
    const out = say(s, "close the Vigilante to a cable and a half");
    expect(out).not.toMatch(NOT_READ);
    const spec = ours(w).order?.spec;
    expect(spec?.kind).toBe("keep-station");
    expect(spec && "until" in spec ? spec.until : undefined).toBeCloseTo(1.5 * CABLE, 0);
  });

  it("'steer for the gun-brig' and 'steer for the brig' make for the Vigilante, named after her kind", () => {
    for (const line of ["steer for the gun-brig", "steer for the brig", "make for the gun-brig", "close the gun-brig to a cable and a half"]) {
      const { s, w } = game();
      const out = say(s, line);
      expect(out, line).not.toMatch(NOT_READ);
      const spec = ours(w).order?.spec;
      expect(spec && "target" in spec ? spec.target : undefined, line).toBe("vigilante");
    }
  });

  it("'fire another shot across her bows' is at the vessel last warned", () => {
    const { s, w } = game();
    say(s, "hoist our colours");
    say(s, "fire a warning shot across the bows of the Deux Frères");
    expect(gunsOf(ours(w)).warnedLast).toBe("deux-freres");
    const out = say(s, "fire another shot across her bows");
    expect(out).not.toMatch(/Which vessel|Across whose bows/);
    expect(gunsOf(ours(w)).warnedLast).toBe("deux-freres");
  });

  it("'why are we steering north-north-west?' is answered as his intentions", () => {
    const { s } = game();
    const why = say(s, "why are we steering north-north-west?");
    expect(why).not.toMatch(NOT_READ);
    expect(why).toBe(say(game().s, "what are your intentions?"));
  });

  it("'the lugger' names no vessel while the chasse-marées are lugger-rigged too", () => {
    const { s, w } = game();
    say(s, "make for the lugger");
    expect(ours(w).order?.spec.kind).not.toBe("chase");
  });

  it("'what sail is set?' and 'what sail is she carrying?' with no vessel in hand are of our own ship", () => {
    const { s } = game();
    const set = say(s, "what sail is set?");
    expect(set).toMatch(/master: She('s under| has) .+, sir\./);
    expect(words(say(s, "what sail is she carrying?"))).toBe(words(set));
    expect(words(say(s, "what sail have we set?"))).toBe(words(set));
  });

  it("'what sail is the Vigilante carrying?' is still hers", () => {
    const { s } = game();
    expect(say(s, "what sail is the Vigilante carrying?")).not.toMatch(/She('s under| has) .+, sir\./);
  });

  it("'how many guns can we fight?' is the guns question", () => {
    const { s } = game();
    expect(say(s, "how many guns can we fight?")).toBe(say(game().s, "how many guns can we work?"));
  });

  it("'which ship?' to an officer's question names the vessel it is about", () => {
    const { s, w } = game();
    w.officers.inquiry = { kind: "repel-offered", role: "first-lieutenant", facts: { name: "Vigilante" }, matter: "vigilante", proposal: { kind: "repel-boarders" } } as never;
    expect(say(s, "which ship?")).toContain("The Vigilante, sir.");
  });

  it("'which ship?' with nothing spoken of", () => {
    const { s } = game();
    expect(say(s, "which ship?")).not.toMatch(NOT_READ);
  });

  it("'send the marines to man the guns', 'man the guns with the marines', 'put the sail trimmers on the guns': his leave to make up the crews from them", () => {
    const cases: [string, string, object][] = [
      ["send the marines to man the guns", "the marines", { marines: true }],
      ["man the guns with the marines", "the marines", { marines: true }],
      ["put the sail trimmers on the guns", "the sail trimmers", { trimmers: true }],
      ["man the guns with the marines and the sail trimmers", "the marines and the sail trimmers", { marines: true, trimmers: true }],
    ];
    for (const [line, who, hands] of cases) {
      const { s, w } = game();
      const out = say(s, line);
      expect(out, line).toContain(`Aye aye, sir: at quarters I'll make up any crew too few to work its guns from ${who}.`);
      expect(gunsOf(ours(w)).hands, line).toEqual(hands);
    }
  });

  it("'load the guns with double shot' before quarters is kept for when she is cleared, and said so", () => {
    const { s, w } = game();
    const out = say(s, "load the guns with double shot");
    // Loaded with round at sea, the first lieutenant asks to draw it as she clears (T91); not answered, the round stays.
    expect(out).toContain("They're loaded with round, sir. Shall I draw it and load with double shot as she clears for action?");
    say(s, "beat to quarters");
    say(s, "wait 8");
    // Each gun's shot is double from now; the round shot already in them is kept until fired (loadWith).
    expect(Object.values(gunsOf(ours(w)).state).every((g) => g.shot === "double")).toBe(true);
  });
});
