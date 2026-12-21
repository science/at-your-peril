/**
 * The con (docs/design/the-con.md, C1, C2, C4): the master says who has the helm, the sails or the
 * ship each time it changes hands; he can be asked who has them and what he intends; and when he
 * hands back what he held because his task is done, the game stops for the captain.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { conOf } from "../../src/orders/con.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";

const hoy = (autoPause: "off" | "normal" | "aggressive" = "off") => createSession(SCENARIOS.hoy!.create(1), { autoPause });
/** Run the game to `t` (or until it stops), and return what was said on the way. */
const run = (s: Session, t: number) => {
  const said: string[] = [];
  while (s.clock.world.t < t && !s.clock.paused) { runTo(s.clock, Math.min(t, s.clock.world.t + 10)); said.push(...tick(s, 0)); }
  return said;
};
const hands = (s: Session) => { const c = conOf(s.clock.world); return `${c.helm} ${c.sails}`; };

describe("who has the helm and the sails", () => {
  it("each kind of order leaves them with the captain or the master", () => {
    const s = hoy(), w = s.clock.world;
    expect(hands(s)).toBe("captain captain");
    issueOrder(w, { kind: "carry-sail" });
    expect(hands(s)).toBe("captain master");
    issueOrder(w, { kind: "steer", heading: 240 });
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    // A plan named is the master's to keep, with the plan his ceiling (T160).
    expect(conOf(w)).toMatchObject({ helm: "captain", sails: "master", sailWork: "plan" });
    run(s, 600);
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    expect(conOf(w)).toMatchObject({ helm: "captain", sails: "master", sailWork: "her-speed" });
    issueOrder(w, { kind: "match-course", target: "hoy", name: "the hoy" });
    expect(conOf(w)).toMatchObject({ helm: "master", sails: "master", helmWork: "her-course", sailWork: "her-speed" });
    issueOrder(w, { kind: "steer", heading: 270 });
    expect(hands(s)).toBe("captain master");
    issueOrder(w, { kind: "keep-speed", kn: 5 });
    expect(conOf(w)).toMatchObject({ helm: "captain", sails: "master", sailWork: "own-speed" });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "station", at: { astern: 185.2 } });
    expect(conOf(w)).toMatchObject({ helm: "master", sails: "master", helmWork: "station", sailWork: "station" });
    issueOrder(w, { kind: "steer", heading: 270 });
    expect(hands(s)).toBe("captain master");
    issueOrder(w, { kind: "lay-aboard", target: "hoy", name: "the hoy" });
    expect(conOf(w)).toMatchObject({ helm: "master", sails: "master", helmWork: "alongside", sailWork: "alongside" });
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    expect(hands(s)).toBe("captain master");
    issueOrder(w, { kind: "sail-course" });
    expect(conOf(w)).toMatchObject({ helm: "master", sails: "master", helmWork: "route", sailWork: "plan" });
    issueOrder(w, { kind: "heave-to" });
    expect(hands(s)).toBe("captain captain");
  });

  it("a tack, a wear or heaving to that the captain orders takes the helm from a course round marks", () => {
    for (const kind of ["tack", "wear", "heave-to"] as const) {
      const s = createSession(SCENARIOS.triangle!.create(1), { autoPause: "off" }), w = s.clock.world;
      issueOrder(w, { kind: "make-sail", preset: "topsails" });
      issueOrder(w, { kind: "sail-course" });
      run(s, 120);
      expect(conOf(w).helmWork).toBe("route");
      issueOrder(w, { kind });
      expect(conOf(w).helm, kind).toBe("captain");
      expect(ours(w).crew.route, kind).toBeNull();
    }
  });

  it("heaving to takes the sails as well, from a speed he was keeping or all the sail she'll bear", () => {
    for (const sail of [{ kind: "keep-speed", kn: 4 }, { kind: "carry-sail" }] as const) {
      const s = hoy(), w = s.clock.world;
      issueOrder(w, { kind: "make-sail", preset: "topsails" });
      issueOrder(w, sail);
      expect(conOf(w).sails).toBe("master");
      issueOrder(w, { kind: "heave-to" });
      expect(hands(s), sail.kind).toBe("captain captain");
    }
  });
});

