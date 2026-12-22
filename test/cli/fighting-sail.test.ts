/**
 * T125, fighting sail (the user, 2026-12-19; docs/references/fighting-sail.md): as she nears gun range of an armed
 * enemy she means to fight, the master offers to haul up the courses and take in the topgallants; let fall again in
 * action, he obeys and says he would have them up again before she fires.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { keepKnown } from "../../src/orders/known.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { CABLE } from "../../src/core/units.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { decidesNow } from "../../src/orders/stops.ts";
import { describeEvent } from "../../src/present/text.ts";
import { HALF_MILE } from "../../src/orders/fighting-sail.ts";
import { sailsWet } from "../../src/orders/wet-sails.ts";
import { FIGHTING_SAIL, heldByPlan, stationLimits } from "../../src/orders/judgement.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null, par: false }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const courses = (w: World) => ["fore-course", "main-course"].map((id) => ours(w).ship.sails[id]?.stage);

/** At quarters under plain sail, the Vigilante `cables` off on our bow, knowing us for an enemy and standing toward us. */
function closing(s: Session, cables = 8): World {
  const w = s.clock.world, us = ours(w), vig = w.ships.find((v) => v.id === "vigilante")!;
  issueOrder(w, { kind: "make-sail", preset: "plain sail" });
  for (let i = 0; i < 240 && us.crew.sails.plan !== null; i++) stepWorld(w);
  beatToQuarters(w);
  const h = (us.ship.heading * Math.PI) / 180;
  Object.assign(vig.ship, { x: us.ship.x + Math.sin(h) * cables * CABLE, y: us.ship.y + Math.cos(h) * cables * CABLE, heading: (us.ship.heading + 180) % 360 });
  Object.assign(w.convoy!.vessels.find((x) => x.id === "vigilante")!, { believes: "enemy" });
  keepKnown(w, us);
  return w;
}
/** Step until the master asks about the courses (at most two minutes); his question. */
function asked(s: Session, w: World): string | undefined {
  const kind = () => w.officers.inquiry?.kind as string | undefined;
  for (let i = 0; i < 240 && kind() !== "fighting-sail"; i++) {
    stepWorld(w);
    if (kind() && kind() !== "fighting-sail") say(s, "no");
  }
  return kind() === "fighting-sail" ? say(s, "status") && execute(s, "resume").join("\n") : undefined;
}

