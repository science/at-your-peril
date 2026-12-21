/**
 * Disguise under false colours (T120, the user, 2026-12-19; docs/design/the-merchant-masters.md, "Disguise"): four
 * orders, each slowing a merchant master's doubt of the sloop while it lasts, each at a cost.
 */
import { describe, expect, it } from "vitest";
import type { Rng } from "../../src/core/rng.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { showColours } from "../../src/orders/colours.ts";
import {
  BELOW_HANDS, BELOW_HELPS, CHEER_AGAIN, CHEER_UNDOES, cheerSeen, doubtOf, peopleBelow, HAIL_FOR, HAIL_HELPS, orderDisguise, SLACK_HELPS, WAVE_AGAIN, WAVE_FOR, WAVE_HELPS, WAVE_ODD, WAVE_SEEN,
} from "../../src/orders/disguise.ts";
import { DOUBT_RANGE, PLAIN_RANGE, seesThrough, type Master } from "../../src/orders/merchant-master.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { readOurColours, sail } from "./support.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { crewlessGuns } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { describeEvent } from "../../src/present/text.ts";

const vessel = (w: World, id: string): Vessel => w.ships.find((v) => v.id === id)!;
/** Put a vessel `m` metres off on the sloop's beam. */
function abeam(w: World, id: string, m: number): void {
  const us = ours(w).ship, v = vessel(w, id).ship, r = ((us.heading + 90) * Math.PI) / 180;
  v.x = us.x + Math.sin(r) * m;
  v.y = us.y + Math.cos(r) * m;
}
/** Dice that always throw `x`. */
const throws = (x: number) => ({ next: () => x }) as unknown as Rng;

describe("the doubt's rate (seesThrough)", () => {
  it("a doubt at a fraction of its rate is that much less likely in a look; with PLAIN_RANGE held, within hail he is not certain", () => {
    const w = createFirstCommand(1);
    showColours(ours(w), "french");
    const m = () => ({ kind: "ordinary" as const, kept: 1 });
    // At the full rate a throw of 0.015 in a minute's look doubts (0.02); at half the rate (about 0.01) it does not.
    const full = m(), half = m();
    seesThrough(w, full, DOUBT_RANGE - 10, throws(0.015), 60);
    seesThrough(w, half, DOUBT_RANGE - 10, throws(0.015), 60, { rate: 0.5, plain: true });
    expect(full.kept).toBeLessThan(1);
    expect(half.kept).toBe(1);
    expect(seesThrough(w, m(), PLAIN_RANGE - 10, throws(0.99), 60)).toBe(true);
    expect(seesThrough(w, m(), PLAIN_RANGE - 10, throws(0.99), 60, { rate: 0.5, plain: false })).toBe(false);
  });
});

