/**
 * Bending new sails, ordered on deck through the REPL (docs/design/balance-and-spares.md, S4): the master
 * answers for what is begun and what cannot be, and says when the new sail is bent.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { outOfAction } from "../../src/trials/damaged.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");

function sailDrill(): Session {
  const s = createSession(SCENARIOS["sail-drill"]!.create(1));
  say(s, "wait 2");
  return s;
}

describe("the order to bend new sails", () => {
  it("one sail named: the master answers with the time, and says when it is bent", () => {
    const s = sailDrill();
    outOfAction(ours(s.clock.world).ship, ["fore-topsail"]);
    expect(say(s, "bend a new fore topsail")).toMatch(/Master: Aye aye, sir: a new fore topsail from the sail room\. About (?:ten|fifteen|twenty|twenty-five) minutes\./);
    let out = "";
    for (let i = 0; i < 40 && !/bent/.test(out); i++) out = say(s, "wait 1");
    expect(out).toMatch(/Master: The new fore topsail is bent, sir/);
  });

  it("no sail named: every split sail; a sail with no spare is said so; a sound sail is said so", () => {
    const s = sailDrill();
    outOfAction(ours(s.clock.world).ship, ["jib", "fore-royal"]);
    const out = say(s, "bend new sails");
    expect(out).toMatch(/a new jib from the sail room/);
    expect(out).toMatch(/There's no spare fore royal in the sail room, sir\./);
    expect(say(s, "bend a new main topsail")).toMatch(/The main topsail is sound, sir\./);
  });

  it("nothing split", () => {
    expect(say(sailDrill(), "bend new sails")).toMatch(/There's no sail split, sir\./);
  });
});

describe("the order to get the spare topsails up (C5)", () => {
  it("the first lieutenant answers with the topsails sent for and the time, says when they are up, and answers again that they are", () => {
    const s = sailDrill();
    expect(say(s, "get the spare topsails up")).toMatch(/First lieutenant: Aye aye, sir: the spare topsails up into the tops\. About (?:five|ten) minutes\./);
    let out = "";
    for (let i = 0; i < 20 && !/up in the tops/.test(out); i++) out = say(s, "wait 1");
    expect(out).toMatch(/First lieutenant: The spare topsails are up in the tops, sir, ready to bend\./);
    expect(say(s, "get the spare topsails up")).toMatch(/They're up already, sir\./);
  });
});

describe("the order to strike the spare topsails below (T33)", () => {
  it("the first lieutenant answers with the topsails sent down and the time, says when they are below, and answers again that they are", () => {
    const s = sailDrill();
    expect(say(s, "strike the spare topsails below")).toMatch(/First lieutenant: We have no spare topsails, sir\.|They're below in the sail room, sir\./);
    say(s, "get the spare topsails up");
    for (let i = 0; i < 20 && !/up in the tops/.test(say(s, "wait 1")); i++);
    expect(say(s, "send the spare topsails down")).toMatch(/First lieutenant: Aye aye, sir: the spare topsails struck down into the sail room\. About (?:five|ten) minutes\./);
    let out = "";
    for (let i = 0; i < 20 && !/struck down into the sail room, sir/.test(out); i++) out = say(s, "wait 1");
    expect(out).toMatch(/First lieutenant: The spare topsails are struck down into the sail room, sir\./);
    expect(say(s, "strike the spares down into the sail room")).toMatch(/They're below in the sail room, sir\./);
  });
});

describe("the order to bend the storm canvas (C8) and a holed sail shifted (T13)", () => {
  it("the master answers with the storm sails and the time, says when each is bent, and that it is bent already", () => {
    const s = sailDrill();
    expect(say(s, "bend the storm canvas")).toMatch(/Master: Aye aye, sir: the fore storm staysail, the main storm staysail and the storm mizzen to bend\. About \w+(?:-\w+)? minutes\./);
    let out = "";
    for (let i = 0; i < 60 && !/storm mizzen is bent/.test(out); i++) out += say(s, "wait 1");
    expect(out).toMatch(/Master: The storm mizzen is bent, sir/);
    expect(say(s, "bend the storm canvas")).toMatch(/The storm canvas is bent already, sir\./);
    expect(say(s, "shift back to the ordinary canvas")).toMatch(/Master: Aye aye, sir: the fore topmast staysail, the main staysail and the spanker to bend again\./);
  });

  it("a holed topsail named is shifted for its spare", () => {
    const s = sailDrill();
    ours(s.clock.world).ship.sails["fore-topsail"]!.holes = 0.15;
    expect(say(s, "bend a new fore topsail")).toMatch(/Master: Aye aye, sir: a new fore topsail from the sail room\./);
  });
});
