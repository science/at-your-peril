/**
 * The captain goes aloft, as the player says it (docs/design/the-captain-aloft.md, T312): understood in several ways, answered by the first lieutenant, who has the deck; refused when his place is there; and brought down again.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { stationOf } from "../../src/orders/cabin.ts";
import { ours } from "../../src/orders/world.ts";

function play(level = "out-and-back"): Session {
  const r = startLevel(level, { seed: 1, autoPause: "normal", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");
const aloft = (s: Session) => { say(s, "resume"); say(s, "go aloft"); say(s, "wait 5"); return s; };

describe("the captain goes aloft (T312)", () => {
  it("at his word, with the first lieutenant to have the deck; and comes down", () => {
    const s = play(); say(s, "resume");
    expect(say(s, "I'll go aloft")).toMatch(/First lieutenant: Aye aye, sir\. I have the deck\.[\s\S]*Climbing the shrouds to the crosstrees \(\d+ seconds\)/);
    expect(stationOf(s.clock.world).moving?.to).toBe("aloft");
    const came = say(s, "wait 5");
    expect(came).toMatch(/\(At the crosstrees\.\)/);
    expect(came).toMatch(/Lookout: There's/);
    expect(say(s, "go aloft")).toMatch(/\(You are at the crosstrees\.\)/);
    say(s, "resume");
    expect(say(s, "come down")).toMatch(/Coming down from aloft \(\d+ seconds\)/);
    const down = say(s, "wait 2") + say(s, "no") + say(s, "wait 5");
    expect(down).toMatch(/\(On deck\.\)/);
    expect(down).not.toMatch(/tell-tale/);
    expect(stationOf(s.clock.world)).toMatchObject({ at: "deck", moving: null });
  });

  it("is understood in a landsman's words, and told the sea's for them once", () => {
    for (const l of ["I'll climb up to the crow's nest", "go to the crow's nest", "let me go to the crow's nest and have a look"]) {
      const s = play(); say(s, "resume");
      const said = say(s, l);
      expect(said, l).toMatch(/We say the crosstrees, sir/);
      expect(stationOf(s.clock.world).moving?.to, l).toBe("aloft");
    }
  });

  it("with the clock stopped is told that the climb takes time", () => {
    const s = play(); say(s, "pause");
    expect(say(s, "go aloft")).toMatch(/^\(The clock is stopped, and the climb takes time: resume first, then go aloft\.\)$/m);
    expect(stationOf(s.clock.world).moving).toBeNull();
  });

  it("gives his orders from there, which are heard and obeyed; and has no chart", () => {
    const s = aloft(play());
    expect(say(s, "steer west")).toMatch(/Master: Aye aye, sir/);
    expect(ours(s.clock.world).order?.spec).toMatchObject({ kind: "steer", heading: 270 });
    expect(say(s, "chart")).toMatch(/The chart is below/);
    expect(say(s, "status")).toMatch(/Aloft, at the crosstrees\./);
  });

  it("is told once and plainly that his place is on deck at quarters, and shortly after that", () => {
    const s = play("sham-fight"); say(s, "resume"); say(s, "beat to quarters");
    expect(say(s, "go aloft")).toMatch(/First lieutenant: We're at quarters, sir, and your place is on deck\./);
    expect(say(s, "go aloft")).toMatch(/^\(Not at quarters\.\)$/m);
    expect(stationOf(s.clock.world).moving ?? null).toBeNull();
  });

  it("leaves the officer with a glass to go up and come down as before", () => {
    const s = play("first-command"); say(s, "resume");
    say(s, "take a glass to the masthead");
    expect(ours(s.clock.world).aloft?.officer).toBe("Mr Lisle");
    expect(say(s, "come down")).toMatch(/Mr Lisle, come down!/);
  });
});