describe("the four disguises, as the merchants see them (doubtOf)", () => {
  it("nothing done, the doubt is as it was", () => {
    const w = createFirstCommand(1);
    expect(doubtOf(w, vessel(w, "marie-jeanne"), 3 * CABLE)).toEqual({ rate: 1, plain: true });
  });

  it("wave and cheer: half the rate within three cables for five minutes, then twice it; not seen further off", () => {
    const w = createFirstCommand(1);
    showColours(ours(w), "french"); // the cheer is as to a friend, under French colours (T127)
    const mj = vessel(w, "marie-jeanne");
    abeam(w, "marie-jeanne", 2 * CABLE);
    orderDisguise(w, { kind: "disguise", how: "wave" });
    expect(doubtOf(w, mj, 2 * CABLE).rate).toBeCloseTo(WAVE_HELPS);
    expect(doubtOf(w, mj, WAVE_SEEN + 10).rate).toBe(1);
    sail(w, WAVE_FOR + 10);
    expect(doubtOf(w, mj, 2 * CABLE).rate).toBeCloseTo(WAVE_ODD);
    expect([WAVE_SEEN, WAVE_FOR, WAVE_HELPS, WAVE_ODD, WAVE_AGAIN]).toEqual([3 * CABLE, 300, 0.5, 2, 900]);
  });

  it("the people below: two fifths of the rate where she can make out our people", () => {
    const w = createFirstCommand(1);
    abeam(w, "marie-jeanne", 3 * CABLE);
    sail(w, 10);
    orderDisguise(w, { kind: "disguise", how: "below" });
    expect(BELOW_HELPS).toBe(0.4);
    expect(doubtOf(w, vessel(w, "marie-jeanne"), 3 * CABLE).rate).toBeCloseTo(BELOW_HELPS);
  });

  it("Mr Lisle's hail: for ten minutes, half the rate and no certainty within hail, for those he hailed", () => {
    const w = createFirstCommand(1);
    abeam(w, "marie-jeanne", CABLE);
    orderDisguise(w, { kind: "disguise", how: "hail-french" });
    expect(doubtOf(w, vessel(w, "marie-jeanne"), CABLE)).toEqual({ rate: HAIL_HELPS, plain: false });
    expect(doubtOf(w, vessel(w, "deux-freres"), CABLE)).toEqual({ rate: 1, plain: true });
    sail(w, HAIL_FOR + 10);
    expect(doubtOf(w, vessel(w, "marie-jeanne"), CABLE)).toEqual({ rate: 1, plain: true });
  });

  it("a slack ship: seven tenths of the rate wherever his doubt runs, short of hail", () => {
    const w = createFirstCommand(1);
    orderDisguise(w, { kind: "disguise", how: "slack" });
    expect(SLACK_HELPS).toBe(0.7);
    expect(doubtOf(w, vessel(w, "marie-jeanne"), 3 * CABLE).rate).toBeCloseTo(SLACK_HELPS);
    expect(doubtOf(w, vessel(w, "marie-jeanne"), PLAIN_RANGE - 10).rate).toBe(1);
  });

  it("they multiply: the people below and a slack ship", () => {
    const w = createFirstCommand(1);
    abeam(w, "marie-jeanne", 3 * CABLE);
    sail(w, 10);
    orderDisguise(w, { kind: "disguise", how: "below" });
    orderDisguise(w, { kind: "disguise", how: "slack" });
    expect(doubtOf(w, vessel(w, "marie-jeanne"), 3 * CABLE).rate).toBeCloseTo(BELOW_HELPS * SLACK_HELPS);
    expect(BELOW_HANDS).toBeCloseTo(1 / 3);
    expect(NAUTICAL_MILE).toBeGreaterThan(DOUBT_RANGE);
  });
});

describe("the convoy, disguised", () => {
  /** One look of the convoy, now. */
  const look = (w: World) => { w.convoy!.nextLook = w.t; return stepConvoy(w, []); };
  const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

  it("within hail an ordinary master sees through us; hailed in French by Mr Lisle, he does not", () => {
    for (const hail of [false, true]) {
      const w = createFirstCommand(1);
      showColours(ours(w), "french");
      cv(w, "marie-jeanne").master = { kind: "ordinary", kept: 1 };
      abeam(w, "marie-jeanne", CABLE);
      readOurColours(w, "marie-jeanne");
      if (hail) expect(orderDisguise(w, { kind: "disguise", how: "hail-french" })).toMatch(/Mr Lisle hails Marie-Jeanne in French/);
      look(w);
      expect(cv(w, "marie-jeanne").believes, String(hail)).toBe(hail ? "friend" : "enemy");
    }
  });

  it("a hail in poor French gives us away about one time in three: she knows us at the next look", () => {
    let gave = 0;
    const tries = 60;
    for (let i = 0; i < tries; i++) {
      const w = createFirstCommand(1);
      w.people = [{ role: "second-lieutenant", name: "Mr Henry Lisle", short: "Mr Lisle" }, { role: "master", name: "Mr Josiah Penhallow", short: "Mr Penhallow", french: "poor" }];
      showColours(ours(w), "french");
      cv(w, "marie-jeanne").master = { kind: "stubborn", kept: 1 }; // only the hail can give us away
      abeam(w, "marie-jeanne", CABLE);
      readOurColours(w, "marie-jeanne");
      sail(w, i); // a different moment, different dice
      abeam(w, "marie-jeanne", CABLE);
      expect(orderDisguise(w, { kind: "disguise", how: "hail-french" })).toMatch(/Mr Penhallow hails Marie-Jeanne, in such French as he has/);
      look(w);
      if (cv(w, "marie-jeanne").believes === "enemy") gave++;
    }
    expect(gave / tries).toBeGreaterThan(0.15);
    expect(gave / tries).toBeLessThan(0.55);
  });

  it("with nobody aboard who has French, or Mr Lisle away in a boat, none is hailed", () => {
    const w = createFirstCommand(1);
    abeam(w, "marie-jeanne", CABLE);
    w.people = w.people!.filter((p) => !p.french);
    expect(orderDisguise(w, { kind: "disguise", how: "hail-french" })).toBe("None of us has the French for it, sir.");
  });
});

