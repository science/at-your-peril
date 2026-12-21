/**
 * T159: "run the guns in" is read as running them in, not as securing them; and the chasers run in at their ports.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { chasersFor } from "../../src/orders/chasers.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { ours } from "../../src/orders/world.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");
function atQuarters(s: Session) {
  say(s, "hoist our colours");
  say(s, "beat to quarters");
  say(s, "wait 4");
  say(s, "wait 4");
}

describe("'run the guns in' (T159)", () => {
  for (const line of ["run the guns in", "run in the guns", "run in your guns", "run the starboard guns in", "run in the starboard battery"]) {
    it(`"${line}" is running in, not securing`, () => {
      const s = play();
      const r = interpretOffline(line, contextFor(s.clock.world)).reply;
      expect(r).toMatchObject({ kind: "directive", directive: { intent: { kind: "guns", work: "run-in" } } });
    });
  }

  it("run in, the guns stay loaded and cast loose; run out again they go out in seconds", () => {
    const s = play(), v = ours(s.clock.world);
    atQuarters(s);
    say(s, "run out the starboard guns");
    say(s, "wait 4");
    expect(say(s, "run the starboard guns in")).toMatch(/Run in the starboard guns, aye aye, sir\./);
    const out = say(s, "wait 2");
    expect(out).toMatch(/Starboard guns run in, sir\./);
    const st = gunsOf(v), side = (v.cls.armament ?? []).filter((g) => g.side === "starboard" && !st.state[g.id]!.chase);
    expect(side.every((g) => st.state[g.id]!.stage === "cast-loose" && !!st.state[g.id]!.loaded)).toBe(true);
    expect(say(s, "run out the starboard guns")).toMatch(/run out in (?:about )?(?:\w+ )?seconds?/);
  });

  it("the bow chasers run in at their ports, and stay there", () => {
    const s = play(), v = ours(s.clock.world);
    atQuarters(s);
    say(s, "shift the bow chasers forward");
    say(s, "wait 4");
    expect(say(s, "run in the bow chasers")).toMatch(/Run in the bow chasers, aye aye, sir\./);
    say(s, "wait 2");
    const st = gunsOf(v);
    expect(chasersFor(v, "bow").every((g) => st.state[g.id]!.chase === "bow" && st.state[g.id]!.stage === "cast-loose")).toBe(true);
  });
});