describe("the master says so when it changes hands", () => {
  it("in the reply to the order that caused it, and not when no holder changes", () => {
    const s = hoy();
    expect(execute(s, "set all sail she'll bear")).toEqual(["Master: Aye aye, sir. I'll carry all the sail she'll bear, and shift it as the wind serves. I have the sails, sir."]);
    expect(execute(s, "set course 240")).toEqual(["Master: Aye aye, sir."]);
    expect(execute(s, "set topsails")).toEqual(["Master: Aye aye, sir: topsails. All hands to shorten sail."]);
    run(s, 600);
    expect(execute(s, "match speed with the hoy")).toEqual(["Master: Match the hoy's speed, aye aye, sir. I make her four knots, steering W by N."]);
    // He takes the helm as well: the ship is his, and he says what he means to do with her.
    expect(execute(s, "match course with the hoy")).toEqual(["Master: Steer the hoy's course, aye aye, sir. I have the ship now, sir. I intend to steer the hoy's course and hold her speed with the sails."]);
    expect(execute(s, "larboard 4")).toEqual(["Master: Aye aye, sir. I leave off steering the hoy's course: the helm is yours, sir; I keep the sails."]);
    // From one piece of his sail work to another: no holder changes.
    expect(execute(s, "make five knots")).toEqual(["Master: Make five knots, aye aye, sir. I leave off matching the hoy's speed."]);
    expect(execute(s, "keep station a cable astern of the hoy")).toEqual(["Master: Keep station a cable astern of the hoy, aye aye, sir. I have the ship now, sir."]);
    expect(execute(s, "set course 270")).toEqual(["Master: Aye aye, sir. I leave off keeping station on the hoy: the helm is yours, sir; I keep the sails."]);
    expect(execute(s, "lay the hoy aboard")[0]).toMatch(/^Master: Lay the hoy aboard, aye aye, sir\. I have the ship now, sir\. Her weather side: /);
  });

  it("taking the ship is said after an order read back, and at the end of any other reply", () => {
    const s = hoy();
    execute(s, "set course 240");
    execute(s, "set topsails");
    run(s, 600);
    // Both at once: the orders read back are the whole of it.
    expect(execute(s, "match course and speed with the hoy")).toEqual(["Master: Match the hoy's speed, aye aye, sir. And steer the hoy's course. I have the ship now, sir. I make her four knots, steering W by N."]);
    execute(s, "set topsails");
    expect(execute(s, "set all sail she'll bear")).toEqual(["Master: Aye aye, sir. I'll carry all the sail she'll bear, and shift it as the wind serves."]);
    expect(execute(s, "belay carrying sail")[0]).toMatch(/The sails are yours, sir; I keep the helm\.$/);
  });

  it("when his task is done and he hands the helm back, the game stops under normal auto-pause", () => {
    const s = hoy("normal"), w = s.clock.world;
    execute(s, "set topsails");
    expect(execute(s, "beat to north-east 0.5 miles")[0]).toMatch(/I have the ship now, sir\. I intend to beat to NE, 5 cables and carry what serves her, and no more than topsails\.$/);
    const said: string[] = [];
    for (let i = 0; i < 20 && conOf(w).helm === "master"; i++) { said.push(...run(s, w.t + 600)); execute(s, w.officers.inquiry ? "no" : "resume"); }
    expect(conOf(w).helm).toBe("captain");
    expect(said.filter((l) => /The helm is yours, sir/.test(l))).toHaveLength(1);
    expect(said.at(-1)).toMatch(/The helm is yours, sir: she steers /);
  });

  it("a step of a sequence the captain gave says it, and the game runs on", () => {
    const s = hoy("normal"), w = s.clock.world;
    execute(s, "set topsails");
    run(s, 600);
    const first = execute(s, "wear, then match course with the hoy");
    expect(first[0]).not.toMatch(/I have the helm/);
    const said: string[] = [];
    for (let i = 0; i < 20 && !ours(w).crew.herCourse; i++) { said.push(...run(s, w.t + 60)); if (s.clock.paused) execute(s, "resume"); }
    const line = said.find((l) => /I have the ship now, sir/.test(l));
    expect(line).toBeDefined();
    // Nothing stopped the game for it.
    expect(s.clock.interrupt?.type).not.toBe("HandsChanged");
  });
});

describe("the captain asks", () => {
  it("who has the helm", () => {
    const s = hoy();
    execute(s, "set course 240");
    execute(s, "set topsails");
    expect(execute(s, "who has the helm?")).toEqual(["Master: The helm is yours, sir; I have the sails. I intend to carry what serves her, and no more than topsails."]);
    run(s, 600);
    execute(s, "match speed with the hoy");
    expect(execute(s, "who has the con")).toEqual(["Master: The helm is yours, sir; I have the sails. I intend to hold the hoy's speed with the sails."]);
    execute(s, "match course with the hoy");
    expect(execute(s, "who has the ship?")).toEqual(["Master: I have the ship, sir. I intend to steer the hoy's course and hold her speed with the sails."]);
  });

  it("the status report says it in a line", () => {
    const s = hoy();
    execute(s, "set course 240");
    execute(s, "set topsails");
    expect(execute(s, "status")).toContain("Con: helm the captain (steer SW by W); sails the master (carry what serves her, and no more than topsails)");
    run(s, 600);
    execute(s, "match speed with the hoy");
    expect(execute(s, "status")).toContain("Con: helm the captain (steer SW by W); sails the master (hold the hoy's speed)");
    execute(s, "keep station a cable astern of the hoy");
    expect(execute(s, "status")).toContain("Con: the master has the ship (keep station a cable astern of the hoy)");
  });

  it("what the master intends", () => {
    const s = hoy();
    execute(s, "set course 240");
    expect(execute(s, "master, what are your intentions?")).toEqual(["Master: I have no intentions of my own, sir: you have the ship. Your orders stand: steer SW by W."]);
    execute(s, "set topsails");
    run(s, 600);
    execute(s, "give us a knot on the hoy");
    expect(execute(s, "what do you intend")).toEqual(["Master: Sir, I intend to hold a knot over the hoy's speed with the sails. The helm is yours."]);
    execute(s, "make five knots");
    expect(execute(s, "what are your intentions")).toEqual(["Master: Sir, I intend to hold five knots with the sails. The helm is yours."]);
    execute(s, "keep station a cable astern of the hoy");
    expect(execute(s, "your intentions, master?")).toEqual(["Master: Sir, I intend to keep station a cable astern of the hoy."]);
    execute(s, "lay the hoy aboard");
    expect(execute(s, "what are you about, master")[0]).toMatch(/^Master: Sir, I intend to .*lay her aboard\.$/);
  });
});
