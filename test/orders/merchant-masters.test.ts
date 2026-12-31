/**
 * The merchant masters (docs/design/the-merchant-masters.md, MM1): each French merchant master has a
 * character drawn by the level's seed (timid, ordinary or stubborn, 3 : 5 : 2) and a belief, how sure he
 * is that the sloop is French: about 70% with no colours shown, 90% under French colours, 15 points less
 * for a timid master, nothing under British colours (docs/references/merchant-masters.md). He takes her
 * for French while it is above one half. The god view shows both.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { belief, drawMaster, MASTER_KINDS, PLAIN_RANGE, SEES_AT, strikeChance, type MasterKind } from "../../src/orders/merchant-master.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import { ACROSS_BOWS, ALARM_HEARD, ALARM_UP, COLOURS_READ, COVER, LOOK_EVERY, SHUN, STOOD_ON_TELL, STRIKE_RANGE, stepConvoy } from "../../src/orders/convoy.ts";
import { norm180 } from "../../src/core/angles.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { readOurColours } from "./support.ts";

describe("the merchant masters", () => {
  it("are drawn timid, ordinary or stubborn, about 3 : 5 : 2", () => {
    const rng = new Rng(7);
    const n: Record<string, number> = { timid: 0, ordinary: 0, stubborn: 0 };
    for (let i = 0; i < 2000; i++) n[drawMaster(rng).kind]!++;
    expect(MASTER_KINDS).toEqual(["timid", "ordinary", "stubborn"]);
    expect(n.timid! / 2000).toBeCloseTo(0.3, 1);
    expect(n.ordinary! / 2000).toBeCloseTo(0.5, 1);
    expect(n.stubborn! / 2000).toBeCloseTo(0.2, 1);
  });

  it("every merchant of the convoy has a master, the same for the same seed, and not all alike over seeds", () => {
    const kinds = (seed: number) => knowTheFrenchIn(createFirstCommand(seed)).convoy!.vessels.filter((x) => x.role === "merchant").map((x) => x.master!.kind);
    expect(kinds(1)).toEqual(kinds(1));
    expect(kinds(1)).toHaveLength(4);
    const all = new Set([1, 2, 3, 4, 5, 6].flatMap(kinds));
    expect(all.size).toBeGreaterThan(1);
  });

  it("believes her French by her colours: 90% under French colours, 70% with none, none under British; a timid master 15 points less", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    const us = ours(w);
    const m = { kind: "ordinary" as const, kept: 1 }, t = { kind: "timid" as const, kept: 1 };
    showColours(us, "french");
    expect(belief(w, m)).toBeCloseTo(0.9);
    expect(belief(w, t)).toBeCloseTo(0.75);
    showColours(us, "none");
    expect(belief(w, m)).toBeCloseTo(0.7);
    showColours(us, "own");
    expect(belief(w, m)).toBe(0);
  });

  it("the god view says what each merchant is doing, in words: making for the brig, joining us, the alarm given and where she runs", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    const cv = (id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
    const doing = (id: string) => snapshot(w).ships.find((s) => s.id === id)?.convoy?.doing;
    cv("sainte-anne").state = "gathering";
    expect(doing("sainte-anne")).toBe("making for the Vigilante");
    cv("marie-jeanne").state = "closing";
    expect(doing("marie-jeanne")).toBe("joining us");
    cv("deux-freres").state = "running";
    cv("deux-freres").alarmAt = 0;
    expect(doing("deux-freres")).toBe("alarm given; running for the fog");
    cv("jeune-adele").state = "covering";
    cv("jeune-adele").alarmAt = 0;
    expect(doing("jeune-adele")).toBe("alarm given; under the Vigilante's guns");
    cv("jeune-adele").state = "struck";
    expect(doing("jeune-adele")).toBe("struck");
    expect(doing("vigilante")).toBeUndefined();
  });

  it("the god view shows each master's character and how sure he is of her", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    const f = snapshot(w).ships.find((s) => s.id === "marie-jeanne")!;
    expect(f.convoy?.master).toMatch(/^(timid|ordinary|stubborn)$/);
    expect(f.convoy?.sure).toBeGreaterThan(0.5);
    // Ticket T30, the playtest's seed 6: "takes us for an enemy (ordinary master, 90% sure we're French)".
    w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.believes = "enemy";
    expect(snapshot(w).ships.find((s) => s.id === "marie-jeanne")!.convoy?.sure).toBe(0);
  });
});

describe("gathering at the gun-brig (MM2)", () => {
  /** The level with our sloop taken far out of sight, so nothing alarms the convoy and nothing draws a merchant to her. */
  const alone = (seed: number) => {
    const w = knowTheFrenchIn(createFirstCommand(seed));
    ours(w).ship.x -= 30 * 1852;
    return w;
  };
  const sail = (w: ReturnType<typeof createFirstCommand>, minutes: number) => { for (let i = 0; i < minutes * 120; i++) stepWorld(w); };
  const merchants = (w: ReturnType<typeof createFirstCommand>) => w.convoy!.vessels.filter((x) => x.role === "merchant");

  it("at his first look, every master with nothing to fear makes for the gun-brig, each to his own place in the line astern of her", () => {
    const w = alone(1);
    sail(w, 0.5);
    for (const cv of merchants(w)) {
      expect(cv.state, cv.id).toBe("gathering");
      const v = w.ships.find((x) => x.id === cv.id)!;
      expect(v.order?.spec, cv.id).toMatchObject({ kind: "keep-station", target: "vigilante" });
    }
    const places = merchants(w).map((cv) => (w.ships.find((x) => x.id === cv.id)!.order!.spec as { at: { range: number } }).at.range);
    expect(new Set(places).size).toBe(places.length);
  });

  it("within two hours every merchant lies within half a mile of the gun-brig", () => {
    for (const seed of [1, 2]) {
      const w = alone(seed);
      sail(w, 120);
      const brig = w.ships.find((x) => x.id === "vigilante")!.ship;
      for (const cv of merchants(w)) {
        const m = w.ships.find((x) => x.id === cv.id)!.ship;
        expect(Math.hypot(m.x - brig.x, m.y - brig.y), `seed ${seed}: ${cv.id}`).toBeLessThan(926);
      }
    }
  }, 120_000);
});

