/** The corvette that ran ahead of her fleet: her run past us, her signal, the frigate that has it, and how the day ends (src/orders/picket.ts, picket-watch.ts; docs/design/level-3-the-fight.md). */
import { describe, expect, it } from "vitest";
import { FRIENDS, picketLevel } from "../../src/cli/picket-level.ts";
import { norm180 } from "../../src/core/angles.ts";
import { bearingTo, rangeTo } from "../../src/core/relative.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { seenAt } from "../../src/orders/boarding-mind.ts";
import { forceWords } from "../../src/orders/force.ts";
import { lightNow } from "../../src/orders/clarity.ts";
import { knownOf } from "../../src/orders/known.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { hoistsFlying, hoistsOf } from "../../src/orders/signals.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { showColours } from "../../src/orders/colours.ts";
import { setGunTarget } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { SIGNAL } from "../../src/orders/picket.ts";
import { prizeCourse } from "../../src/orders/picket-watch.ts";
import { picketAdvice, picketReport, picketWords } from "../../src/present/picket-words.ts";
import { ordersPut } from "../../src/cli/laid.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { flee } from "../../src/orders/convoy.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";

const NORTH = { from: 0, kn: 14 };
const run = (w: World, secs: number, until?: () => boolean): GameEvent[] => { const out: GameEvent[] = [], end = w.t + secs; while (w.t < end && !until?.()) out.push(...stepWorld(w)); return out; };
const of = (es: GameEvent[], what: string) => es.filter((e) => e.type === "Picket" && e.data!.what === what);
/** The corvette so many miles from us on a bearing, and the frigate far off. */
function level(at: { bearing: number; nm: number }, wind = NORTH): World {
  const w = picketLevel(1, { wind, soldiers: 0 }), a = (at.bearing * Math.PI) / 180, me = ours(w).ship;
  w.officers.enabled = false;
  w.t = 86_400 + 1800; w.picket!.next = w.picket!.friend.next = 0; // an hour after sunrise
  Object.assign(w.ships[1]!.ship, { x: me.x + at.nm * NAUTICAL_MILE * Math.sin(a), y: me.y + at.nm * NAUTICAL_MILE * Math.cos(a) });
  return w;
}

describe("her guns, once she is ours", () => {
  // Played from the page, 2027-01-01: carried over her rail at 8.42, she fired into the Pelican from 9.13 to 11.04 with twenty of our own people aboard her.
  it("are silent, whoever commanded her when she struck: her people are sent from them, and nobody fires them at us again", () => {
    const w = level({ bearing: 90, nm: 0.3 }), v = w.ships[1]!, cv = w.convoy!.vessels[0]!;
    beatToQuarters(w, v); v.quarters!.readyAt = w.t; run(w, 2);
    runOut(w, "starboard", v); runOut(w, "larboard", v); setGunTarget(w, ours(w).id, v);
    // Fast to us, the fight on deck had her captain from his guns; and with her people gone the picket leaves her nobody.
    v.officer = null; run(w, 90); v.guns!.fire = "as-they-bear"; run(w, 60);
    expect(v.guns!.lastFired).toBeGreaterThan(w.t - 60); // she would fire, if she might
    cv.state = "taken"; showColours(v, "british"); takePrize(w, v); run(w, 1); const t = w.t;
    run(w, 300); expect(v.guns!.lastFired).toBeLessThan(t); expect(v.quarters).toBeNull();
    // Nor is she spoken of by the flag that was last read over her.
    expect(forceWords(w, ours(w), v)).toMatch(/, our colours over hers\./); expect(forceWords(w, ours(w), v)).not.toMatch(/French/);
  });
});

