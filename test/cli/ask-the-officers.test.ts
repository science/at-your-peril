/**
 * Plain first advice (tickets.md T262; the user, 2026-12-28): the captain is told once, as a level opens, that his officers may be asked; both
 * ways of asking are understood by the lexicon in every level; and in the first command and in thick weather the answer is a plain step, to
 * close with the enemy's warships and sink or capture them, and never the cleverer way of taking the merchants first.
 */
import { describe, expect, it } from "vitest";
import { ASK_HINT, startLevel, type LevelOptions } from "../../src/cli/game.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { askTold, type CareerStore } from "../../src/cli/saves.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { knowTheFrench } from "../support/briefed.ts";
import { CABLE } from "../../src/core/units.ts";

const ASKED = ["what do I do now?", "I'd welcome your advice on our situation"];
const NOTHING = /She's doing very well as she is, sir/;

function start(level: string, o: Partial<LevelOptions> = {}): { session: Session; lines: string[] } {
  const r = startLevel(level, { seed: 1, autoPause: "off", station: null, save: null, replay: null, par: false, ...o });
  if ("error" in r) throw new Error(r.error);
  return r;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const hints = (lines: readonly string[]) => lines.join("\n").split(ASK_HINT).length - 1;

describe("asking the officers what to do", () => {
  for (const level of Object.keys(SCENARIOS)) {
    it(`${level}: both ways are understood, and the hint is shown only where they have an answer`, () => {
      const { lines } = start(level), answers = ASKED.map((q) => say(start(level).session, q));
      for (const a of answers) expect(a).not.toMatch(/don't understand|Which vessel/);
      const have = answers.map((a) => !NOTHING.test(a));
      expect(have[0], answers.join("\n")).toBe(have[1]);
      expect(hints(lines)).toBe(have[0] && SCENARIOS[level]!.kind !== "lesson" ? 1 : 0); // in a lesson the book says it
    });
  }

  it("is a line of its own, in the words that are understood", () => {
    expect(ASK_HINT).not.toContain("\n");
    for (const q of ASKED) expect(ASK_HINT).toContain(q);
  });

  it("other ways of asking for advice", () => {
    for (const q of ["I would welcome your advice", "I'd be glad of your advice, Mr Penhallow", "I'd value your opinion on our situation", "what is your advice on our situation?", "advise me on our situation",
      "I'd like your advice on what to do next", "your advice on how to proceed, master?"]) {
      expect(say(start("first-command").session, q), q).toMatch(/close with the warships/);
    }
  });

  it("once in a career: told, it is not told again", () => {
    let kept: Career = newCareer("James Darrow");
    const store: CareerStore = { where: "(memory)", load: () => kept, save: (c) => { kept = c; } };
    expect(askTold(store)).toBe(false);
    expect(store.load()!.taught).toEqual(["ask"]);
    expect(askTold(store)).toBe(true);
    expect(askTold(null)).toBe(false);
  });

  it("nor when the career has been told already", () => {
    expect(hints(start("landing", { askTold: true }).lines)).toBe(0);
  });
});

describe("the first command: a plain first step", () => {
  /** The escorts brought near and made out. */
  function near(): Session {
    const { session } = start("first-command"), w = session.clock.world, us = ours(w).ship;
    for (const [id, x] of [["vigilante", 10], ["furet", 13]] as const) Object.assign(w.ships.find((v) => v.id === id)!.ship, { x: us.x + x * CABLE, y: us.y + 8 * CABLE });
    say(session, "wait 5");
    w.officers.inquiry = null;
    return session;
  }

  it("at the start: close with the warships, and sink or capture them; not yet made out", () => {
    for (const q of ASKED) {
      const said = say(start("first-command").session, q);
      expect(said, q).toContain("We could close with the warships, sir, and sink or capture them. We must stand nearer first, to make out which of these sails they are. (steer NE)");
      expect(said, q).not.toMatch(/merchant|chasse|prize|first command|Leave her till last/i);
    }
  });

  it("made out, the nearer is named, with where she lies and the order that does it", () => {
    const s = near(), said = say(s, ASKED[0]!);
    expect(said).toMatch(/We could close with the warships, sir, and sink or capture them\. The \S+ bears [a-z -]+, about [a-z ]+\. \(close the \S+\)/);
    const order = /\((close the \S+)\)/.exec(said)![1]!;
    expect(say(s, order)).toMatch(/^Mr .*Close /);
  });

  it("one beaten, the other is what is left of them; both, the orders as before", () => {
    const s = near(), w = s.clock.world, beat = (id: string) => { rulingsOf(w.ships.find((v) => v.id === id)!).beaten = { t: w.t, why: "men" }; };
    beat("vigilante");
    expect(say(s, ASKED[0]!)).toMatch(/We could close with the Furet, sir, and sink or capture her\./);
    beat("furet");
    expect(say(s, ASKED[0]!)).not.toMatch(/sink or capture/);
  });

  it("already closing her, he does not propose it again", () => {
    const s = near();
    say(s, "close the Vigilante");
    expect(say(s, ASKED[0]!)).toMatch(/We're closing the Vigilante now, sir\. We should have the people at quarters before we're in shot\. \(beat to quarters\)/);
    say(s, "beat to quarters");
    expect(say(s, ASKED[0]!)).toMatch(/We're closing the Vigilante now, sir, to sink or capture her\./);
  });
});

/** The stranger's three plays of the first mission (docs/review/mission-1-newcomer.md): the advice was stale, or led nowhere. */
describe("the first command: a plain step in the fight, and after it", () => {
  /** The Vigilante so far off, our people at quarters, both French known by name. */
  function at(cables: number): { s: Session; put: (id: string, x: number, y: number) => void } {
    const s = knowTheFrench(start("first-command").session), w = s.clock.world, us = ours(w).ship;
    const put = (id: string, x: number, y: number) => { Object.assign(w.ships.find((v) => v.id === id)!.ship, { x: us.x + x * CABLE, y: us.y + y * CABLE }); };
    put("vigilante", cables, 0); put("furet", 20, 8);
    say(s, "hoist our colours");
    say(s, "beat to quarters");
    say(s, "wait 1");
    w.officers.inquiry = null;
    return { s, put };
  }
  const now = (s: Session) => say(s, ASKED[0]!);

  it("she's within our reach and the guns have no orders for her: engage her, whether or not we were told to close", () => {
    const { s } = at(2);
    expect(now(s)).toMatch(/The Vigilante is within reach of our guns, sir\. We should engage her\. \(engage the Vigilante\)/);
    say(s, "close the Vigilante");
    expect(now(s)).toContain("(engage the Vigilante)");
    say(s, "engage the Vigilante");
    expect(now(s)).toMatch(/clearing for action, sir: \S+ minutes more, and we'll engage the Vigilante\./);
    for (const v of [ours(s.clock.world)]) v.quarters!.readyAt = s.clock.world.t;
    stepWorld(s.clock.world);
    say(s, "engage the Vigilante");
    expect(now(s)).toMatch(/We're engaging the Vigilante now, sir/);
  });

  it("told to close her, and she draws away: he says so", () => {
    const { s } = at(8), w = s.clock.world, her = w.ships.find((v) => v.id === "vigilante")!;
    say(s, "close the Vigilante");
    Object.assign(her.ship, { heading: 90, u: 4, v: 0 }); Object.assign(ours(w).ship, { heading: 270, u: 2 });
    stepWorld(w); keepKnown(w, ours(w));
    expect(now(s)).toMatch(/standing after the Vigilante, sir, but she's drawing away from us/);
  });

  it("lost to sight: where she was last seen, and the course for it; steered, he says so and proposes nothing", () => {
    const { s, put } = at(8);
    put("vigilante", 900, 0); put("furet", 920, 0);
    for (const v of s.clock.world.ships.slice(1)) if (!["vigilante", "furet"].includes(v.id)) v.ship.y += 900 * CABLE;
    keepKnown(s.clock.world, ours(s.clock.world)); say(s, "wait 5"); s.clock.world.officers.inquiry = null;
    const said = now(s), order = /\((steer [NESWby ]+)\)/.exec(said);
    expect(said).toMatch(/was last seen [a-z -]+, about [a-z -]+ from here\. \(steer/);
    say(s, order![1]!); say(s, "wait 1"); s.clock.world.officers.inquiry = null;
    expect(now(s)).toMatch(/from here, and we're steering for it\./);
  });

  it("his own question of where to look for them still open: that again, and no other plan beside it", () => {
    const { s, put } = at(8), w = s.clock.world;
    keepKnown(w, ours(w));
    for (const v of w.ships.slice(1)) put(v.id, 900, 0);
    w.t += 3700; keepKnown(w, ours(w));
    for (let i = 0; i < 600 && w.officers.inquiry?.kind !== "convoy-lost"; i++) { w.officers.inquiry = null; stepWorld(w); }
    expect(now(s)).toMatch(/Nothing has been seen of the convoy .+ Shall we steer/);
    expect(say(s, "yes")).toMatch(/Aye aye, sir/);
  });

  it("one that has struck and has none of our people in her, with no enemy by: a boat to her, or closed first", () => {
    const { s, put } = at(3), w = s.clock.world;
    rulingsOf(w.ships.find((v) => v.id === "vigilante")!).beaten = { t: w.t, why: "men" };
    Object.assign(w.convoy!.vessels.find((x) => x.id === "vigilante")!, { state: "struck", struckAt: w.t });
    put("furet", 25, 8); keepKnown(w, ours(w));
    expect(now(s)).toContain("The Vigilante has struck, sir, and is not ours until we've people in her. (send the cutter to take possession of the Vigilante)");
    put("vigilante", 9, 0); keepKnown(w, ours(w));
    expect(now(s)).toMatch(/The Vigilante has struck, sir, and has none of our people in her yet\. She bears .+\(close the Vigilante\)/);
  });
});

describe("thick weather: a plain first step", () => {
  it("with nothing in sight, the buoy; a strange sail, close and see; made out French, sink or capture her", () => {
    const { session: s } = start("thick-weather"), w = s.clock.world, us = ours(w).ship, brig = w.ships.find((v) => v.id === "sylphe")!;
    expect(say(s, ASKED[0]!)).toMatch(/We could stand on for the buoys, sir, and keep a sharp lookout\. \(make for No\. 1 buoy\)/);
    const standing = start("thick-weather").session;
    say(standing, "make for No. 1 buoy");
    expect(say(standing, ASKED[0]!)).toMatch(/We're standing for No\. 1 buoy now, sir, and keeping a sharp lookout\./);
    for (let i = 0; i < 4 && !ours(w).known?.list.sylphe; i++) say(s, "wait 10"); // the masthead's, far off
    expect(say(s, ASKED[0]!)).toMatch(/There's a strange sail to the .+, about .+ off, sir\. We could close with her, and see what she is\. \(close the .+\)/);
    Object.assign(brig.ship, { x: us.x - 4 * CABLE, y: us.y - 6 * CABLE });
    w.visibility = undefined;
    say(s, "wait 6");
    expect(say(s, ASKED[0]!)).toMatch(/We could close with the .+, sir, and sink or capture her\./);
  });
});