describe("the master offers fighting sail as she nears an enemy's guns", () => {
  it("asks to haul up the courses and take in the topgallants; yes clews them up (a brig: her fore course)", () => {
    const s = play(), w = closing(s);
    expect(courses(w)).toEqual(["set", "set"]);
    expect(asked(s, w)).toMatch(/master: The Vigilante is within a mile and closing, sir\. Shall I haul up the fore course and take in the topgallants\?/i);
    expect(say(s, "yes")).toMatch(/aye aye, sir/i);
    for (let i = 0; i < 240; i++) stepWorld(w);
    expect(courses(w)).toEqual(["gear", "set"]);
    expect(ours(w).ship.sails["fore-topgallant"]?.stage).not.toBe("set");
  });

  it("a brig's one course named as one, and the topgallants taken in, not hauled up (T147, fault 2)", () => {
    const s = play(), w = closing(s);
    expect(asked(s, w)).toBeDefined();
    expect(say(s, "yes")).toMatch(/\(Master\): Haul up the fore course and take in the topgallants, aye aye, sir\.$/m);
    const told: string[] = [];
    for (let i = 0; i < 240; i++) told.push(...stepWorld(w).filter((e) => e.type === "OrderCompleted").map((e) => describeEvent(e, w) ?? ""));
    expect(told.join("\n")).toMatch(/Fore course hauled up and the topgallants taken in, sir\./);
  });

  it("said as near as she is: within half a mile, or close aboard (T147, fault 2)", () => {
    const s = play(), w = closing(s, 4.5);
    expect(asked(s, w)).toMatch(/The Vigilante is within half a mile and closing, sir\./);
    const t = play(), x = closing(t, 1);
    expect(asked(t, x)).toMatch(/The Vigilante is close aboard and closing, sir\./);
  });

  it("asked once a fight: yes, and keeping station on her, he does not ask again (T147, fault 2)", () => {
    const s = play(), w = closing(s);
    expect(asked(s, w)).toBeDefined();
    say(s, "yes");
    for (let i = 0; i < 240; i++) stepWorld(w);
    say(s, "keep station on the Vigilante's larboard beam, half a cable off");
    let again = 0;
    for (let i = 0; i < 2400; i++) {
      again += stepWorld(w).filter((e) => e.type === "Inquiry" && e.data?.kind === "fighting-sail").length;
      if (w.officers.inquiry && w.officers.inquiry.kind !== "fighting-sail") say(s, "no");
    }
    expect(again).toBe(0);
  });

  it("stops the clock under normal auto-pause: the courses must come up before she is in range", () => {
    expect(decidesNow({ t: 0, type: "Inquiry", significance: 2, data: { kind: "fighting-sail" } })).toBe(true);
  });

  it("told no, he does not ask again this fight", () => {
    const s = play(), w = closing(s);
    expect(asked(s, w)).toBeDefined();
    say(s, "no");
    let again = 0;
    for (let i = 0; i < 1200; i++) again += stepWorld(w).filter((e) => e.type === "Inquiry" && e.data?.kind === "fighting-sail").length;
    expect(again).toBe(0);
    expect(courses(w)).toEqual(["set", "set"]);
  });

  it("not with the enemy more than a mile off, nor when not at quarters", () => {
    const s = play(), w = closing(s, 14);
    for (let i = 0; i < 120; i++) stepWorld(w);
    expect(w.officers.findings.some((f) => f.kind === "fighting-sail")).toBe(false);
    const t = play(), v = closing(t);
    ours(v).quarters = null;
    for (let i = 0; i < 120; i++) stepWorld(v);
    expect(v.officers.findings.some((f) => f.kind === "fighting-sail")).toBe(false);
  });
});

describe("unanswered, the master hauls them up himself as she closes (T137, Q6)", () => {
  const taken = (w: World, steps: number) => {
    const out = [];
    for (let i = 0; i < steps; i++) out.push(...stepWorld(w).filter((e) => e.type === "FightingSailTaken"));
    return out;
  };
  const range = (w: World) => { const us = ours(w).ship, vig = w.ships.find((v) => v.id === "vigilante")!.ship; return Math.hypot(vig.x - us.x, vig.y - us.y); };

  it("no answer in two minutes, the enemy inside half a mile: he does it and says so", () => {
    const s = play(), w = closing(s, 4.5);
    expect(asked(s, w)).toBeDefined();
    const said = taken(w, 250);
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toBe("Master: I've hauled up the fore course and taken in the topgallants, sir, as she's closing.");
    expect(w.officers.inquiry?.kind).not.toBe("fighting-sail");
    for (let i = 0; i < 240; i++) stepWorld(w);
    expect(courses(w)).toEqual(["gear", "set"]);
    // The sails are the master's own work, and he does not call them the captain's order (played, 2026-12-22).
    const held = { ...heldByPlan(w)! };
    expect(held).toMatchObject({ held: "fighting sail", own: true });
    const heels = describeEvent({ t: 0, type: "SpeedBeyond", significance: 2, data: { why: "heels", name: "Vigilante", ...held } }, w);
    expect(heels).toContain("under fighting sail, as I shortened her for action. She'd carry");
    expect(heels).not.toContain("as you ordered");
  });

  it("not before two minutes; and while she is beyond half a mile he waits for the word", () => {
    const s = play(), w = closing(s, 4.5);
    expect(asked(s, w)).toBeDefined();
    expect(taken(w, 220)).toEqual([]);
    const t = play(), x = closing(t, 9.5);
    const vig = x.ships.find((v) => v.id === "vigilante")!;
    expect(asked(t, x)).toBeDefined();
    vig.ship.u = 0;
    const said: unknown[] = [];
    for (let i = 0; i < 300; i++) said.push(...stepWorld(x).filter((e) => e.type === "FightingSailTaken"));
    expect(range(x)).toBeGreaterThan(HALF_MILE);
    expect(said).toEqual([]);
    expect(x.officers.inquiry?.kind).toBe("fighting-sail");
  });
});