describe("her captain, when he would sooner have us by boarding", () => {
  // The escorts' rule for a beaten sloop (press.ts) took the order from him the step after he gave it, and no French captain of a level with a convoy could come aboard of us (2027-01-02).
  const shotAbout = () => {
    const w = level({ bearing: 90, nm: 0.06 }), v = w.ships[1]!, c = captainOf(v)!;
    for (const x of [ours(w), v]) { beatToQuarters(w, x); x.quarters!.readyAt = w.t; }
    c.temperament = "eager"; run(w, 300, () => seenAt(w, v, ours(w)) !== null); run(w, 11); c.mind!.eye = 1;
    Object.assign(v.ship, { x: ours(w).ship.x + 150, y: ours(w).ship.y });
    // Who fell before he first looked he does not know.
    const r = rulingsOf(ours(w)); for (const g of billFor(ours(w).cls).groups.slice(0, 4)) r.out[g.id] = Math.floor(g.men / 2);
    return { w, v, c };
  };
  it("it is his own judgement, and his order stands till he thinks better of it", () => {
    const { w, v, c } = shotAbout(), es = run(w, 120, () => c.mind!.comes !== undefined);
    expect(es.some((e) => e.data?.what === "means-to-board")).toBe(true);
    let without = 0; run(w, 60, () => { if (c.mind!.comes !== undefined && !c.boarding) without++; return !captainOf(v); });
    expect(without).toBe(0); expect(v.crew.task?.kind).toBe("alongside");
  });
  it("an order to board that is not his own is still taken from him while we are not beaten", () => {
    const { w, c } = shotAbout(); delete c.mind; c.boarding = true; run(w, 11);
    expect(c.boarding).toBeUndefined();
  });
});

describe("the prize retaken by her friend", () => {
  it("she runs under sail that her own rig has, and the game goes on", () => {
    // Every vessel of a level with a stranger in it was taken for a lugger once retaken, and given "reefed lugs": the game stopped with an error.
    const w = level({ bearing: 90, nm: 3 }, { from: 0, kn: 19 }), her = w.ships[1]!, cv = w.convoy!.vessels[0]!;
    cv.state = "lying-to"; flee(w, cv, her, "retaken", []);
    expect(cv.state).toBe("running"); run(w, 60); expect(her.ship.u).toBeGreaterThan(0);
  });
});

describe("the corvette for getting back to her friends", () => {
  it("seeing us, she makes her signal, fires six guns with no ball, and stands on toward them with us in her road", () => {
    const w = level({ bearing: 15, nm: 3 }), v = w.ships[1]!, es = run(w, 500);
    expect(hoistsOf(v)[0]!.flags).toEqual(SIGNAL);
    expect(of(es, "gun")).toHaveLength(6);
    expect(Math.abs(norm180(v.ship.heading - FRIENDS))).toBeLessThan(60);
    expect(w.picket!.mood).toBe("running");
  });
  it("the page is sent her three flags as they look, and each gun with no ball from her lee side", () => {
    const w = level({ bearing: 15, nm: 0.8 }, { from: 100, kn: 14 }); run(w, 300); run(w, 90, () => w.picket!.blank === w.t);
    const f = captainFrame(w), t = f.things.find((x) => x.id === w.picket!.her)!, g = f.boatGuns!.find((x) => x.gun === "signal")!, h = (t.heading * Math.PI) / 180;
    expect(t.hoists![0]!.looks.map((l) => l.pattern)).toEqual(["vertical-halves", "quartered", "centre"]);
    // The wind on her larboard side: to starboard of her, and forward of her middle.
    const dx = g.dx - t.dx, dy = g.dy - t.dy; expect(dx * Math.cos(h) - dy * Math.sin(h)).toBeGreaterThan(2); expect(dx * Math.sin(h) + dy * Math.cos(h)).toBeGreaterThan(5); expect(g.flash).toBe(true);
  });
  it("with water enough on one side she gives us a wide berth, and does not give up half her way for it", () => {
    // The wind square across her road, so that either side of it is the same to her: with us to the westward of it she keeps to the eastward, and the other way about.
    for (const [bearing, side] of [[50, -1], [0, 1]] as const) {
      const w = level({ bearing, nm: 2 }, { from: FRIENDS + 90, kn: 14 }), v = w.ships[1]!; run(w, 180);
      const off = norm180(v.ship.heading - FRIENDS); expect(Math.sign(off)).toBe(side); expect(Math.abs(off)).toBeLessThan(65);
    }
  });
  it("with us close to her for three minutes she turns and fights; clear of us and past us, she runs again", () => {
    const w = level({ bearing: 90, nm: 0.2 }), v = w.ships[1]!;
    for (let i = 0; i < 30; i++) { run(w, 10); Object.assign(v.ship, { x: ours(w).ship.x + 300, y: ours(w).ship.y }); }
    expect(hoistsFlying(v, w.t)).toHaveLength(0); // there is nobody to read them now
    expect(w.picket!.mood).toBe("fighting"); expect(w.picket!.action).toBeDefined();
    Object.assign(v.ship, { x: ours(w).ship.x - 600, y: ours(w).ship.y - 1600 }); run(w, 15);
    expect(w.picket!.mood).toBe("running");
  });
  it("let by, she is gone, and the day is over", () => {
    const w = level({ bearing: FRIENDS, nm: 2.4 }), es = run(w, 2400, () => !!w.picket!.watch?.over);
    expect(of(es, "past")).toHaveLength(1); expect(w.picket!.watch!.over!.how).toBe("by");
    expect(picketReport(w).join(" ")).toMatch(/to the westward of Ushant/);
  });
});