describe("found out: the alarm, then strike or run (MM4)", () => {
  const cvOf = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
  const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
  const masterOf = (w: World, id: string, kind: MasterKind) => { cvOf(w, id).master = { kind, kept: 1 }; };
  /** Put a vessel `m` metres off on our starboard beam (where the starboard guns bear), or right astern. */
  const put = (w: World, id: string, m: number, where: "beam" | "astern" = "beam") => {
    const us = ours(w).ship, v = ship(w, id).ship, r = ((us.heading + (where === "beam" ? 90 : 180)) * Math.PI) / 180;
    v.x = us.x + Math.sin(r) * m;
    v.y = us.y + Math.cos(r) * m;
  };
  const look = (w: World, events: GameEvent[] = []) => { w.convoy!.nextLook = w.t; return stepConvoy(w, events); };
  const runOutAll = (w: World) => { const st = ensureGuns(ours(w)); for (const g of Object.values(st.state)) { g.stage = "run-out"; g.want = "run-out"; } };
  const fell = (w: World, id: string, off = 50): GameEvent => {
    const v = ship(w, id).ship;
    return { t: w.t, type: "ShotFell", significance: 0, data: { by: ours(w).id, target: id, x: v.x + off, y: v.y } };
  };

  it("under French colours, within hail her English build is plain to a timid or ordinary master; a stubborn master believes her French until her colours change", () => {
    for (const kind of ["timid", "ordinary", "stubborn"] as const) {
      const w = knowTheFrenchIn(createFirstCommand(1));
      showColours(ours(w), "french");
      masterOf(w, "marie-jeanne", kind);
      put(w, "marie-jeanne", PLAIN_RANGE - 20, "astern");
      look(w);
      expect(cvOf(w, "marie-jeanne").believes, kind).toBe(kind === "stubborn" ? "friend" : "enemy");
    }
  });

  it("an ordinary master sees through her at about half a mile as she closes, each at his own range; beyond it, never (T143)", () => {
    const at: number[] = [];
    for (let i = 0; i < 100; i++) {
      const w = knowTheFrenchIn(createFirstCommand(1));
      showColours(ours(w), "french");
      masterOf(w, "marie-jeanne", "ordinary");
      w.convoy!.dice = { "marie-jeanne": new Rng(1000 + i) };
      for (let r = 8 * CABLE; r > PLAIN_RANGE; r -= 0.1 * CABLE) {
        put(w, "marie-jeanne", r, "astern");
        look(w);
        if (cvOf(w, "marie-jeanne").believes === "enemy") { at.push(r); break; }
      }
    }
    expect(at.length).toBe(100);
    expect(Math.min(...at)).toBeGreaterThan(SEES_AT.ordinary![0] - 0.2 * CABLE);
    expect(Math.max(...at)).toBeLessThanOrEqual(SEES_AT.ordinary![1]);
    expect(at.reduce((a, b) => a + b, 0) / at.length / CABLE).toBeCloseTo(5, 0);
  });

  it("found out, she gives the alarm before anything else: her ensign at the masthead and a musket fired", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    put(w, "marie-jeanne", 3 * CABLE);
    readOurColours(w, "marie-jeanne");
    const out = look(w);
    const alarm = out.findIndex((e) => e.type === "MerchantAlarm" && e.data?.vessel === "marie-jeanne");
    const runs = out.findIndex((e) => e.type === "MerchantRuns" && e.data?.vessel === "marie-jeanne");
    expect(alarm).toBeGreaterThanOrEqual(0);
    expect(runs).toBeGreaterThan(alarm);
    expect(cvOf(w, "marie-jeanne").alarmAt).toBe(w.t);
  });

  it("found out within two cables she runs while our guns do not bear on her; under our guns, run out and bearing, she strikes, whatever her master", () => {
    for (const kind of ["timid", "ordinary", "stubborn"] as const) {
      const w = knowTheFrenchIn(createFirstCommand(1));
      showColours(ours(w), "own");
      masterOf(w, "marie-jeanne", kind);
      masterOf(w, "deux-freres", kind);
      put(w, "marie-jeanne", STRIKE_RANGE - 50, "astern");
      readOurColours(w, "marie-jeanne");
      look(w);
      expect(cvOf(w, "marie-jeanne").state, kind).toMatch(/^(running|covering)$/);
      runOutAll(w);
      put(w, "deux-freres", STRIKE_RANGE - 50, "beam");
      readOurColours(w, "deux-freres");
      look(w);
      expect(cvOf(w, "deux-freres").state, kind).toBe("struck");
    }
  });

  it("struck to a shot near her or a hit: a timid master at the first shot near him, an ordinary one at one in two, a stubborn one only when hit", () => {
    expect(strikeChance("timid", "shot near", 0)).toBe(1);
    expect(strikeChance("ordinary", "shot near", 0)).toBe(0.5);
    expect(strikeChance("ordinary", "second shot", 0)).toBe(0.85);
    expect(strikeChance("ordinary", "hit", 0)).toBe(0.85);
    expect(strikeChance("stubborn", "shot near", 0)).toBe(0);
    expect(strikeChance("stubborn", "second shot", 0)).toBe(0);
    expect(strikeChance("stubborn", "hit", 0)).toBe(0.85);
    for (const kind of MASTER_KINDS) {
      expect(strikeChance(kind, "point blank", -0.2)).toBe(1);
      expect(strikeChance(kind, "overhauled", -0.2)).toBe(1);
    }
    expect(strikeChance("ordinary", "shot near", 0.2)).toBeCloseTo(0.7);
    expect(strikeChance("ordinary", "second shot", -0.2)).toBeCloseTo(0.65);
    expect(strikeChance("ordinary", "second shot", 0.4)).toBe(1);
  });

  it("an ordinary master struck at by a shot falling near strikes about one time in two; a timid one always; a stubborn one never", () => {
    const struck: Record<string, number> = { timid: 0, ordinary: 0, stubborn: 0 };
    const trials = 100;
    for (const kind of MASTER_KINDS) {
      for (let i = 0; i < trials; i++) {
        const w = knowTheFrenchIn(createFirstCommand(1));
        masterOf(w, "marie-jeanne", kind);
        w.convoy!.dice = { "marie-jeanne": new Rng(i + 1) };
        stepConvoy(w, [fell(w, "marie-jeanne", ACROSS_BOWS - 30)]);
        if (cvOf(w, "marie-jeanne").state === "struck") struck[kind]!++;
      }
    }
    expect(struck.timid).toBe(trials);
    expect(struck.stubborn).toBe(0);
    expect(struck.ordinary! / trials).toBeGreaterThan(0.35);
    expect(struck.ordinary! / trials).toBeLessThan(0.65);
  });

  it("two shots falling in successive steps are told once that she stands on (playtest 2026-12-11: said twice in a second)", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    masterOf(w, "marie-jeanne", "stubborn");
    stepConvoy(w, [fell(w, "marie-jeanne")]);
    w.t += 0.5;
    const one = stepConvoy(w, [fell(w, "marie-jeanne", 200)]).filter((e) => e.type === "MerchantStandsOn");
    w.t += 0.5;
    const two = stepConvoy(w, [fell(w, "marie-jeanne", 200)]).filter((e) => e.type === "MerchantStandsOn");
    expect(one.length + two.length).toBeLessThanOrEqual(1);
  });

  // Ticket T30, the playtest's seed 5: "stands on, sir: the shot has not brought her to" and "has struck" in one minute.
  it("she is said to stand on a minute after the shot, and not if she has struck by then", () => {
    const standsOn = (e: GameEvent) => e.type === "MerchantStandsOn";
    const after = (w: World) => { const told: GameEvent[] = []; for (let s = 0; s < 90; s += 0.5) { w.t += 0.5; told.push(...stepConvoy(w, []).filter(standsOn)); } return told; };
    const w = knowTheFrenchIn(createFirstCommand(1));
    masterOf(w, "marie-jeanne", "stubborn");
    expect(stepConvoy(w, [fell(w, "marie-jeanne")]).filter(standsOn)).toEqual([]);
    const told = after(w);
    expect(told).toHaveLength(1);
    expect(told[0]!.t).toBeGreaterThanOrEqual(STOOD_ON_TELL);
    const w2 = knowTheFrenchIn(createFirstCommand(1));
    masterOf(w2, "marie-jeanne", "stubborn");
    stepConvoy(w2, [fell(w2, "marie-jeanne")]);
    cvOf(w2, "marie-jeanne").state = "struck";
    expect(after(w2)).toEqual([]);
  });

  it("a shot near her that does not make her strike sets her running, and she counts it: the next is the second shot", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    masterOf(w, "marie-jeanne", "stubborn");
    stepConvoy(w, [fell(w, "marie-jeanne")]);
    expect(cvOf(w, "marie-jeanne").believes).toBe("enemy");
    expect(cvOf(w, "marie-jeanne").state).toMatch(/^(running|covering)$/); // fled: for the fog or the brig (MM6)
    expect(cvOf(w, "marie-jeanne").shotsNear).toBe(1);
    w.t += 30; // the next gun, half a minute on
    stepConvoy(w, [fell(w, "marie-jeanne", 30)]);
    w.t = STOOD_ON_TELL; // told a minute after the first shot (ticket T30)
    expect(describeEvent(stepConvoy(w, []).find((e) => e.type === "MerchantStandsOn")!, w)).toBe("First lieutenant: Marie-Jeanne stands on, sir: the shot has not brought her to.");
    expect(cvOf(w, "marie-jeanne").shotsNear).toBe(2);
    stepConvoy(w, [fell(w, "marie-jeanne"), fell(w, "marie-jeanne", -40), fell(w, "marie-jeanne", 60)]); // two more after the two
    expect(cvOf(w, "marie-jeanne").state).toBe("struck"); // three in one fall: a broadside, point blank
  });

  it("the odds move: twenty more with the sloop plainly faster within a quarter mile; twenty less with an escort fighting within a mile, or the fog within half a mile", async () => {
    const { strikeModifier } = await import("../../src/orders/convoy.ts");
    const w = knowTheFrenchIn(createFirstCommand(1));
    const mj = ship(w, "marie-jeanne");
    put(w, "marie-jeanne", 2 * CABLE); // inside a quarter mile (463 m)
    mj.ship.u = 3 * KNOT;
    ours(w).ship.u = 3 * KNOT;
    expect(strikeModifier(w, mj)).toBe(0);
    ours(w).ship.u = 5 * KNOT;
    expect(strikeModifier(w, mj)).toBeCloseTo(0.2);
    const brig = ship(w, "vigilante");
    brig.ship.x = mj.ship.x + 0.5 * NAUTICAL_MILE;
    brig.ship.y = mj.ship.y;
    cvOf(w, "vigilante").believes = "enemy";
    captainOf(brig)!.fighting = true;
    expect(strikeModifier(w, mj)).toBeCloseTo(0);
    w.convoy!.fog = { x: mj.ship.x, y: mj.ship.y + 0.4 * NAUTICAL_MILE };
    expect(strikeModifier(w, mj)).toBeCloseTo(0); // one twenty less, for the escort or the fog
  });

  it("struck under French colours by a shot near her, a merchant leaves her colours down for ours", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    masterOf(w, "marie-jeanne", "timid");
    stepConvoy(w, [fell(w, "marie-jeanne")]);
    expect(cvOf(w, "marie-jeanne").state).toBe("struck");
    expect(colours(ship(w, "marie-jeanne"))).toBeNull();
  });
});

