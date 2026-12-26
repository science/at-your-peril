/**
 * The first test of the captain (T178 part 2; the user, 2026-12-21): "listen to your crew and the environment". On the
 * 28th, as she stands in, the master and the first lieutenant say what they see of the surf, and he asks whether to risk
 * the boat or come back tomorrow. To come back is the right answer, and ends the night with nothing counted.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, type LandingNight } from "../../src/cli/landing-level.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { knownPoint } from "../../src/orders/dead-reckoning.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";

const ASK = /First lieutenant: It'll be hard work to get the cutter through that surf, sir, and harder to get her off again\. Shall we risk it, or come back tomorrow\?/;
const MASTER_SEES = /Master: There's surf breaking white right across that beach, sir, and the wind's fresh in the west-northwest, setting the sea in on it\./;

interface Play { s: Session; w: World; say: (line: string) => string; said: () => string }

function play(night: LandingNight): Play {
  const s = createSession(landingLevel(1, night, "flood", night === 28 ? { rough: true } : {}), { scenario: "landing", seed: 1, autoPause: "normal" });
  s.clock.world.service!.lightAsked = true; // his question of the friends' light (T187, 2) is not what these test
  s.clock.world.officers.silenced.push("no-word-ashore"); // nor his offer of two lights before the night is left (T225, two-lights.test.ts)
  const log: string[] = [];
  return { s, w: s.clock.world, said: () => log.join("\n"), say: (line) => { const out = execute(s, line); log.push(`> ${line}`, ...out); return out.join("\n"); } };
}

/** Put `nm` north of the bay's origin (the cove lies a third of a mile south of it), the ship's handling not being what these test, and run on a little. */
function off(p: Play, nm: number): string {
  ours(p.w).ship.x = 0;
  ours(p.w).ship.y = nm * NAUTICAL_MILE;
  // A report may stop the clock (the land sighted): on until a minute is run or he has asked.
  const until = p.w.t + 60, out: string[] = [];
  for (let i = 0; i < 6 && p.w.t < until && p.w.officers.inquiry?.kind !== "surf-counsel"; i++) out.push(p.say("wait 1"));
  return out.join("\n");
}

/** The question open, as she stands in on the 28th. */
function asked(): Play {
  const p = play(28);
  p.say("have the cables bent");
  off(p, 1.5);
  expect(p.w.officers.inquiry?.kind, p.said()).toBe("surf-counsel");
  return p;
}

