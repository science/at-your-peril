/**
 * Weighing head to wind (T254; the user, 2026-12-28: "I'm ok with sweeps to turn her - that's something the master can notice
 * and suggest when the captain calls to weigh anchor while headed by the wind"). With no room to leeward for her to pay off in,
 * the master offers to turn her head with the sweeps before the anchor is off the bottom. Yes gets them out, turns her and then
 * weighs; no weighs as ordered. In open water he says nothing, and he asks once.
 */
import { judge, openJudgements, startJudging } from "../../src/orders/judged.ts";
import { judgedState } from "../../src/present/judged-words.ts";
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { norm180 } from "../../src/core/angles.ts";
import { aimAbout, ANCHORS } from "../../src/orders/kept.ts";
import { weighedEarly } from "../../src/orders/channel.ts";
import { boatInPlace, boatVessel } from "../../src/orders/boats.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { castOff, makeFast } from "../../src/orders/berths.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { bothOut, sessionOf } from "../support/pool.ts";
import { keptWorld } from "../support/kept.ts";
import { CUTTER, JOLLY, LAUNCH, threeInTow } from "../support/three-in-tow.ts";
import { noRoom, turningToWeigh, turnTo } from "../../src/orders/turn-first.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { aimsInHand } from "../../src/present/aims-in-hand.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { ours, type World } from "../../src/orders/world.ts";
import type { Coast } from "../../src/coast/coast.ts";
import { anchorage, bandX, rideFor, riding } from "./support.ts";

/** The test anchorage with a bank awash wherever `shoal` says, by the metres east and north of the anchor. */
function banked(shoal: (east: number, north: number) => boolean): Coast {
  const c = anchorage(), depth = c.depth.slice();
  for (let j = 0; j < c.rows; j++) for (let i = 0; i < c.cols; i++) {
    if (shoal(c.x0 + (i + 0.5) * c.cell - bandX("sand"), c.y0 + (j + 0.5) * c.cell)) depth[j * c.cols + i] = 10;
  }
  return { ...c, depth };
}
const started = keptWorld(() => threeInTow());
const holdingNow = (w: World) => tackleOf(ours(w)).filter((a) => a.where === "down" && !a.lead);
const TO_LEEWARD = (east: number) => east >= 150;

/** The sloop riding to her best bower, head to a west wind. */
function atAnchor(shoal: (east: number, north: number) => boolean = TO_LEEWARD, o: { windKn?: number; sea?: number } = {}) {
  const { w, v, a } = riding({ windKn: o.windKn ?? 10, scope: 5, sea: o.sea ?? 0.4 });
  w.coast = banked(shoal);
  rideFor(w, 5);
  const s = createSession(w, { autoPause: "off" });
  return { w, v, a, s, say: (l: string) => execute(s, l).join("\n") };
}
const ASKS = /^Master: She lies head to wind, sir, and there's shoal water .* to the [a-z -]+ of her: .* Shall I get the sweeps out, and turn her head to ([a-z -]+) before I weigh\? \(yes; or no, and I'll weigh her as she lies\)$/m;
/** On till the anchor is off the bottom, and what was said. */
function tillAweigh(p: ReturnType<typeof atAnchor>, most = 60): string {
  let said = "";
  for (let i = 0; i < most && p.a.where === "down"; i++) said += `\n${p.say("wait 1")}`;
  return said;
}
const offHead = (p: ReturnType<typeof atAnchor>, to: number) => Math.abs(norm180(p.v.ship.heading - to));