describe("the alarm heard and seen (MM5)", () => {
  const cvOf = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
  const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
  /** Put vessel `id` `m` metres from vessel `from` on bearing `deg`. */
  const near = (w: World, id: string, from: string, deg: number, m: number) => {
    const a = ship(w, from).ship, v = ship(w, id).ship, r = (deg * Math.PI) / 180;
    v.x = a.x + Math.sin(r) * m;
    v.y = a.y + Math.cos(r) * m;
  };
  const look = (w: World) => { w.convoy!.nextLook = w.t; return stepConvoy(w, []); };
  /**
   * Marie-Jeanne finds us out under French colours, within hail of us, so that she alone does: she
   * gives the alarm. The rest are taken far from us, where only her alarm can reach them.
   */
  function alarmed(): World {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    for (const v of w.ships.slice(1)) v.ship.x += 40 * 1852;
    cvOf(w, "marie-jeanne").master = { kind: "ordinary", kept: 1 };
    const mj = ship(w, "marie-jeanne").ship, us = ours(w).ship;
    mj.x = us.x + CABLE;
    mj.y = us.y;
    return w;
  }

  it("a merchant within a mile hears the musket at once, knows us an enemy and gives the alarm herself; one further off sees the ensign only once it flies, within two miles", () => {
    const w = alarmed();
    // Each far enough from the others that only Marie-Jeanne's alarm reaches her.
    near(w, "deux-freres", "marie-jeanne", 90, ALARM_HEARD - CABLE);
    near(w, "sainte-anne", "marie-jeanne", 0, COLOURS_READ - CABLE);
    near(w, "jeune-adele", "marie-jeanne", 180, COLOURS_READ + CABLE);
    look(w);
    expect(cvOf(w, "marie-jeanne").alarmAt).toBe(w.t);
    look(w);
    expect(cvOf(w, "deux-freres").believes).toBe("enemy");
    expect(cvOf(w, "deux-freres").alarmAt).toBeDefined();
    expect(cvOf(w, "sainte-anne").believes).toBe("friend");
    w.t += ALARM_UP;
    look(w);
    expect(cvOf(w, "sainte-anne").believes).toBe("enemy");
    expect(cvOf(w, "jeune-adele").believes).toBe("friend");
  });

  it("an escort that sees the alarm clears for action, and the officer of the watch says why", () => {
    const w = alarmed();
    near(w, "vigilante", "marie-jeanne", 60, 1.5 * NAUTICAL_MILE);
    look(w);
    w.t += ALARM_UP;
    const out = look(w);
    expect(cvOf(w, "vigilante").believes).toBe("enemy");
    expect(captainOf(ship(w, "vigilante"))?.fighting).toBe(true);
    const told = out.find((e) => e.type === "EscortAlerted")!;
    expect(told.data?.why).toBe("the alarm");
    expect(describeEvent(told, w)).toBe("Officer of the watch: Vigilante has hoisted her colours and is clearing for action, sir. She has seen the convoy's alarm.");
  });

  // Ticket T30, the playtest's seeds 5 and 6 at 08:00: "She has seen the convoy's alarm" before our lookout reported it.
  it("an escort alerted by an alarm we have not seen: the officer of the watch cannot say what alarmed her", () => {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "french");
    for (const v of w.ships.slice(1)) v.ship.x += 40 * 1852;
    const mj = cvOf(w, "marie-jeanne");
    mj.believes = "enemy";
    mj.alarmAt = w.t;
    near(w, "vigilante", "marie-jeanne", 60, ALARM_HEARD - CABLE);
    const told = look(w).find((e) => e.type === "EscortAlerted")!;
    expect(told.data?.why).toBe("the alarm");
    expect(mj.alarmTold).toBeFalsy();
    expect(describeEvent(told, w)).toBe("Officer of the watch: Vigilante has hoisted her colours and is clearing for action, sir. I can't make out what has alarmed her.");
    // Our own colours have been flying: he can guess (docs/review/mission-1-newcomer.md).
    showColours(ours(w), "own");
    expect(describeEvent(told, w)).toContain("She'll have made out our colours, or had an alarm from the convoy.");
  });

  it("a merchant's colours seen to come down as she strikes tell an escort within two miles, though she flew no alarm (the summons plan, section 6)", () => {
    const w = alarmed();
    near(w, "vigilante", "marie-jeanne", 60, 1.5 * NAUTICAL_MILE);
    const mj = cvOf(w, "marie-jeanne");
    mj.state = "struck"; // struck before her ensign could fly; the brig beyond the musket's mile
    showColours(ship(w, "marie-jeanne"), "none");
    const out = look(w);
    expect(cvOf(w, "vigilante").believes).toBe("enemy");
    const told = out.find((e) => e.type === "EscortAlerted")!;
    expect(describeEvent(told, w)).toBe("Officer of the watch: Vigilante has hoisted her colours and is clearing for action, sir. She has seen the Marie-Jeanne strike to us.");
    const far = alarmed();
    near(far, "vigilante", "marie-jeanne", 60, COLOURS_READ + CABLE);
    cvOf(far, "marie-jeanne").state = "struck";
    look(far);
    expect(cvOf(far, "vigilante").believes).toBe("friend");
  });

  it("our masthead reports each merchant's alarm once", () => {
    const w = alarmed();
    const first = look(w);
    const seen = first.filter((e) => e.type === "MerchantAlarmSeen");
    expect(seen).toHaveLength(1);
    expect(describeEvent(seen[0]!, w)).toBe("Lookout: Deck there! Marie-Jeanne has a flag at her masthead, and she's fired a musket!");
    w.t += ALARM_UP;
    expect(look(w).filter((e) => e.type === "MerchantAlarmSeen")).toHaveLength(0);
  });

  it("under French colours, the first lieutenant draws the conclusion and offers to hoist our own, once", () => {
    const w = alarmed();
    const out = look(w);
    const asked = out.find((e) => e.type === "Inquiry");
    expect(asked?.data).toMatchObject({ kind: "false-colours", facts: { alarm: "Marie-Jeanne" }, proposal: { kind: "colours", show: "own" } });
    expect(describeEvent(asked!, w)).toBe("First lieutenant: That's the alarm given, sir: Marie-Jeanne is telling the convoy what we are. Our French colours will deceive nobody now. Shall I hoist our own?");
    cvOf(w, "deux-freres").alarmAt = w.t;
    near(w, "deux-freres", "marie-jeanne", 0, CABLE);
    w.officers.inquiry = null;
    expect(look(w).filter((e) => e.type === "Inquiry")).toHaveLength(0);
  });
});

