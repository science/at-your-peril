/**
 * T187 item 2 (docs/review/mission-2-nights-played.md, choice 2): the passengers ordered in with no light seen from the
 * shore. The first lieutenant asks once whether to wait for it. To wait keeps the order till it shows (T247); to send her carries it out.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { lastSeenLantern } from "../../src/orders/lanterns.ts";
import { ours, type World } from "../../src/orders/world.ts";

const ASK = /First lieutenant: We've not had their light, sir\. Shall we wait for it\?/;
const LAND = "land the passengers at the cove";
/** The landing on the 29th, off the cove with the cutter in the water. */
function ready(): { s: Session; w: World; say: (l: string) => string } {
  const s = createSession(landingLevel(1, 29), { autoPause: "off" }), w = s.clock.world;
  const say = (line: string) => execute(s, line).join("\n");
  ours(w).ship.x = 0; ours(w).ship.y = 1400;
  say("hoist out the cutter");
  for (let i = 0; i < 12; i++) { if (w.officers.inquiry) say("no"); say("wait 1"); }
  if (w.officers.inquiry) say("no");
  return { s, w, say };
}
/** On to the hour of their light, off the cove, and the light seen as the watch sees it. */
function lit(p: { w: World; say: (l: string) => string }): void {
  Object.assign(ours(p.w).ship, { x: 0, y: 500 });
  p.w.t = p.w.lanterns![0]!.from + 60;
  for (let i = 0; i < 25 && !lastSeenLantern(p.w); i++) p.say(p.w.officers.inquiry ? "no" : "wait 1");
  if (p.w.officers.inquiry) p.say("no");
}
const sent = (w: World) => w.shoreParties!.find((p) => p.kind === "passengers")!.where !== "ship" || w.ships.length > 1 && !ours(w).boatRope;