describe("the people below: the cost", () => {
  it("the sails worked by a third of her hands, and no gun worked; up the people, and both are as they were", () => {
    const w = createFirstCommand(1);
    expect(crewlessGuns(ours(w))).toBe(0);
    orderDisguise(w, { kind: "disguise", how: "below" });
    sail(w, 1);
    expect(ours(w).ship.crew.hands).toBeCloseTo(BELOW_HANDS);
    expect(crewlessGuns(ours(w))).toBe((ours(w).cls.armament ?? []).length);
    expect(orderDisguise(w, { kind: "disguise", how: "up" })).toBe("Aye aye, sir: up the people!");
    sail(w, 1);
    expect(ours(w).ship.crew.hands).toBeUndefined();
    expect(crewlessGuns(ours(w))).toBe(0);
  });

  it("beating to quarters brings them up; a cheer does too", () => {
    const w = createFirstCommand(1);
    showColours(ours(w), "french"); // the cheer is as to a friend, under French colours (T127)
    orderDisguise(w, { kind: "disguise", how: "below" });
    beatToQuarters(w);
    expect(peopleBelow(ours(w))).toBe(false);
    orderDisguise(w, { kind: "disguise", how: "below" });
    expect(orderDisguise(w, { kind: "disguise", how: "wave" })).toMatch(/Up from below, lads!/);
    expect(peopleBelow(ours(w))).toBe(false);
  });

  it("with the nerve model, men below for the disguise are not men gone below in fear", () => {
    const w = createFirstCommand(1);
    w.nerve = true;
    beatToQuarters(w);
    sail(w, 400);
    orderDisguise(w, { kind: "disguise", how: "below" });
    const said = sail(w, 120);
    expect(said.filter((e) => e.type === "NerveChanged" && (e.data!.state === "breaking" || e.data!.state === "broken"))).toEqual([]);
    for (const g of Object.values(ours(w).nerve?.groups ?? {})) expect(g.state).not.toMatch(/break|broken/);
  });
});

