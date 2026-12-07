/**
 * The great guns' words of command, through the REPL (docs/design/gunnery.md, model 3; D2): "cast
 * loose your guns", "run out the starboard guns", "secure the guns", their answers and reports.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the great guns, through the REPL", () => {
  it("answers the words of command, before quarters, while clearing and once cleared, and reports the guns ready", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    expect(say(s, "cast loose your guns")).toMatch(/We're not at quarters, sir/);
    say(s, "beat to quarters");
    expect(say(s, "run out the guns")).toMatch(/We're not cleared for action yet, sir: \w+ minutes more\./);
    for (let i = 0; i < 10 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 11"); // reports may stop the clock
    expect(say(s, "cast loose your guns")).toMatch(/Cast loose your guns, aye aye, sir\. They'll be cast loose in a minute\./);
    expect(say(s, "wait 2")).toMatch(/Guns cast loose, sir\./);
    expect(say(s, "cast loose the guns")).toMatch(/The guns are cast loose already, sir\./);
    expect(say(s, "run out the starboard guns")).toMatch(/Run out the starboard guns, aye aye, sir\./);
    expect(say(s, "wait 2")).toMatch(/Starboard guns run out, sir\./);
    expect(say(s, "status")).toMatch(/starboard guns run out, larboard cast loose/i);
    expect(say(s, "house the larboard guns")).toMatch(/Secure the larboard guns, aye aye, sir\./);
    expect(say(s, "secure your guns")).toMatch(/Secure the guns, aye aye, sir\./);
    expect(say(s, "wait 3")).toMatch(/Guns secured, sir\./);
    expect(say(s, "secure the guns")).toMatch(/The guns are secured, sir\./);
  });

  it("reads the other ways of saying it", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    for (const line of ["cast loose", "cast loose guns", "run out", "run out your guns", "run out larboard battery", "run out port guns", "house your guns", "secure starboard battery"]) {
      expect(say(s, line), line).toMatch(/not at quarters|Secure the|secured/);
    }
  });
});