describe("the passengers ordered in with no light seen (T187, 2)", () => {
  it("he asks whether to wait for it; yes waits, and the boat is not sent", () => {
    const p = ready();
    expect(p.say(LAND)).toMatch(ASK);
    expect(p.w.officers.inquiry?.kind).toBe("no-light");
    expect(p.say("yes")).toMatch(/First lieutenant: Aye aye, sir: we'll wait for their light\./);
    expect(p.w.officers.inquiry).toBeNull();
    expect(sent(p.w)).toBe(false);
  });

  // Found 2026-12-28 in the pilot's pool: the light showed a minute after "wait for it", and nobody said a word for the rest of the ebb.
  it("told to wait for it, he sends her when it shows, without being told again", () => {
    const p = ready();
    p.say(LAND);
    expect(p.say("wait for it")).toMatch(/we'll wait for their light\. The passengers will go in the cutter as soon as it shows/);
    p.say("wait 1");
    expect(sent(p.w)).toBe(false);
    p.w.lanterns![0]!.watch = { ...(p.w.lanterns![0]!.watch ?? { seen: 1 }), reported: p.w.t } as never;
    expect(p.say("wait 1")).toMatch(/Mr Lisle is (?:away|taking).*the passengers.*looks to be back by/s);
    expect(ours(p.w).boats.landAfter).toBeFalsy();
    expect(boatOfficerOf(boatVessel(p.w, "first-cutter"))?.landing?.how).toBe("land");
  });
  it("the cutter still on the booms, he has her out against it", () => {
    const s = createSession(landingLevel(1, 29), { autoPause: "off" }), w = s.clock.world, say = (l: string) => execute(s, l).join("\n");
    ours(w).ship.x = 0; ours(w).ship.y = 1400;
    expect(say(LAND)).toMatch(ASK);
    expect(say("wait for it")).toMatch(/I'll have the cutter out against it/);
    for (let i = 0; i < 12; i++) { if (w.officers.inquiry) say("no"); say("wait 1"); }
    expect(ours(w).boatRope?.vessel).toBe("first-cutter");
    expect(sent(w)).toBe(false);
    w.lanterns![0]!.watch = { ...(w.lanterns![0]!.watch ?? { seen: 1 }), reported: w.t } as never;
    say("wait 1");
    expect(boatOfficerOf(boatVessel(w, "first-cutter"))?.landing?.how).toBe("land");
  });
  it("recalled or belayed while he waits, she is not sent", () => {
    const p = ready();
    p.say(LAND); p.say("wait for it");
    expect(p.say("orders")).toMatch(/The cutter to land the passengers.*waits for their light/);
    expect(p.say("belay that")).toMatch(/Belay landing the passengers when their light shows, aye aye, sir/);
    expect(ours(p.w).boats.landAfter).toBeFalsy();
    p.w.lanterns![0]!.watch = { ...(p.w.lanterns![0]!.watch ?? { seen: 1 }), reported: p.w.t } as never;
    p.say("wait 1");
    expect(sent(p.w)).toBe(false);
  });

  it("the surf got up while they waited, he asks before he sends her", () => {
    const p = ready();
    p.say(LAND); p.say("wait for it");
    p.w.service!.capsize = 0.5; delete p.w.service!.risked;
    p.w.lanterns![0]!.watch = { ...(p.w.lanterns![0]!.watch ?? { seen: 1 }), reported: p.w.t } as never;
    p.say("wait 1");
    expect(p.w.officers.inquiry?.kind).toBe("surf-counsel");
    expect(sent(p.w)).toBe(false);
    p.say("risk it");
    p.say("wait 1");
    expect(boatOfficerOf(boatVessel(p.w, "first-cutter"))?.landing?.how).toBe("land");
  });

  // The boat went in with their light never answered, and nobody told the captain: his friends were not on the beach (the pilot's pool, 2026-12-28).
  it("the boat going in with their light unanswered, the first lieutenant asks to show them one, once", () => {
    const p = ready();
    lit(p);
    p.say(LAND);
    let said = "";
    for (let i = 0; i < 4 && p.w.officers.inquiry?.kind !== "light-unanswered"; i++) said += p.say(p.w.officers.inquiry ? "no" : "wait 1");
    expect(p.w.officers.inquiry?.kind).toBe("light-unanswered");
    expect(said).toMatch(/First lieutenant: We've not answered their light, sir, and the cutter's going in: they'll not know to come down to her\. Shall I show them one light\?/);
    expect(p.say("yes")).toMatch(/One light toward the shore, aye aye, sir/);
    expect(p.w.lanterns![0]!.answered).toBeDefined();
  });
  it("and told no, or answered already, he does not", () => {
    const p = ready();
    lit(p);
    p.say("answer with one light");
    expect(p.w.lanterns![0]!.answered).toBeDefined();
    p.say(LAND);
    for (let i = 0; i < 4; i++) { expect(p.w.officers.inquiry?.kind).not.toBe("light-unanswered"); p.say(p.w.officers.inquiry ? "no" : "wait 1"); }
  });

  it("ordered again before it shows, he asks again (T218): told to send her in, he asks no more", () => {
    const p = ready();
    p.say(LAND);
    p.say("wait for it");
    expect(p.say(LAND)).toMatch(ASK);
    expect(p.say("send her in")).toMatch(/Land the passengers at the cove, aye aye, sir/);
  });

  for (const line of ["no", "send her in", "no, send them in", "we'll not wait", "don't wait"]) {
    it(`"${line}" sends her at once`, () => {
      const p = ready();
      p.say(LAND);
      expect(p.say(line)).toMatch(/Land the passengers at the cove, aye aye, sir/);
    });
  }

  it("is not asked once the light has been seen", () => {
    const p = ready();
    p.w.lanterns![0]!.watch = { ...(p.w.lanterns![0]!.watch ?? { seen: 1 }), reported: p.w.t } as never;
    expect(p.say(LAND)).toMatch(/Land the passengers at the cove, aye aye, sir/);
  });
});