describe("the frigate", () => {
  it("does nothing while she hears and sees nothing; at our broadsides within fourteen miles she makes for them and repeats the signal", () => {
    const w = level({ bearing: 15, nm: 4 }), f = w.ships[2]!; w.picket!.signal = w.t; w.picket!.guns.left = 0;
    const me = ours(w).ship, away = (nm: number) => Object.assign(f.ship, { x: me.x, y: me.y - nm * NAUTICAL_MILE });
    away(18); run(w, 30); w.lastGun = { t: w.t, x: me.x, y: me.y }; run(w, 30);
    expect(w.picket!.friend.mood).toBe("standing");
    away(13); w.lastGun = { t: w.t, x: me.x, y: me.y }; run(w, 30);
    expect(w.picket!.friend.mood).toBe("comes"); expect(hoistsOf(f)[0]!.flags).toEqual(SIGNAL);
    const before = rangeTo(f.ship, me); run(w, 900);
    expect(rangeTo(f.ship, ours(w).ship)).toBeLessThan(before);
  });
  it("near enough to fight she is a captain like another; and after three hours she gives us up", () => {
    const w = level({ bearing: 15, nm: 4 }), f = w.ships[2]!, me = ours(w).ship;
    Object.assign(w.picket!.friend, { mood: "comes", from: w.t }); Object.assign(f.ship, { x: me.x, y: me.y - 2.5 * NAUTICAL_MILE }); run(w, 120);
    expect(w.picket!.friend.mood).toBe("fights"); expect(captainOf(f)!.enemy).toBe(ours(w).id);
    w.picket!.friend.from = w.t - 3 * 3600; Object.assign(f.ship, { x: me.x, y: me.y - 5 * NAUTICAL_MILE }); run(w, 30);
    expect(w.picket!.friend.mood).toBe("back"); expect(f.officer ?? null).toBeNull();
  });
});