describe("the courses let fall in action", () => {
  it("he obeys, and says he would have them up again before she fires", () => {
    const s = play(), w = closing(s, 4);
    say(s, "haul up the courses");
    for (let i = 0; i < 240; i++) stepWorld(w);
    expect(say(s, "let fall the courses")).toMatch(/^Mr Penhallow \(Master\): Let fall the courses, aye aye, sir\. I'll have them up again before we fire, if I may\.$/m);
  });

  it("out of action, the plain answer", () => {
    const s = play();
    say(s, "haul up the courses");
    for (let i = 0; i < 240; i++) stepWorld(s.clock.world);
    expect(say(s, "let fall the courses")).not.toMatch(/before we fire/);
  });
});

describe("keeping station with fighting sail (T147, fault 2)", () => {
  it("the courses hauled up, he keeps pace by the topsails: no course, topgallant or studding sail in his table", () => {
    const s = play(), w = closing(s, 4);
    const vig = w.ships.find((v) => v.id === "vigilante")!;
    say(s, "haul up the courses and take in the topgallants");
    for (let i = 0; i < 240; i++) stepWorld(w);
    const l = stationLimits(w, ours(w), undefined, vig);
    expect(l.ceiling).toBe(FIGHTING_SAIL);
    const bad = (p: string) => (ours(w).cls.presets[p] ?? []).some((e) => /course|topgallant|royal/.test(e.sail) || !!ours(w).cls.sails.find((x) => x.id === e.sail)?.studding);
    expect(l.plans?.length).toBeGreaterThan(0);
    expect(l.plans!.filter((p) => bad(p.preset))).toEqual([]);
  });

  // The course-fire measure (2026-12-20) found him setting plain sail to close her: his table had nothing faster than
  // the topsails, and his step along the class's ladder was checked against the ceiling only by its place on the
  // ladder, where "topsails" has none.
  it("closing her station with the courses hauled up, he sets no course to do it, for twenty minutes", () => {
    const s = play(), w = closing(s, 4);
    say(s, "haul up the courses and take in the topgallants");
    for (let i = 0; i < 240; i++) stepWorld(w);
    say(s, "keep station on the Vigilante's larboard beam, half a cable off");
    const set: string[] = [];
    for (let i = 0; i < 2400; i++) {
      stepWorld(w);
      if (w.officers.inquiry) say(s, "no");
      for (const id of ["fore-course", "main-course"]) {
        const st = ours(w).ship.sails[id]?.stage;
        if (st && st !== "furled" && st !== "gear" && !set.some((x) => x.startsWith(id))) set.push(`${id} ${st} at ${Math.round(w.t)}`);
      }
    }
    expect(set).toEqual([]);
  });

  it("the courses let fall, his table is as before", () => {
    const s = play(), w = closing(s, 4);
    const vig = w.ships.find((v) => v.id === "vigilante")!;
    expect(stationLimits(w, ours(w), undefined, vig).ceiling).not.toBe(FIGHTING_SAIL);
  });
});

describe("wet the sails (T137, Q8)", () => {
  it("the first lieutenant has them wetted at once, at quarters or not", () => {
    const s = play(), w = s.clock.world;
    expect(sailsWet(w, ours(w))).toBe(false);
    expect(say(s, "wet the sails")).toMatch(/first lieutenant: Wet the sails, aye aye, sir: the buckets are going up to the tops\.$/m);
    expect(sailsWet(w, ours(w))).toBe(true);
  });
});

describe("the player's own words", () => {
  it("'make fighting sail' is answered in the period's words, and the word of it said once", () => {
    const s = play();
    say(s, "set plain sail");
    for (let i = 0; i < 240; i++) stepWorld(s.clock.world);
    const first = say(s, "make fighting sail");
    expect(first).toMatch(/Haul up the courses/);
    expect(first).toMatch(/For action we haul up the courses and take in the topgallants, sir/);
  });
});