describe("where a runner goes (MM6)", () => {
  const cvOf = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
  const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
  const at = (w: World, id: string, x: number, y: number) => { const v = ship(w, id).ship; v.x = x; v.y = y; };
  const look = (w: World) => { w.convoy!.nextLook = w.t; return stepConvoy(w, []); };
  /**
   * Our colours up, the gun-brig at the origin and fighting; the sloop two miles south of her; the fog
   * far to the east. Every merchant but the Sainte-Anne is taken far off; she is put where the test says.
   */
  function scene(): World {
    const w = knowTheFrenchIn(createFirstCommand(1));
    showColours(ours(w), "own");
    for (const v of w.ships.slice(1)) v.ship.x += 60 * 1852;
    at(w, "vigilante", 0, 0);
    at(w, "pelican", 0, -2 * NAUTICAL_MILE);
    w.convoy!.fog = { x: 20 * NAUTICAL_MILE, y: 0 };
    cvOf(w, "vigilante").believes = "enemy";
    captainOf(ship(w, "vigilante"))!.fighting = true;
    // Each master's own judgement, here: none obeys the brig's signals but the last (escort-signals.test.ts has them).
    for (const x of w.convoy!.vessels) if (x.role === "merchant") x.obeys = { "close-on-me": false, "make-for-fog": true };
    return w;
  }
  /** The true bearing from the brig of the merchant's station on her. */
  const coverBearing = (w: World) => {
    const brig = ship(w, "vigilante").ship, task = ship(w, "sainte-anne").crew.station!;
    const b = ("bearing" in task.at! ? task.at.bearing : 0) + brig.heading;
    return ((b % 360) + 360) % 360;
  };

  it("a merchant nearer the gun-brig than we are, her way to it clear of us, makes for the brig's far side from us, under her guns", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE); // found out by our colours, a mile off
    const out = look(w);
    expect(cvOf(w, "sainte-anne").state).toBe("covering");
    expect(ship(w, "sainte-anne").order?.spec).toMatchObject({ kind: "keep-station", target: "vigilante", mode: "station", at: { range: COVER } });
    // The sloop is to the south of the brig, so the far side is the north.
    expect(Math.abs(norm180(coverBearing(w) - 0))).toBeLessThan(10);
    const told = out.find((e) => e.type === "MerchantTakesCover")!;
    expect(describeEvent(told, w)).toBe("Officer of the watch: Sainte-Anne is making for the Vigilante, sir, to get under her guns.");
  });

  it("as the sloop moves round the brig, the place she makes for moves to keep the brig between them", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(w);
    at(w, "pelican", -2 * NAUTICAL_MILE, 0); // now to the west of the brig
    look(w);
    expect(Math.abs(norm180(coverBearing(w) - 90))).toBeLessThan(10);
  });

  it("one whose way to the brig passes near the sloop, or who is nearer the fog, runs for the fog", () => {
    const w = scene();
    at(w, "sainte-anne", 0, -2.6 * NAUTICAL_MILE); // beyond the sloop from the brig
    look(w);
    expect(cvOf(w, "sainte-anne").state).toBe("running");
    const v = scene();
    v.convoy!.fog = { x: 0.5 * NAUTICAL_MILE, y: -0.6 * NAUTICAL_MILE };
    at(v, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(v);
    expect(cvOf(v, "sainte-anne").state).toBe("running");
  });

  it("with the gun-brig beaten, or an escort struck, a merchant under cover gives it up and runs for the fog", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(w);
    expect(cvOf(w, "sainte-anne").state).toBe("covering");
    const furet = ship(w, "furet");
    furet.rulings = { ...(furet.rulings ?? {}), beaten: { t: 0, why: "men" } } as typeof furet.rulings;
    const out = look(w);
    expect(cvOf(w, "sainte-anne").state).toBe("running");
    expect(describeEvent(out.find((e) => e.type === "MerchantRuns")!, w)).toBe("Officer of the watch: Sainte-Anne has made all sail and is running, sir. She's obeying the brig's signal, I think.");
  });

  it("on her way to the brig, with the sloop come between, she gives it up and runs for the fog", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(w);
    at(w, "pelican", 0.3 * NAUTICAL_MILE, -0.7 * NAUTICAL_MILE); // across her way, nearer the brig than she is
    look(w);
    expect(cvOf(w, "sainte-anne").state).toBe("running");
  });

  it("under cover she still strikes when overhauled under our guns", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(w);
    const st = ensureGuns(ours(w));
    for (const g of Object.values(st.state)) { g.stage = "run-out"; g.want = "run-out"; }
    const us = ours(w).ship, sa = ship(w, "sainte-anne").ship, r = ((us.heading + 90) * Math.PI) / 180;
    sa.x = us.x + Math.sin(r) * CABLE;
    sa.y = us.y + Math.cos(r) * CABLE;
    look(w);
    expect(cvOf(w, "sainte-anne").state).toBe("struck");
  });
  /** A broadside of `by` (ours when absent) at `target`, as the world step hands it to the convoy. */
  const broadside = (w: World, target: string, by?: string): GameEvent =>
    ({ t: w.t, type: "ShotsFired", significance: 1, data: { side: "larboard", guns: 1, shots: [{ target }], ...(by ? { by } : {}) } });
  const lookAt = (w: World, ours: GameEvent[], theirs: GameEvent[] = []) => { w.convoy!.nextLook = w.t; return stepConvoy(w, ours, theirs); };

  // T70 (the user, 2026-12-15): "once firing starts, the merchants should run away from the English sloop."
  it("at the first gun of ours at an escort, the Sainte-Anne leaves her cover under the brig and runs for the fog", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(w);
    expect(cvOf(w, "sainte-anne").state).toBe("covering");
    const out = lookAt(w, [broadside(w, "vigilante")]);
    expect(cvOf(w, "sainte-anne").state).toBe("running");
    const told = out.find((e) => e.type === "MerchantRuns")!;
    expect(describeEvent(told, w)).toBe("Officer of the watch: Sainte-Anne has made all sail and is running, sir. She has heard the guns.");
    expect(snapshot(w).ships.find((x) => x.id === "sainte-anne")!.convoy?.doing).toMatch(/running for the fog, the guns heard$/);
  });

  it("the escort's first gun at us does the same; a gun at a merchant does not", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(w);
    lookAt(w, [broadside(w, "marie-jeanne")]);
    expect(cvOf(w, "sainte-anne").state).toBe("covering");
    lookAt(w, [], [broadside(w, ours(w).id, "vigilante")]);
    expect(cvOf(w, "sainte-anne").state).toBe("running");
  });

  it("once the guns have opened, a merchant found out runs for the fog where she would have gone to the brig", () => {
    const before = scene();
    at(before, "sainte-anne", NAUTICAL_MILE, NAUTICAL_MILE); // beyond the brig from us, three miles off
    lookAt(before, []);
    expect(cvOf(before, "sainte-anne").state).toBe("covering");
    const w = scene();
    at(w, "sainte-anne", NAUTICAL_MILE, NAUTICAL_MILE);
    lookAt(w, [broadside(w, "vigilante")]);
    expect(cvOf(w, "sainte-anne").state).toBe("running");
  });

  it("a merchant beyond the sound of the guns keeps her cover", () => {
    const w = scene();
    at(w, "sainte-anne", 0.5 * NAUTICAL_MILE, -1.2 * NAUTICAL_MILE);
    look(w);
    at(w, "pelican", 0, -7 * NAUTICAL_MILE);
    lookAt(w, [broadside(w, "vigilante")]);
    expect(cvOf(w, "sainte-anne").state).toBe("covering");
  });

  it("running for the fog with the sloop across her way, she steers to pass her no nearer than SHUN", () => {
    const w = scene();
    // The fog due east, the sloop a mile east of her and a little south: the straight way passes within a cable.
    w.convoy!.fog = { x: 20 * NAUTICAL_MILE, y: 3 * NAUTICAL_MILE };
    at(w, "sainte-anne", 0, 3 * NAUTICAL_MILE);
    at(w, "pelican", NAUTICAL_MILE, 3 * NAUTICAL_MILE - 0.5 * CABLE);
    lookAt(w, [broadside(w, "vigilante")]);
    expect(cvOf(w, "sainte-anne").state).toBe("running");
    const spec = ship(w, "sainte-anne").order?.spec as { kind: string; heading: number };
    expect(spec.kind).toBe("steer");
    // Away from the sloop, north of east: on that heading she passes the sloop no nearer than SHUN (a whole degree
    // of rounding allowed).
    expect(norm180(90 - spec.heading)).toBeGreaterThan(0);
    const h = (spec.heading * Math.PI) / 180, dx = NAUTICAL_MILE, dy = -0.5 * CABLE;
    expect(Math.abs(dx * Math.cos(h) - dy * Math.sin(h))).toBeGreaterThan(SHUN - NAUTICAL_MILE * Math.PI / 180);
  });
});