describe("the frigate told of", () => {
  it("keeps her signal flying till she is near enough to fight with", () => {
    const w = level({ bearing: 15, nm: 4 }), f = w.ships[2]!, me = ours(w).ship, off = (nm: number) => Object.assign(f.ship, { x: me.x, y: me.y - nm * NAUTICAL_MILE });
    off(5); w.lastGun = { t: w.t, x: me.x, y: me.y }; run(w, 60); off(2.5); run(w, 120);
    expect(w.picket!.friend.mood).toBe("fights"); expect(hoistsFlying(f, w.t)).toHaveLength(1);
    off(0.8); run(w, 30); expect(hoistsFlying(f, w.t)).toHaveLength(0);
  });
  it("by the name that our people have for her, though she fires on us", () => {
    const w = level({ bearing: 15, nm: 4 }), f = w.ships[2]!.ship, me = ours(w).ship; Object.assign(f, { x: me.x, y: me.y - 4 * NAUTICAL_MILE }); run(w, 200);
    expect(describeEvent({ t: w.t, type: "OpenedFire", significance: 2, data: { by: w.picket!.frigate, name: "Cocarde" } }, w)).toMatch(/Master: The .*(sail|ship|frigate) has opened fire on us, sir!/);
  });
  it("by the master: what is seen of her, how far off, and when she would be up; and nothing advised", () => {
    const w = level({ bearing: 15, nm: 4 }), d = { who: "master", rel: 90, nm: 9, mins: 110, hers: "fights" };
    const said = ["friend-made", "friend-in"].map((what) => picketWords({ ...d, what }, w));
    for (const x of said) { expect(x).toMatch(/nine miles off/); expect(x).toMatch(/up with us in two hours/); expect(x).not.toMatch(/\(|must|should|finish|leave/i); }
  });
});

describe("the fleet, hailed from the masthead in the fight", () => {
  const fight = (frigate: "comes" | "standing" = "comes") => {
    const w = level({ bearing: 90, nm: 4 }), p = w.picket!; p.action = w.t; if (frigate === "comes") { p.friend.mood = "comes"; p.friend.from = w.t; }
    return w;
  };
  const played = (w: World) => { const es: GameEvent[] = []; for (let i = 0; i < 170; i++) { Object.assign(w.ships[1]!.ship, { x: ours(w).ship.x + 700, y: ours(w).ship.y }); es.push(...run(w, 10)); } return es; };
  const aloft = (es: GameEvent[]) => es.filter((e) => e.type === "Picket" && ["fleet", "line", "line-off"].includes(String(e.data!.what)));
  it("is a sail to the southward, and ten minutes later ships of the line and how many; the master says what it means for the time, and nobody what to do", () => {
    const w = fight(), es = aloft(played(w)), said = es.map((e) => describeEvent(e, w)!);
    expect(es.map((e) => e.data!.what)).toEqual(["fleet", "line", "line-off"]); expect(es[1]!.t - es[0]!.t).toBe(600);
    expect(es.slice(0, 2).every((e) => e.data!.stop)).toBe(true);
    expect(said[0]).toMatch(/Lookout: Deck there! .*southward/); expect(said[1]).toMatch(/^Mr Hext, at the masthead: .*ships of the line.*Three masts.*seven.*westward/); expect(said[2]).toMatch(/Master: .*leeward.*most of the day/);
    for (const x of said) expect(x).not.toMatch(/\(|should|must|leave her|finish/i);
  });
  it("is not hailed while nobody has had her signal, nor by a captain who let her by", () => {
    expect(aloft(played(fight("standing")))).toHaveLength(0);
    const w = level({ bearing: FRIENDS, nm: 2.4 }); expect(aloft(run(w, 2400, () => !!w.picket!.watch?.over))).toHaveLength(0);
  });
  it("draws on nobody's dice and moves nothing", () => {
    const end = (told: boolean) => { const w = fight(); if (told) w.picket!.watch = { told: { fleet: 0, line: 0 }, next: w.t }; played(w); return JSON.stringify([w.rng, w.ships.map((v) => [v.ship.x, v.ship.y, v.ship.heading, v.rulings?.log.length])]); };
    expect(end(true)).toBe(end(false));
  });
  it("once hailed, every ending that is told says whom the frigate spoke to; before it, that he has not seen them", () => {
    for (const how of ["away", "left", "retaken", "by", "taken"] as const) for (const hailed of [false, true]) {
      const w = fight(); run(w, 20); const p = w.picket!; p.watch = { ...p.watch!, over: { how, t: w.t }, told: { friend: 0, made: 0, flags: 0, ...(hailed ? { fleet: w.t, line: w.t } : {}) } };
      const said = picketReport(w).join(" ");
      expect(/whom you have not seen/.test(said), `${how} ${hailed}`).toBe(!hailed); expect(/seven ships of the line that Mr Hext counted/.test(said)).toBe(hailed); expect(said).not.toMatch(/undefined/);
    }
  });
});

/** What the page makes of an officer's words: a button for each order in them that is understood (laid.ts). */
const buttons = (said: string, w: World) => ordersPut(said, (x) => { const it = interpretOffline(x, contextFor(w)); return !it.unresolved && it.reply.kind === "directive"; }).answers;

/** What an order is understood as, step by step. */
const intents = (x: string, w: World) => { const r = interpretOffline(x, contextFor(w)).reply, out: string[] = []; for (let d = r.kind === "directive" ? r.directive : undefined; d; d = d.then) out.push(d.intent.kind); return out; };

describe("the chase", () => {
  it("running from us within reach of the long sixes, the three orders for them are one button", () => {
    const w = level({ bearing: 15, nm: 4 }), her = w.ships[1]!, me = ours(w).ship; run(w, 20);
    Object.assign(her.ship, { x: me.x, y: me.y - 6 * CABLE }); run(w, 90); expect(rangeTo(her.ship, me)).toBeLessThan(8 * CABLE);
    expect(buttons(picketAdvice(w)!, w)).toEqual(["shift guns to the bow ports, then aim at her rigging, then fire as they bear"]);
  });
  it("by us, there is a button to chase her and a button to let her go", () => {
    const w = level({ bearing: 15, nm: 4 }); run(w, 20);
    expect(buttons(picketWords({ who: "first-lieutenant", what: "past", rel: 180, nm: 2 }, w), w)).toEqual([expect.stringMatching(/^chase the /), "haul our wind"]);
  });
});

describe("the corvette struck", () => {
  const struck = () => { const w = level({ bearing: 90, nm: 0.3 }); run(w, 20); rulingsOf(w.ships[1]!).beaten = { t: w.t, why: "men" }; run(w, 20); return w; };
  it("at the guns she is not ours till there are people in her; and the day is not over with the fight", () => {
    const w = struck();
    expect(w.picket!.watch!.fought!.how).toBe("struck"); expect(w.handToHand).toBeUndefined(); expect(w.picket!.watch!.over).toBeUndefined();
    expect(w.convoy!.vessels[0]!.state).toBe("struck"); run(w, 400); expect(w.convoy!.vessels[0]!.state).toBe("struck");
  });
  it("struck with our people in her, she is ours in five minutes; and when the frigate has gone back, we are away with her", () => {
    const w = struck(); w.picket!.watch!.possess = w.t + 30;
    const es = run(w, 120);
    expect(w.convoy!.vessels[0]!.state).toBe("taken"); expect(w.ships[1]!.prize).toBeDefined();
    // All that gets the two of them away is in the one offer: the prize alone signalled to follow, he lay hove to for four hours till the frigate was up (played from the page, 2027-01-01).
    expect(picketWords(of(es, "ours")[0]!.data!, w)).toMatch(/\(steer .*; make all sail; signal the .* to follow us\)/);
    expect(buttons(picketWords(of(es, "ours")[0]!.data!, w), w)).toEqual([expect.stringMatching(/^steer .*, then make all sail, then signal the .* to follow us$/)]);
    // The signal first, the course and the sail were read as signals to the prize, and our own ship lay where she was.
    for (const said of [picketWords(of(es, "ours")[0]!.data!, w), picketAdvice(w)!]) expect(buttons(said, w).map((x) => intents(x, w))).toEqual([["steer", "make-sail", "signal-vessel"]]);
    w.picket!.friend.mood = "back"; run(w, 30);
    expect(w.picket!.watch!.over!.how).toBe("away"); expect(picketReport(w).join(" ")).toMatch(/signal book/);
  });
  it("a frigate that came up and fought for her is told of as having fought, and not as never having arrived", () => {
    const w = level({ bearing: 15, nm: 4 }), f = w.ships[2]!, me = ours(w).ship, p = w.picket!; p.friend.mood = "comes"; p.friend.from = w.t;
    f.ship.x = me.x; f.ship.y = me.y - 2.5 * NAUTICAL_MILE; run(w, 120); expect(p.friend.mood).toBe("fights");
    for (const mood of ["back", "fights"] as const) {
      p.friend.mood = mood; p.watch = { ...p.watch!, over: { how: "away", t: w.t } } as typeof p.watch;
      const said = picketReport(w).join(" ");
      expect(said).toMatch(/fought you for her/); expect(said).not.toMatch(/three hours making for the smoke|hammock boards/);
    }
  });
  it("left astern with nobody in her, he is told of it once, and then she is French again with no frigate near her", () => {
    const w = struck(), v = w.ships[1]!, far = (nm: number) => Object.assign(v.ship, { x: ours(w).ship.x + nm * NAUTICAL_MILE, y: ours(w).ship.y });
    far(1.2); const es = run(w, 30); expect(of(es, "leaving")).toHaveLength(1); expect(picketWords(of(es, "leaving")[0]!.data!, w)).toMatch(/nobody of ours in her/);
    far(4); run(w, 30); expect(w.picket!.watch!.over!.how).toBe("left"); expect(picketReport(w).join(" ")).not.toMatch(/frigate has come up/);
  });
  it("left with nobody in her and the frigate beside her, she is French again", () => {
    const w = struck(), v = w.ships[1]!;
    for (let i = 0; i < 20; i++) { Object.assign(v.ship, { x: ours(w).ship.x + 6 * CABLE, y: ours(w).ship.y }); Object.assign(w.ships[2]!.ship, { x: v.ship.x + 250, y: v.ship.y }); run(w, 10); }
    expect(w.picket!.watch!.over!.how).toBe("left");
  });
  it("the course to be off by is one that two brigs can lie, away from the frigate and toward home", () => {
    for (const from of [0, 45, 315, 68]) {
      const w = level({ bearing: 90, nm: 1 }, { from, kn: 14 }), h = prizeCourse(w);
      expect(Math.abs(norm180(h - w.wind.meanDir))).toBeGreaterThan(60); expect(Math.abs(norm180(h - 33))).toBeLessThan(100);
    }
  });
  it("they find each other in the dark before sunrise, two or three miles apart, each as soon as the other, and her captain is awake", () => {
    for (const seed of [1, 2, 3]) {
      const w = picketLevel(seed), v = w.ships[1]!, was = v.ship.heading; let at: number | undefined;
      run(w, 2400, () => { if (at === undefined && knownOf(ours(w), v.id)) at = rangeTo(ours(w).ship, v.ship) / NAUTICAL_MILE; return at !== undefined; });
      expect(at, `seed ${seed}`).toBeGreaterThan(1.5); expect(at, `seed ${seed}`).toBeLessThan(2.8);
      // And we are between her and her friends: she bears from us as they do from her, or near it.
      // Between her and her friends, and to windward of the line to them, from where he can come down to her.
      const road = FRIENDS + 180, aside = norm180(bearingTo(v.ship, ours(w).ship) - FRIENDS) * (norm180(w.wind.meanDir - road) < 0 ? 1 : -1);
      expect(aside, `seed ${seed}`).toBeGreaterThan(14); expect(aside, `seed ${seed}`).toBeLessThan(30);
      expect(lightNow(w)).toBeLessThan(1); expect(w.picket!.signal).toBeUndefined(); // no flags can be read yet
      run(w, 120); expect(knownOf(v, ours(w).id)).toBeTruthy(); expect(captainOf(v)!.nextLook).toBeGreaterThan(w.t - 20);
      expect(Number.isFinite(was)).toBe(true);
      run(w, 1500, () => w.picket!.signal !== undefined); expect(w.picket!.signal).toBeDefined(); expect(lightNow(w)).toBeGreaterThanOrEqual(1);
    }
  });
  it("the frigate keeps her place in the chain while she waits, and does not sail away from it", () => {
    const w = level({ bearing: 20, nm: 9 }), f = w.ships[2]!, x = f.ship.x, y = f.ship.y; f.ship.x = x; w.picket!.signal = w.t; w.picket!.guns.left = 0;
    let far = 0; for (let i = 0; i < 90; i++) { run(w, 60); if (w.picket!.friend.mood !== "standing") break; far = Math.max(far, Math.hypot(f.ship.x - x, f.ship.y - y)); }
    expect(far / NAUTICAL_MILE).toBeLessThan(2.5);
  });
  it("how she looks is told of her by what she is known as, and her name is not given before anybody has read it", () => {
    const w = level({ bearing: 20, nm: 1.5 }), v = w.ships[1]!; w.officers.enabled = true; w.picket!.guns.left = 0; beatToQuarters(w, ours(w));
    const es = run(w, 1500, () => false).filter((e) => e.type === "HerLooks" && e.data!.vessel === v.id && !knownOf(ours(w), v.id)?.named);
    expect(es.length).toBeGreaterThan(0);
    for (const e of es) expect(describeEvent(e, w)).toMatch(/^.*The (brig|strange sail)/);
  });
});
