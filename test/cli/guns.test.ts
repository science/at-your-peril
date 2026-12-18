/**
 * The great guns' words of command, through the REPL (docs/design/gunnery.md, model 3; D2): "cast
 * loose your guns", "run out the starboard guns", "secure the guns", their answers and reports.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { issuePowder } from "../../src/orders/guns.ts";
import { setGunTarget } from "../../src/orders/firing.ts";
import { addVessel, ours } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the great guns, through the REPL", () => {
  it("answers the words of command, before quarters, while clearing and once cleared, and reports the guns ready", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    expect(say(s, "cast loose your guns")).toMatch(/We're not at quarters, sir/);
    say(s, "beat to quarters");
    expect(say(s, "run out the guns")).toMatch(/We're not cleared for action yet, sir: \w+ minutes more\./);
    for (let i = 0; i < 10 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 11"); // reports may stop the clock
    // Cast loose and loaded as she cleared for action (every-order-understood.md, O2): running out takes seconds.
    expect(say(s, "cast loose the guns")).toMatch(/The guns are cast loose already, sir\./);
    expect(say(s, "run out the starboard guns")).toMatch(/Run out the starboard guns, aye aye, sir\. They'll be run out in [\w-]+ seconds\./);
    expect(say(s, "wait 1")).toMatch(/Starboard guns run out, sir\./);
    expect(say(s, "status")).toMatch(/starboard guns run out, loaded with round shot; larboard cast loose/i);
    expect(say(s, "house the larboard guns")).toMatch(/Secure the larboard guns, aye aye, sir\./);
    expect(say(s, "secure your guns")).toMatch(/Secure the guns, aye aye, sir\./);
    expect(say(s, "wait 3")).toMatch(/Guns secured, sir\./);
    expect(say(s, "secure the guns")).toMatch(/The guns are secured, sir\./);
  });

  it("loads with the shot ordered, reports it, keeps a loaded gun's shot, and the gunner counts the day's powder (D3)", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    expect(say(s, "load")).toMatch(/We're not at quarters, sir/); // a shot named is kept for quarters (T82, agent-words.test.ts)
    say(s, "beat to quarters");
    for (let i = 0; i < 10 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 11");
    issuePowder(s.clock.world, 1.25, true);
    expect(say(s, "status")).toMatch(/blank powder for 55 rounds of 55/);
    expect(say(s, "load the starboard guns with grape")).toMatch(/Load the starboard guns with grape, aye aye, sir\. They'll be loaded in \w+ minutes\./);
    expect(say(s, "wait 3")).toMatch(/Starboard guns loaded with grape, sir\./);
    expect(say(s, "status")).toMatch(/starboard guns cast loose, loaded with grape/);
    expect(say(s, "run out the starboard guns")).toMatch(/Run out the starboard guns, aye aye, sir\./);
    say(s, "wait 1");
    expect(say(s, "load with double shot")).toMatch(/Load with double shot, aye aye, sir\. They'll be loaded in \w+ minutes\. Twenty-two guns are loaded with grape already, sir\. Shall I draw it and load them with double shot\?$/);
    const later = say(s, "wait 4");
    expect(later).toMatch(/The gunner reports a quarter of the powder left, sir: eleven rounds of blank\./);
    // The report comes as the last cartridges are drawn, before they are rammed home; the slowest gun a minute after
    // the mean, since each gun loads in its own time (ragged fire, ragged-fire.test.ts).
    say(s, "wait 3");
    expect(say(s, "status")).toMatch(/starboard guns run out, loaded with grape; larboard cast loose, loaded with double shot; blank powder for 11 rounds of 55/);
    expect(say(s, "load the larboard guns with double shot")).toMatch(/The larboard guns are loaded with double shot already, sir\./);
  });

  it("says when the powder is gone", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    say(s, "beat to quarters");
    for (let i = 0; i < 10 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 11");
    issuePowder(s.clock.world, 0.5, false);
    for (const g of Object.values(ours(s.clock.world).guns!.state)) g.loaded = null; // fired off: the issue reloads them
    say(s, "run out your guns");
    expect(say(s, "wait 5")).toMatch(/The powder's all gone, sir: the gunner has no more filled cartridges\./);
    expect(say(s, "load with grape")).toMatch(/We've no powder left, sir\./);
  });

  it("fires as they bear, a broadside, aims and ceases firing, and says what she is firing at (D4)", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    expect(say(s, "fire as they bear")).toMatch(/We're not at quarters, sir/);
    say(s, "beat to quarters");
    for (let i = 0; i < 10 && !/cleared for action/.test(say(s, "status")); i++) say(s, "wait 11");
    expect(say(s, "fire a broadside")).toMatch(/There's nothing to fire at, sir\./);
    const w = s.clock.world, me = ours(w).ship, h = (me.heading * Math.PI) / 180;
    // a ship 800 m on her starboard beam
    addVessel(w, { id: "target", cls: APOLLO, name: "Target", preset: "bare poles", heading: me.heading, speedKn: 0, x: me.x + 800 * Math.cos(h), y: me.y - 800 * Math.sin(h), weatherliness: F5_WEATHERLINESS });
    setGunTarget(w, "target");
    // No gun run out: the first lieutenant offers to run them out (every-order-understood.md, O1).
    expect(say(s, "fire a broadside")).toBe("First lieutenant: The guns are not run out, sir. Shall I run out the starboard guns?");
    expect(say(s, "no")).toMatch(/Aye aye, sir/);
    say(s, "run out the larboard guns"); // a side that does not bear: the order stands, and none bears yet
    expect(say(s, "fire as they bear")).toMatch(/Fire as they bear, aye aye, sir\. No gun bears on her yet\./);
    expect(say(s, "status")).toMatch(/firing as they bear at the Target/);
    expect(say(s, "aim at her rigging")).toMatch(/Aim at her rigging, aye aye, sir\./);
    expect(say(s, "status")).toMatch(/firing as they bear at the Target's rigging/);
    expect(say(s, "cease firing")).toMatch(/Cease firing, aye aye, sir\./);
    expect(say(s, "cease firing")).toMatch(/We're not firing, sir\./);
    say(s, "aim at her hull");
    say(s, "secure the larboard guns");
    say(s, "run out the starboard guns");
    for (let i = 0; i < 10 && !/starboard guns run out/i.test(say(s, "status")); i++) say(s, "wait 1");
    expect(say(s, "fire a broadside")).toMatch(/Fire a broadside, aye aye, sir!/);
    expect(say(s, "wait 1")).toMatch(/Starboard broadside fired, sir: twenty-two guns\./);
  });

  it("reads the ways of saying fire, aim and cease", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    for (const line of ["fire as they bear", "fire as you bear", "fire as the guns bear", "fire a broadside", "fire the starboard broadside", "fire broadside", "give her a broadside", "give her the larboard broadside"]) {
      expect(say(s, line), line).toMatch(/not at quarters/);
    }
    for (const line of ["aim at her hull", "aim for the hull", "aim at her rigging", "aim high", "aim low", "aim at her masts"]) expect(say(s, line), line).toMatch(/^First lieutenant: Aim at her (hull|rigging), aye aye, sir\./);
    for (const line of ["cease firing", "cease fire", "hold your fire", "stop firing"]) expect(say(s, line), line).toMatch(/We're not firing, sir\./);
  });

  it("reads the ways of saying load", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    for (const line of ["load", "load the guns", "load your guns", "load with grape", "load with grapeshot", "load with grape shot", "load round shot", "load with canister", "load the larboard battery with chain shot", "load with bar shot", "load port guns with case shot", "double shot your guns", "double shot the starboard guns"]) {
      // Not at quarters: refused, or with a shot named kept until she is cleared (T82).
      expect(say(s, line), line).toMatch(/not at quarters|when we beat to quarters and clear for action|Shall I draw it/);
    }
  });

  it("reads the other ways of saying it", () => {
    const s = createSession(SCENARIOS.demo!.create(1));
    for (const line of ["cast loose", "cast loose guns", "run out", "run out your guns", "run out larboard battery", "run out port guns", "house your guns", "secure starboard battery"]) {
      expect(say(s, line), line).toMatch(/not at quarters|Secure the|secured/);
    }
  });
});
