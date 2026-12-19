/**
 * Repairs in hand are told, played through the REPL (ticket T61; the user's UAT journal of 2026-12-15, seed 27491,
 * real damage). The user could not tell whether the mainmast was being fished or how far the work had got: the
 * damage report said both masts "want fishing" while they were being fished and after the foremast was fished,
 * "is a crew fishing the mainmast now?" brought back the whole damage report, and "fish the mainmast" said
 * "They're at it already, sir." with no time. Here the same, in the first command with real damage.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { FISH_S } from "../../src/orders/repairs.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours } from "../../src/orders/world.ts";

function play(): Session {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null, damage: "real" });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

/** Both masts wounded and told by the carpenter, as in the journal. */
function wounded(s: Session): void {
  const w = s.clock.world, v = ours(w), r = rulingsOf(v);
  r.real = true;
  v.ship.wounded = { "fore-lower": 0.5, "main-lower": 0.4 };
  r.told = [{ t: w.t, items: [{ what: "mast", by: "carpenter", after: 0, mast: "fore", shots: 1 }, { what: "mast", by: "carpenter", after: 0, mast: "main", shots: 3 }] }];
}

describe("repairs in hand, told (T61)", () => {
  it("the damage report, the question, the order again and status, as the fishing goes on and is done", () => {
    const s = play();
    wounded(s);
    execute(s, "beat to quarters");
    expect(execute(s, "fish the foremast").join("\n")).toContain("Twelve men to fish the foremast, aye aye, sir");
    execute(s, "wait 10");
    expect(execute(s, "fish the mainmast").join("\n")).toContain("Twelve men to fish the mainmast, aye aye, sir");
    execute(s, "wait 20");

    // The damage report: each mast as it stands, neither "wants fishing".
    const report = execute(s, "damage report").join("\n");
    expect(report).toMatch(/The foremast is wounded: my crew are fishing it with twelve men, about ten minutes more/);
    expect(report).toMatch(/The mainmast is wounded, three shots in it: my crew are fishing it with twelve men, about twenty minutes more/);
    expect(report).not.toMatch(/wants fishing/);

    // The question, as the user put it: the first lieutenant answers the mainmast first, then the rest of the work.
    const asked = execute(s, "is a crew fishing the mainmast now?").join("\n");
    expect(asked).toMatch(/\(1st Lieut\.\): Twelve men are fishing the mainmast with the carpenter's crew, [^:]+: about twenty minutes more, sir\. Twelve men are fishing the foremast/);
    expect(asked).not.toMatch(/Carpenter:/);

    // "Fish the mainmast" again: they're at it, and how long.
    expect(execute(s, "fish the mainmast").join("\n")).toMatch(/They're at it already, sir: about twenty minutes more\./);

    // Status: the parties at work.
    expect(execute(s, "status").join("\n")).toMatch(/Work: twelve men fishing the foremast, ten minutes more; twelve men fishing the mainmast, twenty minutes more\./);

    // The foremast done: fished, and the mainmast still in hand.
    execute(s, `wait ${Math.ceil((FISH_S.lower - 30 * 60) / 60) + 1}`);
    const later = execute(s, "damage report").join("\n");
    expect(later).toMatch(/The foremast is fished: she'll carry her full sail again in a breeze, though she's weaker than she was/);
    expect(later).toMatch(/my crew are fishing it with twelve men, about (?:nine|ten) minutes more/);
    expect(execute(s, "how long until the mainmast is fished?").join("\n")).toMatch(/Twelve men are fishing the mainmast with the carpenter's crew, [^:]+: about (?:nine|ten) minutes more, sir\.$/);
  });

  it("what are the hands doing, with nothing in hand", () => {
    const s = play();
    expect(execute(s, "what are the hands doing?").join("\n")).toMatch(/There's no work in hand, sir: every man is at his station\./);
  });
});
