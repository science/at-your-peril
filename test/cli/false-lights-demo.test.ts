/** The false lights played as a player types them (docs/design/the-false-lights.md): the level's start, the orders, and a signal made. */
import { describe, expect, it } from "vitest";
import { falseLightsLevel } from "../../src/cli/false-lights-level.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { snapshot } from "../../src/inspect/frame.ts";

const fresh = (seed: number) => createSession(falseLightsLevel(seed), { scenario: "false-lights", seed, autoPause: "normal" });
const say = (s: Session, l: string) => execute(s, l).join("\n");
function on(s: Session, until: RegExp, most = 20): string {
  let read = "";
  for (let i = 0; i < most && !until.test(read); i++) read += `\n${say(s, "next")}`;
  expect(read).toMatch(until);
  return read;
}

describe("the false lights, played", () => {
  it("runs on to the admiral's first signal, and to what the ships do after it", () => {
    const s = fresh(3);
    expect(say(s, "orders")).toMatch(/PROTOTYPE|prototype/);
    expect(on(s, /Their admiral, sir/)).toMatch(/a rocket, and (one|two|three|four) guns?/);
    on(s, /I have it on the slate/);
    expect(say(s, "what does the slate say")).toMatch(/four points to (starboard|larboard) together/);
  });

  it("makes a signal back, counts the rockets, and puts a cask over", () => {
    const s = fresh(3);
    expect(say(s, "send up a rocket and fire two guns")).toMatch(/A rocket, and two guns after it, aye aye, sir.*Seven rockets left/);
    expect(say(s, "make their signal to turn to starboard")).toMatch(/still making/);
    expect(say(s, "put a cask over with a lantern")).toMatch(/Two left/);
    // Beyond him serves as well as between, and beyond is where the master most often puts her: he says so.
    expect(say(s, "put us between them and their admiral")).toMatch(/In line with their admiral for as many of them as I can, this side of him or beyond, aye aye, sir\./);
    expect(say(s, "who would take us for the admiral")).toMatch(/First lieutenant|Mr/);
    on(s, /Our two guns, sir|Nothing from our two guns/);
    expect(snapshot(s.clock.world).ships.find((x) => x.name === "Widow")!.patrol).toMatch(/steering/);
  });

  it("gives a button for each signal that would lead them astray, once it is on the slate, and for fighting the corvette or running from her", () => {
    const s = fresh(88), laid = (who: RegExp) => alertsOf(s).filter((a) => a.kind === "choice" && who.test(a.text)).flatMap((a) => a.answers);
    on(s, /on much the same bearing/);
    expect(laid(/on much the same bearing/)).toEqual(["make their signal to turn to larboard", "what does the slate say"]);
    on(s, /She knows us, sir!/);
    expect(laid(/She knows us/)).toEqual(["beat to quarters", "make all sail"]);
  });
});