describe("wave and cheer kept up, and the slack ship ended", () => {
  it("cheering past five minutes, the first lieutenant says it looks odd, once; not again within a quarter of an hour", () => {
    const w = createFirstCommand(1);
    showColours(ours(w), "french"); // the cheer is as to a friend, under French colours (T127)
    orderDisguise(w, { kind: "disguise", how: "wave" });
    const said = sail(w, WAVE_FOR + 30).filter((e) => e.type === "CheeringOdd");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/they've cheered her five minutes, sir: much more and it'll look odd/i);
    expect(orderDisguise(w, { kind: "disguise", how: "up" })).toMatch(/that'll do, lads/);
    expect(orderDisguise(w, { kind: "disguise", how: "wave" })).toMatch(/not a quarter of an hour since/);
    sail(w, WAVE_AGAIN);
    expect(orderDisguise(w, { kind: "disguise", how: "wave" })).toMatch(/give 'em a cheer/);
  });

  it("slack, she takes in her topgallants; all sail made ends it, and the master says so", () => {
    const w = createFirstCommand(1);
    const tg = ours(w).cls.sails.filter((x) => /topgallant/.test(x.id)).map((x) => x.id);
    expect(tg.some((id) => ours(w).ship.sails[id]!.stage === "set")).toBe(true);
    orderDisguise(w, { kind: "disguise", how: "slack" });
    sail(w, 240);
    expect(tg.every((id) => ours(w).ship.sails[id]!.stage !== "set")).toBe(true);
    expect(ours(w).ship.crew.slack).toBe(true);
    issueOrder(w, { kind: "make-sail", preset: "all sail" });
    const said = sail(w, 1).filter((e) => e.type === "SlackEnded");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/That's the end of the slack ship, sir/);
    expect(ours(w).ship.crew.slack).toBeUndefined();
  });
});

describe("the disguise ordered on deck (the REPL)", () => {
  const OPTS = { seed: 1, autoPause: "off", station: null, save: null, par: false } as const;
  const start = () => { const r = startLevel("first-command", OPTS); if ("error" in r) throw new Error(r.error); return r.session; };
  const say = (s: ReturnType<typeof start>, line: string) => execute(s, line).join("\n");

  it("beat to quarters quietly with the people below: the first lieutenant asks first, and yes brings them up", () => {
    const s = start(), w = s.clock.world;
    carryOutDeck(w, { kind: "disguise", how: "below" });
    const asked = say(s, "beat to quarters quietly");
    expect(asked).toMatch(/The people are below, sir: bring them up to quarters and she'll show every man of them\. Shall I\?/);
    expect(peopleBelow(ours(w))).toBe(true);
    expect(ours(w).quarters).toBeUndefined();
    say(s, "yes");
    expect(peopleBelow(ours(w))).toBe(false);
    expect(ours(w).quarters).toBeDefined();
  });
});

describe("the disguise in the first command, said on deck", () => {
  const OPTS = { seed: 1, autoPause: "off", station: null, save: null, par: false } as const;
  const start = () => { const r = startLevel("first-command", OPTS); if ("error" in r) throw new Error(r.error); return r.session; };
  const say = (s: ReturnType<typeof start>, line: string) => execute(s, line).join("\n");

  it("each is understood and answered by the officer whose matter it is", () => {
    const s = start(), w = s.clock.world;
    showColours(ours(w), "french"); // the cheer is as to a friend, under French colours (T127)
    expect(say(s, "have the people line the rail and wave")).toMatch(/Ashby.*Line the rail, wave your hats and give 'em a cheer/);
    expect(say(s, "up the people")).toMatch(/that'll do, lads/);
    expect(say(s, "send the people below")).toMatch(/Ashby.*all below but a dozen hands/);
    expect(peopleBelow(ours(w))).toBe(true);
    expect(say(s, "look like a slack ship")).toMatch(/Penhallow.*a coaster's rig and a coaster's trim/);
    expect(ours(w).ship.crew.slack).toBe(true);
    expect(say(s, "hail her in french")).toMatch(/none of them within hail/);
    expect(say(s, "belay the disguise")).toMatch(/handled like a King's ship again/);
    expect(peopleBelow(ours(w))).toBe(false);
    expect(ours(w).ship.crew.slack).toBeUndefined();
  });

  it("slack, she makes less way: about a tenth off her speed, the topgallants in and the trim careless (measured 8 to 9 per cent)", () => {
    const speed = (slack: boolean) => {
      const w = createFirstCommand(1);
      w.convoy = undefined;
      if (slack) orderDisguise(w, { kind: "disguise", how: "slack" });
      sail(w, 600);
      let sum = 0;
      for (let i = 0; i < 20; i++) { sail(w, 15); const s = ours(w).ship; sum += Math.hypot(s.u, s.v); }
      return sum / 20;
    };
    const off = 1 - speed(true) / speed(false);
    expect(off).toBeGreaterThan(0.05);
    expect(off).toBeLessThan(0.15);
  });
});

describe("T127 (the agent's UAT, the coordinator's decisions): the slack ship a ceiling, said in status, no cheer under our own colours", () => {
  const OPTS = { seed: 3, autoPause: "off", station: null, save: null, par: false } as const;
  const start = () => { const r = startLevel("first-command", OPTS); if ("error" in r) throw new Error(r.error); return r.session; };
  const say = (s: ReturnType<typeof start>, line: string) => execute(s, line).join("\n");
  const showy = (w: World) => ours(w).cls.sails.filter((x) => x.studding || /topgallant|royal/.test(x.id)).map((x) => x.id);
  const shown = (w: World) => showy(w).filter((id) => { const st = ours(w).ship.sails[id]?.stage; return st === "set" || st === "flying"; });

  it("slack, the master closes a merchant without topgallants or studding sails, and the slack ship holds (seed 3: he made all sail to keep pace, and it ended unsaid)", () => {
    const s = start(), w = s.clock.world;
    say(s, "hoist french colours");
    say(s, "look like a slack ship");
    say(s, "close the Marie-Jeanne");
    const events = sail(w, 1800);
    expect(events.filter((e) => e.type === "SlackEnded")).toEqual([]);
    expect(ours(w).ship.crew.slack).toBe(true);
    expect(shown(w)).toEqual([]);
  });

  it("only the captain's own order ends it: all sail, and the master says so", () => {
    const s = start(), w = s.clock.world;
    say(s, "look like a slack ship");
    sail(w, 240);
    expect(say(s, "make all sail")).toBeTruthy();
    const said = sail(w, 1).filter((e) => e.type === "SlackEnded");
    expect(said).toHaveLength(1);
    expect(ours(w).ship.crew.slack).toBeUndefined();
  });

  it("status names the people below and the slack ship while they hold", () => {
    const s = start();
    expect(say(s, "status")).not.toMatch(/people below|slack/i);
    say(s, "send the people below");
    say(s, "look like a slack ship");
    const st = say(s, "status");
    expect(st).toMatch(/The people below, all but a dozen hands\./);
    expect(st).toMatch(/A slack ship: a coaster's rig and trim\./);
    say(s, "belay the disguise");
    expect(say(s, "status")).not.toMatch(/people below|slack ship/i);
  });

  it("wave and cheer under our own colours or none: the first lieutenant does not; below and slack under any colours", () => {
    const s = start(), w = s.clock.world;
    showColours(ours(w), "own");
    expect(say(s, "have the people wave and cheer")).toMatch(/Wave and cheer them, sir\? They can see our own colours\./);
    expect(ours(w).disguise?.wave).toBeUndefined();
    showColours(ours(w), "none");
    expect(say(s, "have the people wave and cheer")).toMatch(/Wave and cheer them, sir\? We show no colours\./);
    expect(ours(w).disguise?.wave).toBeUndefined();
    expect(say(s, "send the people below")).toMatch(/all below but a dozen hands/);
    expect(say(s, "look like a slack ship")).toMatch(/a coaster's rig/);
    showColours(ours(w), "french");
    expect(say(s, "have the people wave and cheer")).toMatch(/give 'em a cheer/);
  });
});

describe("T134 (the user's interview, 2026-12-20): a cheer sets a merchant master's doubt back", () => {
  /** A master who has watched us for `minutes` inside half a mile, at the full rate, without doubting. */
  const watched = (w: World, kind: "ordinary" | "timid", minutes: number) => {
    const m: Master = { kind, kept: 1 };
    for (let i = 0; i < minutes; i++) seesThrough(w, m, 3 * CABLE, throws(0.999), 60);
    return m;
  };
  /** Looks a minute apart that always doubt if the doubt can run at all; the minutes before he doubts. */
  const minutesToDoubt = (w: World, m: Master) => {
    let n = 0;
    while (m.kept === 1 && n < 60) { seesThrough(w, m, 3 * CABLE, throws(0), 60); n++; }
    return n;
  };
  const cheering = (w: World) => { showColours(ours(w), "french"); orderDisguise(w, { kind: "disguise", how: "wave" }); };

  it("seen within three cables, it takes back ten minutes of an ordinary master's watching, five of a timid one's", () => {
    expect(CHEER_UNDOES).toEqual({ timid: 300, ordinary: 600, stubborn: 0 });
    for (const kind of ["ordinary", "timid"] as const) {
      const w = createFirstCommand(1);
      cheering(w);
      const m = watched(w, kind, 20);
      expect(cheerSeen(w, m, 2 * CABLE)).toBe(CHEER_UNDOES[kind]);
      // Those minutes cannot raise a doubt again: he doubts at the first look after them.
      expect(minutesToDoubt(w, m)).toBe(CHEER_UNDOES[kind] / 60 + 1);
    }
  });

  it("once for each cheer; again, after a quarter of an hour, half as much; never more than he has watched", () => {
    const w = createFirstCommand(1);
    cheering(w);
    const m = watched(w, "ordinary", 20);
    expect(cheerSeen(w, m, 2 * CABLE)).toBe(600);
    expect(cheerSeen(w, m, 2 * CABLE)).toBe(0); // the same cheer, at the next look
    orderDisguise(w, { kind: "disguise", how: "up" });
    sail(w, WAVE_AGAIN);
    orderDisguise(w, { kind: "disguise", how: "wave" });
    expect(cheerSeen(w, m, 2 * CABLE)).toBe(600 * CHEER_AGAIN);
    // At first sight he has watched us for nothing, and nothing is taken back.
    const fresh = watched(w, "ordinary", 0);
    sail(w, WAVE_AGAIN);
    orderDisguise(w, { kind: "disguise", how: "up" });
    orderDisguise(w, { kind: "disguise", how: "wave" });
    expect(cheerSeen(w, fresh, 2 * CABLE)).toBe(0);
  });

  it("not seen beyond three cables, nor past the point where it looks odd, nor under our own colours", () => {
    const far = createFirstCommand(1);
    cheering(far);
    expect(cheerSeen(far, watched(far, "ordinary", 20), WAVE_SEEN + 10)).toBe(0);
    const odd = createFirstCommand(1);
    cheering(odd);
    sail(odd, WAVE_FOR + 10);
    expect(cheerSeen(odd, watched(odd, "ordinary", 20), 2 * CABLE)).toBe(0);
    const own = createFirstCommand(1);
    cheering(own);
    showColours(ours(own), "own");
    expect(cheerSeen(own, watched(own, "ordinary", 20), 2 * CABLE)).toBe(0);
  });

  it("a new approach, from beyond half a mile, is cheered at the full figure again", () => {
    const w = createFirstCommand(1);
    cheering(w);
    const m = watched(w, "ordinary", 30);
    expect(cheerSeen(w, m, 2 * CABLE)).toBe(600);
    cheerSeen(w, m, DOUBT_RANGE + 10);
    orderDisguise(w, { kind: "disguise", how: "up" });
    sail(w, WAVE_AGAIN);
    orderDisguise(w, { kind: "disguise", how: "wave" });
    expect(cheerSeen(w, m, 2 * CABLE)).toBe(600);
  });

  it("the convoy's look gives each merchant who sees it his cheer", () => {
    const w = createFirstCommand(1);
    showColours(ours(w), "french");
    const x = w.convoy!.vessels.find((c) => c.id === "marie-jeanne")!;
    x.master = watched(w, "ordinary", 20);
    abeam(w, "marie-jeanne", 2 * CABLE);
    orderDisguise(w, { kind: "disguise", how: "wave" });
    w.convoy!.nextLook = w.t;
    stepConvoy(w, []);
    expect(x.master.undone).toBeGreaterThan(500); // 600 less the look's own ten seconds at half the rate
  });
});