describe("the officers' counsel on the 28th (T178 part 2)", () => {
  it("is not given in the offing, and is given as she stands in: the master, then the first lieutenant's question", () => {
    const p = play(28);
    p.say("have the cables bent");
    expect(p.say("wait 2")).not.toMatch(/surf/);
    const said = off(p, 1.5);
    expect(said).toMatch(MASTER_SEES);
    expect(said).toMatch(ASK);
    expect(said.search(MASTER_SEES)).toBeLessThan(said.search(ASK));
    // What they see, never a figure or a chance.
    expect(said.split("\n").filter((l) => /surf/.test(l)).join(" ")).not.toMatch(/\d+(?:\.\d+)? ?(?:%|feet|metres|m\b)|chance|likely/);
    expect(p.s.clock.paused).toBe(true);
  });

  it("is given once: the clock run on with it unanswered, he does not say it all again", () => {
    const p = asked();
    p.say("steer north");
    const n = p.said().match(new RegExp(ASK, "g"))!.length;
    off(p, 1.5); off(p, 1.5);
    expect(p.said().match(new RegExp(ASK, "g"))!.length).toBe(n);
  });

  for (const line of ["come back tomorrow", "no", "not tonight", "we'll come back tomorrow night", "it's too rough, we'll try again tomorrow", "yes, come back tomorrow", "don't risk it", "we won't risk it", "tomorrow", "Stand off, and come back tomorrow."]) {
    it(`"${line}" ends the night as refused, she stands out to sea`, () => {
      const p = asked(), said = p.say(line);
      expect(p.w.service?.ended, said).toBe("refused");
      expect(said).toMatch(/Master: Aye aye, sir\. I'll stand her out to sea/);
      expect(said).toMatch(/quit/i);
      expect(p.w.officers.inquiry).toBeNull();
    });
  }

  for (const line of ["risk it", "yes", "we'll risk it", "we'll chance it tonight", "send her in"]) {
    it(`"${line}" lets the boat go in when she is ordered, and he does not ask again`, () => {
      const p = asked();
      p.say(line);
      expect(p.w.service?.ended).toBeUndefined();
      expect(p.w.officers.inquiry).toBeNull();
      expect(p.say("Mr Lisle, land the passengers at the cove")).toMatch(/Land the passengers at the cove, aye aye, sir/);
    });
  }

  it("left unanswered, it gives way to the master's warning that she is setting down on the shoal, and is asked again after (T187, 7)", () => {
    // Measured: made for the cove with the clock running on, she was hove to closer in than he reckoned, and took the
    // ground eleven minutes later with this question still open and his warning never heard.
    const s = createSession(landingLevel(2, 28, "flood", { rough: true }), { scenario: "landing", seed: 2, autoPause: "off" }), w = s.clock.world, heard: string[] = [];
    const until = (kind: string, minutes: number) => { for (let i = 0; i < minutes && w.officers.inquiry?.kind !== kind; i++) heard.push(...execute(s, "wait 1")); return w.officers.inquiry?.kind; };
    execute(s, "have the cables bent");
    execute(s, "keep the lead going");
    execute(s, "make for the cove");
    // Unsure of her place he asks first whether to sound his way in (T206); told no, she runs in as she did then.
    expect(until("sound-in", 20)).toBe("sound-in");
    execute(s, "no");
    expect(until("surf-counsel", 20)).toBe("surf-counsel");
    // He lies two miles off since T218: put in where she lay then, and he knowing it, she sets down on the shoal.
    Object.assign(ours(w).ship, { x: 0, y: 450 });
    knownPoint(w, 60, { kind: "fix" });
    // Knowing her place he would now take her out again to where he means to lie (his route kept to his reckoning, T224): she lies here.
    issueOrder(w, { kind: "heave-to" });
    expect(until("setting-down", 20), heard.join("\n")).toBe("setting-down");
    expect(ours(w).ship.aground).toBeFalsy();
    execute(s, "yes");
    expect(until("surf-counsel", 20)).toBe("surf-counsel");
  });

  it("a question or another order is not taken for an answer", () => {
    const p = asked();
    p.say("what would you advise?");
    expect(p.w.service?.ended).toBeUndefined();
    p.say("steer north");
    expect(p.w.service?.ended).toBeUndefined();
  });

  it("the boat ordered away with the question unanswered, he asks first; risk it then sends her", () => {
    const p = asked();
    p.say("steer north");
    const said = p.say("Mr Lisle, land the passengers at the cove");
    expect(said).toMatch(ASK);
    expect(said).not.toMatch(/aye aye/);
    expect(p.w.officers.inquiry?.kind).toBe("surf-counsel");
    expect(p.say("risk it")).toMatch(/Land the passengers at the cove, aye aye, sir/);
  });

  it("come back tomorrow is an order too, before he has asked", () => {
    const p = play(28);
    expect(p.say("we'll come back tomorrow")).toMatch(/stand her out to sea/);
    expect(p.w.service?.ended).toBe("refused");
  });

  it("his reminders do not urge the boat on while he waits for the answer (played, 2026-12-21)", () => {
    const p = asked();
    const step = () => landingStep(p.w)!;
    expect(step().aim).toBe("Tell the first lieutenant whether to risk the boat in the surf, or come back tomorrow.");
    expect(step().remind).toBeUndefined();
    p.say("steer north");
    expect(step().remind).toBe("The surf's no better, sir: do we go in, or come back tomorrow? (land the passengers at the cove; or come back tomorrow)");
    p.say("land the passengers at the cove");
    p.say("risk it");
    expect(step().aim).not.toMatch(/risk/);
  });

  it("the order ends the night with another officer's question open (played, 2026-12-21: the lead and the chart)", () => {
    const p = play(28);
    p.w.officers.inquiry = { kind: "no-bottom-where-chart", role: "master", nature: "danger", facts: { chart: "13" }, proposal: { kind: "deep-sea-lead" }, at: p.w.t, matter: "test", offered: true };
    p.say("come back tomorrow");
    expect(p.w.service?.ended).toBe("refused");
    expect(p.w.officers.inquiry).toBeNull();
  });
});

describe("the 29th: not good, but it can be done", () => {
  it("both say so as she stands in, and ask nothing", () => {
    const p = play(29);
    p.say("have the cables bent");
    const said = off(p, 1.5);
    expect(said).toMatch(/Master: There's some surf yet on that beach, sir, but the wind's light in the west and the sea's going down\./);
    expect(said).toMatch(/First lieutenant: It's not good, sir, but it can be done: the cutter can be run in stern-first, and they'll get wet\./);
    expect(p.w.officers.inquiry?.kind).not.toBe("surf-counsel");
    expect(off(p, 1.4)).not.toMatch(/it can be done/);
  });

  it("come back tomorrow: the master doubts tomorrow will be better, and asks; yes leaves it, no stays", () => {
    const p = play(29);
    const said = p.say("come back tomorrow");
    expect(said).toMatch(/Master: The glass is falling, sir, and I doubt we'll get a better night than this\. Shall we leave it for tonight all the same\?/);
    expect(p.w.service?.ended).toBeUndefined();
    expect(p.say("no")).toMatch(/Master: Aye aye, sir\. We'll stand on with it, then\./);
    expect(p.w.service?.ended).toBeUndefined();
    p.say("come back tomorrow");
    p.say("yes");
    expect(p.w.service?.ended).toBe("refused");
  });
});

describe("the captain asks how the surf is (T187, 4)", () => {
  const TOO_FAR = "Master: It's too far off to tell yet, sir: we must stand in nearer the beach to see it.";

  it("too far off to tell yet, then in the words of the counsel: the bad night and the fair one", () => {
    const p = play(28);
    p.say("have the cables bent");
    ours(p.w).ship.y = 3 * NAUTICAL_MILE;
    expect(p.say("how is the surf?")).toBe(TOO_FAR);
    off(p, 1.5);
    const said = p.say("how is the surf?");
    expect(said).toMatch(MASTER_SEES);
    expect(said).toMatch(/First lieutenant: It'll be hard work to get the cutter through that surf, sir, and harder to get her off again\.$/);
    expect(p.w.officers.inquiry?.kind).toBe("surf-counsel"); // a question of his own is no answer, and his stands
    const fair = play(29);
    fair.say("have the cables bent");
    off(fair, 1.5);
    const its = fair.say("what's the surf like on that beach?");
    expect(its).toMatch(/Master: There's some surf yet on that beach, sir, but /);
    expect(its).toMatch(/First lieutenant: It's not good, sir, but it can be done: the cutter can be run in stern-first, and they'll get wet\.$/);
  });

  for (const line of ["how's the surf?", "what is the surf like?", "is there much surf?", "can we land in this surf?", "can the boat get through the surf?", "is it too rough to land?", "how is the beach?"]) {
    it(`"${line}" is the same question`, () => {
      const p = play(28);
      ours(p.w).ship.y = 3 * NAUTICAL_MILE;
      expect(p.say(line)).toBe(TOO_FAR);
    });
  }

  it("with no beach to speak of, he says so", () => {
    const s = createSession(anchorageLevel(1), { autoPause: "off" });
    expect(execute(s, "how is the surf?").join("\n")).toBe("Master: We've nobody to send to a beach here, sir.");
  });

  it("his advice speaks of it: not to be made out yet, then what it is", () => {
    const p = play(29);
    p.w.levelOrders!.sent = true; // his offer to make for the cove answered (stand-in-offer.ts)
    p.say("have the cables bent");
    ours(p.w).ship.y = 3 * NAUTICAL_MILE;
    expect(p.say("what would you advise?")).toMatch(/I can't tell the surf from here\.$/);
    off(p, 1.5);
    expect(p.say("what would you advise?")).toMatch(/There's some surf on the beach, but the boat can be run in\.$/);
  });
});
