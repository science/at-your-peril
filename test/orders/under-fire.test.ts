/**
 * Playtest (2026-12-11, seed 7 and the warning-shot game at seed 3): the sloop under fire and not at quarters, 12
 * killed and 27 wounded, and the first lieutenant never asked to beat to quarters. Struck by an enemy's shot and
 * not at quarters, he asks at once; asked once for the spell, and not asked at quarters.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { rulingsOf, type Ruling } from "../../src/orders/rulings.ts";
import { ours } from "../../src/orders/world.ts";

function play(): Session {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const hit = (s: Session) => {
  const w = s.clock.world;
  rulingsOf(ours(w)).log.push({ t: w.t, by: "vigilante", kind: "through", men: 0 } as Ruling);
};

describe("under fire, not at quarters", () => {
  it("the first lieutenant asks to beat to quarters, naming who fires; yes beats to quarters", () => {
    const s = play();
    execute(s, "wait 1");
    hit(s);
    expect(execute(s, "wait 1").join("\n")).toMatch(/Mr Robert Ashby, first lieutenant: The Vigilante.s firing into us, sir, and we.re not at quarters\. Shall I beat to quarters, sir\?/);
    expect(execute(s, "yes").join("\n")).toMatch(/Beat to quarters, aye aye, sir/);
  });

  it("told no, he does not ask again for that spell of fire", () => {
    const s = play();
    execute(s, "wait 1");
    hit(s);
    execute(s, "wait 1");
    execute(s, "no");
    hit(s);
    expect(execute(s, "wait 3").join("\n")).not.toMatch(/firing into us/);
  });
});