describe("weighing head to wind with a bank to leeward", () => {
  it("he asks before the capstan is manned, and names the course", () => {
    const p = atAnchor(), said = p.say("weigh anchor");
    expect(said).toMatch(ASKS);
    expect(p.w.officers.inquiry).toMatchObject({ kind: "turn-first", role: "master", proposal: { kind: "sweeps", work: "out" } });
    expect(p.a.work).toBeUndefined();
  });

  it("yes: the sweeps out, her head round before the anchor is off the bottom, and then weighed", () => {
    const p = atAnchor();
    p.say("weigh anchor");
    const yes = p.say("yes"), to = aimAbout(p.w, ANCHORS)!.heading!;
    expect(yes).toMatch(/^Master: Out sweeps, aye aye, sir\. I'll heave the cable in short and bring her head round to [a-z -]+, and weigh as soon as she's round\.$/m);
    expect(aimsInHand(p.w)[0]!.words).toMatch(/^To weigh, with her head turned first to /);
    const said = tillAweigh(p);
    expect(said).toMatch(/Master: Her head's round to [a-z -]+, sir\. I'm heaving up the anchor now/);
    expect(p.a.where).not.toBe("down");
    expect(offHead(p, to)).toBeLessThan(34);
    p.say("wait 10");
    expect(p.v.ship.aground).toBeFalsy();
  });

  it("no: weighed as ordered, and not asked again of the same weighing", () => {
    const p = atAnchor();
    p.say("weigh anchor");
    expect(p.say("no")).toMatch(/First lieutenant: Man the capstan, aye aye, sir/);
    expect(p.a.work).toMatchObject({ kind: "heave", weigh: true });
    p.say("belay weighing");
    expect(p.say("weigh anchor")).toMatch(/Man the capstan/);
    expect(p.w.officers.inquiry).toBeNull();
  });

  it("weigh anchor, then steer north: the course ordered is the one he would turn her to, and she is got under way on it", () => {
    const p = atAnchor(), said = p.say("weigh anchor, then steer north");
    expect(ASKS.exec(said)?.[1], said).toBe("north");
    expect(said.match(/Shall I/g)).toHaveLength(1);
    expect(p.say("yes")).toMatch(/weigh as soon as she's round, then steer N\./);
    tillAweigh(p);
    p.say("wait 12");
    expect(p.v.ship.aground).toBeFalsy();
    expect(offHead(p, 0)).toBeLessThan(12);
    expect(p.v.ship.u).toBeGreaterThan(1);
  });

  it("weigh anchor, then steer north, and no: both as ordered", () => {
    const p = atAnchor();
    p.say("weigh anchor, then steer north");
    expect(p.say("no")).toMatch(/Man the capstan.*steer N, as soon as the anchor's up/s);
    expect(p.v.afterWeigh?.[0]).toMatchObject({ kind: "steer", heading: 0 });
  });

  it("get her under way at anchor, and a course ordered there and the offer to weigh taken: he asks the same", () => {
    const p = atAnchor();
    expect(p.say("get her under way")).toMatch(ASKS);
    expect(p.say("no")).toMatch(/I'll weigh first: .* then get her under way/);
    const q = atAnchor();
    q.say("steer north");
    expect(q.say("yes")).toMatch(ASKS);
    expect(q.say("yes")).toMatch(/weigh as soon as she's round, then steer N\./);
    expect(aimAbout(q.w, ANCHORS)).toMatchObject({ want: "weigh", heading: 0, then: [{ kind: "steer" }] });
  });

  it("the sweeps out already, he offers the turn alone; her head being turned, he asks nothing", () => {
    const p = atAnchor();
    p.say("out sweeps");
    p.v.crew.helm.order = { kind: "rudder", angle: 0 };
    expect(p.say("weigh anchor")).toMatch(/Shall I turn her head to [a-z -]+ with the sweeps before I weigh\?/);
    const q = atAnchor();
    q.say("out sweeps");
    q.say("steer north");
    expect(q.say("weigh anchor")).toMatch(/Man the capstan/);
  });
});

describe("while she is being turned", () => {
  const turning = () => { const p = atAnchor(); p.say("weigh anchor"); p.say("yes"); return p; };
  it("belay weighing stops it, and she rides as she is", () => {
    const p = turning();
    p.say("belay weighing");
    expect(aimAbout(p.w, ANCHORS)).toBeUndefined();
    p.say("wait 20");
    expect(p.a.where).toBe("down");
  });
  it("weigh anchor again: weighed at once, as she lies", () => {
    const p = turning();
    expect(p.say("weigh anchor")).toMatch(/Man the capstan/);
    expect(aimAbout(p.w, ANCHORS)).toBeUndefined();
    expect(p.a.work).toMatchObject({ weigh: true });
  });
  it("the sweeps laid in: he says that she is at anchor yet", () => {
    const p = turning();
    p.say("in sweeps");
    expect(p.say("wait 1")).toMatch(/Master: She's not being turned now, sir, and we're at anchor yet\. \(weigh anchor/);
    expect(p.a.where).toBe("down");
  });
  it("sail or a passage ordered waits till she is free", () => {
    const p = turning();
    expect(p.say("get her under way on the larboard tack")).toMatch(/as soon as the anchor's up/);
    expect(aimAbout(p.w, ANCHORS)?.then?.[0]?.kind).toBe("under-way");
  });
  it("another course: that is where she is turned, and then weighed", () => {
    const p = turning();
    p.say("steer north");
    tillAweigh(p);
    expect(offHead(p, 0)).toBeLessThan(34);
  });
});

describe("he does not nag", () => {
  const weighs = (p: ReturnType<typeof atAnchor>) => { expect(p.say("weigh anchor")).toMatch(/Man the capstan/); expect(p.w.officers.inquiry).toBeNull(); };
  it("in open water, or with the bank to windward, or beyond what she would drive over", () => {
    weighs(atAnchor(() => false));
    weighs(atAnchor((east) => east <= -100));
    weighs(atAnchor((east) => east >= 500));
  });
  it("in a ship without sweeps", () => {
    const p = atAnchor(), { sweeps: _, ...cls } = p.v.cls;
    p.v.cls = cls as typeof p.v.cls;
    weighs(p);
  });
  it("when her sails would draw as she lies", () => {
    const p = atAnchor();
    p.w.wind.meanDir = p.v.ship.heading + 100;
    weighs(p);
  });
  it("in more wind than the sweeps could turn her in, or a sea", () => {
    weighs(atAnchor(TO_LEEWARD, { windKn: 25 }));
    weighs(atAnchor(TO_LEEWARD, { sea: 1.6 }));
  });
});

describe("the ground she would drive over", () => {
  it("is more the harder it blows, and is moved by the stream", () => {
    const at = (windKn: number, east: number) => { const p = atAnchor((e) => e >= east, { windKn }); return noRoom(p.w, p.v, p.a); };
    expect(at(5, 300)).toBeNull();
    expect(at(15, 300)).toMatchObject({ what: "shoal" });
    const p = atAnchor((_, north) => north >= 300);
    expect(noRoom(p.w, p.v, p.a)).toBeNull();
    p.w.current = { east: 0, north: 1 };
    expect(noRoom(p.w, p.v, p.a)).not.toBeNull();
  });
  it("the course: one she could sail, with clear water along it, and the least turn; none, with no such course", () => {
    const p = atAnchor((east, north) => east >= 150 || north >= 150);
    const to = turnTo(p.w, p.v, p.a)!;
    expect(Math.abs(norm180(to - 270))).toBeGreaterThanOrEqual(p.v.crew.weatherliness.closeHauledTwa);
    expect(norm180(to - 270)).toBeLessThan(0); // to the southward, the bank being north and east of her
    expect(turnTo(p.w, p.v, p.a, 0)).toBe(to); // north ordered, and the bank across it
    const q = atAnchor((east, north) => east >= 100 || Math.abs(north) >= 100);
    expect(turnTo(q.w, q.v, q.a)).toBeNull();
  });
});

describe("in the pilot's pool", () => {
  function pool(east = 0): { w: World; say: (l: string) => string } {
    const w = pilotsLevel(1), me = ours(w);
    Object.assign(me.ship, onTheLine(-40, east), { heading: PILOTS_LINE + 12, u: 2, v: 0 });
    w.t = 8 * 3600 + 40 * 60;
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), say = (l: string) => execute(s, l).join("\n");
    say("darken ship"); say("let go the anchor"); say("take in all sail");
    return { w, say };
  }
  const headToWind = (w: World) => { ours(w).ship.heading = w.wind.meanDir; ours(w).crew.helm.order = { kind: "rudder", angle: 0 }; };
  it("weighed before he has spoken of it, he asks, and names the way out", () => {
    const p = pool(); p.say("wait 1"); headToWind(p.w);
    expect(p.say("weigh anchor")).toMatch(/the sand .* Shall I get the sweeps out, and turn her head to north by west before I weigh\?/);
  });
  it("the very course that he asks of, ordered over his question, is a yes to it; and nobody asks whether to weigh while he is at it (a night played on staging, 2026-12-31)", () => {
    for (const wait of ["", "wait 1"]) {
      const p = pool(); headToWind(p.w);
      expect(p.say("weigh anchor")).toMatch(/turn her head to north by west/); if (wait) p.say(wait);
      const said = p.say("steer north by west"); expect(said).not.toMatch(/Shall I get the sweeps out/); expect(said).toMatch(/weigh as soon as she's round/);
      expect(turningToWeigh(p.w)).toBeTruthy(); expect(p.w.officers.inquiry).toBeNull();
    }
  });

  // Her head held straight down the channel while the anchor came home, she set from 26 m to leeward of the line to 59, and on to the sand (measured 2026-12-31).
  it("weighed to leeward of the line, he holds her head up toward it while the anchor comes in, and says so; and she steers down the channel when she is on it", () => {
    const p = pool(27), me = ours(p.w), off = () => byTheLine(me.ship).off; p.say("wait 12"); const lay = off(); expect(lay).toBeGreaterThan(15);
    p.say("weigh anchor"); let said = p.say("yes"), most = off();
    for (let i = 0; i < 40 && (me.crew.moored || off() > 0) && !me.ship.aground; i++) { said += p.say("wait 1"); most = Math.max(most, off()); }
    expect(said).toMatch(/heaving up the anchor now.*hold her up to (?:north-west|northwest) by north/s);
    expect(me.crew.moored ?? null).toBeNull(); expect(me.ship.aground ?? false).toBe(false); expect(most).toBeLessThan(lay + 5);
    p.say("wait 2"); expect(me.crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
  });

  // The pilot warned him and the master asked nothing: weighed head to wind with no sweeps out, she went astern under her topsails and took the ground (the page played by a script, 2026-12-31).
  it("with a boat of hers away yet he asks it all the same, and says that she is; yes, and the sweeps are got out; no, and the pilot warns him as before", () => {
    for (const answer of ["yes", "no"]) {
      const { s, w } = bothOut(); w.officers.silenced = []; headToWind(w);
      const jolly = boatVessel(w, "jolly-boat")!; ours(w).boatRope = null; Object.assign(jolly.officer!, { duty: "standing-by" }); Object.assign(jolly.ship, onTheLine(-500, 0));
      expect(weighedEarly(w)).toBeTruthy();
      const asks = execute(s, "weigh anchor").join("\n"); expect(asks).toMatch(/not back yet.*Shall I get the sweeps out, and turn her head to north by west before I weigh\?/s);
      const said = execute(s, answer).join("\n"); if (answer === "yes") { expect(said).toMatch(/Out sweeps/); expect(turningToWeigh(w)).toBeTruthy(); } else expect(said).toMatch(/Man the capstan.*Pilot: The .* not back yet/s);
    }
  });

  // Three boats, and two of them away; the third made fast alongside, or on the tackles to be hoisted in.
  const twoAway = (hoisting: boolean) => {
    const w = started(), s = sessionOf(w), say = (l: string) => execute(s, l).join("\n"); w.officers.silenced = []; headToWind(w);
    boatVessel(w, JOLLY)!.officer = null; makeFast(ours(w), { vessel: JOLLY, x: 0, y: -5 });
    for (const id of [CUTTER, LAUNCH]) { const v = boatVessel(w, id)!; castOff(ours(w), id); Object.assign(v.officer!, { duty: "standing-by" }); delete boatOfficerOf(v)!.towedBy; Object.assign(v.ship, onTheLine(-500, 0)); }
    if (hoisting) say("hoist in the jolly boat");
    return { w, say };
  };
  it("with two boats away he names them both, and she would wait for the boats", () => {
    const { say } = twoAway(false), asks = say("weigh anchor");
    expect(asks).toMatch(/The cutter and the launch are not back yet, sir, and /); expect(asks).toMatch(/\(yes; or no, and I'll weigh her as she lies; or belay, and she waits for the boats\)/);
  });
  it("the no and the belay do as they say with two boats away and the third at the side", () => {
    for (const hoisting of [false, true]) for (const answer of ["no", "belay", "belay weighing"]) {
      const { w, say } = twoAway(hoisting), me = ours(w), at = `${answer}${hoisting ? ", one on the tackles" : ""}`; say("weigh anchor");
      const said = say(answer), weighs = () => holdingNow(w).some((a) => a.work?.kind === "heave" && a.work.weigh);
      expect(w.officers.inquiry, `${at}: ${said}`).toBeNull(); expect(weighs(), `${at}: ${said}`).toBe(answer === "no"); expect(turningToWeigh(w), at).toBeUndefined();
      if (hoisting) expect(me.boats.work, `${at}: ${said}`).toMatchObject({ boat: JOLLY, kind: "hoist-in" }); else expect(boatInPlace(w, JOLLY), at).toBe(JOLLY);
      if (answer === "no") { expect(said).toMatch(/Pilot: The cutter and the launch are not back yet/); continue; }
      expect(said, at).toMatch(/Aye aye, sir: we'll lie at anchor, and wait for the boats\./);
      const after = Array.from({ length: 10 }, () => say("wait 1")).join("\n");
      expect(me.crew.moored, after).toBeTruthy(); expect(weighs(), after).toBe(false); expect(after).not.toMatch(/before I weigh\?/);
      if (!hoisting) expect(say("weigh anchor"), at).toMatch(/before I weigh\?/); // told to weigh again, he asks again
    }
  });

  it("told no to his offer to turn her out, he does not ask it again when she weighs", () => {
    const p = pool(); let said = "";
    // While she lies there he leaves her head alone (the user, 2026-12-31): he asks as she is to weigh.
    for (let i = 0; i < 25; i++) said += p.say("wait 1");
    expect(said).not.toMatch(/Shall I get the sweeps out, and turn her head/);
    headToWind(p.w);
    expect(p.say("weigh anchor")).toMatch(/turn her head to north by west/);
    p.say("no"); headToWind(p.w);
    expect(p.say("weigh anchor")).toMatch(/Man the capstan/);
  });
});

describe("the weighing as a judge of the officers' choices is told of it (T247, A7)", () => {
  it("is an anchor to be weighed, her head being turned first, and no cable being bent", () => {
    const p = atAnchor();
    p.say("weigh anchor"); p.say("yes");
    startJudging(p.w, "ask");
    judge(p.w, { choice: "gun", about: "x", options: ["fire", "ask"], coded: "fire" });
    const [j] = openJudgements(p.w);
    expect(j!.facts.aims).toEqual([expect.objectContaining({ want: "weigh", stands: "turning-her" })]);
    expect(judgedState("gun", j!.facts).orders).toMatch(/the captain ordered the anchor to be weighed: the sweeps are bringing her head round first\./);
  });
});
