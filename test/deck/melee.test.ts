/** The men of a fight on deck, placed from the captain's frame (docs/design/boarding-while-fighting.md, B9): as many as he sees, each in a place of his own. */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { callBand, grapeAt, keepFast, post, sendBand, stepBoarding } from "../../src/orders/boarding.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { deckSeen, type DeckSeen, type SeenBody } from "../../src/present/deck-seen.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { shapeOf } from "../../src/ship/shape.ts";
import { CAPTAIN_ROOM } from "../../tools/deck/src/crew.ts";
import { crossingAt, outOfThings, railAt, waistBlock, type Lie } from "../../tools/deck/src/ground.ts";
import { KEPT, Melee, type Fighter } from "../../tools/deck/src/melee.ts";

const brig = shapeOf(ALBATROSS), SHIPS = { ours: brig, hers: brig }, LIE: Lie = { ahead: 10, right: 9.3, turned: 0 };
const body = (id: string, side: "ours" | "hers", men: number, o: Partial<SeenBody> = {}): SeenBody => ({ id, side, look: "seamen", arms: "cutlass", at: { deck: side, place: "waist" }, men, doing: "standing", ...o });
const frame = (bodies: SeenBody[], o: Partial<DeckSeen> = {}): DeckSeen => ({ enemy: "x", touching: true, bodies, down: [], ways: [{ id: "gangway", ours: "waist", hers: "quarterdeck" }], tops: [], ropes: [], guns: [], unseen: [], coloursDown: [], ...o });
const run = (m: Melee, s: DeckSeen, from: number, secs: number): number => { for (let i = 1; i <= secs * 10; i++) m.step(s, LIE, from + i / 10); return from + secs; };
const up = (l: readonly Fighter[]) => l.filter((f) => !["fallen", "carried", "helped"].includes(f.act));
const count = (m: Melee, side: string, deck: "ours" | "hers") => up(m.on(deck)).filter((f) => f.side === side).length;
const HER_QD = { deck: "hers", place: "quarterdeck" } as const;

describe("the men of a fight on deck", () => {
  it("are as many as the frame says, on the deck it says, from the first picture", () => {
    const m = new Melee(SHIPS); m.step(frame([body("guns", "ours", 40, { doing: "guns" }), body("aft", "hers", 25, { at: HER_QD })]), LIE, 10);
    expect(count(m, "ours", "ours")).toBe(40); expect(count(m, "hers", "hers")).toBe(25);
  });

  it("stay where they are while the clock stands", () => {
    const m = new Melee(SHIPS), s = frame([body("first", "ours", 20, { doing: "massing", to: HER_QD })]);
    const t = run(m, s, 0, 3), before = JSON.stringify(m.on("ours")); m.step(s, LIE, t); m.step(s, LIE, t);
    expect(JSON.stringify(m.on("ours"))).toBe(before);
  });

  it("mass at our rail where the ships touch, and go over it one at a time", () => {
    const m = new Melee(SHIPS); let t = run(m, frame([body("first", "ours", 20)]), 0, 2);
    t = run(m, frame([body("first", "ours", 20, { doing: "massing", to: HER_QD })]), t, 12);
    const at = crossingAt(brig, brig, LIE, { ours: "waist", hers: "quarterdeck" }).ours, near = m.on("ours").filter((f) => f.y > 1.4 && Math.abs(f.x - at.x) < 4.5).length;
    expect(near).toBeGreaterThan(14);
    const crossing = (over: number) => frame([body("first", "ours", 20, { doing: "crossing", crossing: { way: "gangway", to: HER_QD, over } })]);
    let highest = 0;
    for (let k = 1; k <= 6; k++) for (let i = 0; i < 25; i++) { m.step(crossing(k), LIE, (t += 0.1)); for (const f of [...m.on("ours"), ...m.on("hers")]) if (f.act === "over") highest = Math.max(highest, f.z); }
    t = run(m, crossing(6), t, 5);
    expect(count(m, "ours", "hers")).toBe(6); expect(count(m, "ours", "ours")).toBe(14);
    // Over her rail, and not through it.
    expect(highest).toBeGreaterThan(brig.hull.rail - 0.1);
  });

  it("fight in a line that moves as the numbers do, the boarders on the side they came over", () => {
    const m = new Melee(SHIPS), at = (a: number, d: number) => frame([body("first", "ours", a, { at: HER_QD, doing: "fighting", came: { deck: "ours", place: "waist" } }), body("aft", "hers", d, { at: HER_QD, doing: "fighting" })]);
    const reach = () => { const l = m.on("hers").filter((f) => f.side === "ours"); return l.reduce((n, f) => n + f.y, 0) / l.length; };
    let t = run(m, at(12, 40), 0, 10); const few = reach(), theirs = m.on("hers").filter((f) => f.side === "hers").reduce((n, f) => n + f.y, 0) / 40;
    expect(few).toBeLessThan(theirs);
    expect(m.on("hers").filter((f) => f.act === "fight").length).toBeGreaterThan(8);
    t = run(m, at(40, 12), t, 15);
    expect(reach()).toBeGreaterThan(few + 0.4);
  });

  it("fall where they stood, and lie still", () => {
    const m = new Melee(SHIPS), fight = (n: number, down: number) => frame([body("first", "ours", n, { at: HER_QD, doing: "fighting" }), body("aft", "hers", 20, { at: HER_QD, doing: "fighting" })], { down: down ? [{ side: "ours", deck: "hers", men: down }] : [] });
    let t = run(m, fight(20, 0), 0, 8); m.step(fight(17, 3), LIE, (t += 0.1));
    const down = m.on("hers").filter((f) => f.act === "fallen"); expect(down).toHaveLength(3); expect(count(m, "ours", "hers")).toBe(17);
    const at = down.map((f) => [f.id, f.x, f.y]); run(m, fight(17, 3), t, 10);
    expect(m.on("hers").filter((f) => f.act === "fallen").map((f) => [f.id, f.x, f.y])).toEqual(at);
  });

  it("goes from the guns to the boarders, and does not vanish and come again", () => {
    const m = new Melee(SHIPS), t = run(m, frame([body("guns", "ours", 40, { doing: "guns" })]), 0, 2), were = new Set(m.on("ours").map((f) => f.id));
    run(m, frame([body("guns", "ours", 15, { doing: "guns" }), body("first", "ours", 25, { doing: "ready" })]), t, 3);
    expect(m.on("ours").every((f) => were.has(f.id))).toBe(true);
  });

  it("throws down its arms when it gives in", () => {
    const m = new Melee(SHIPS); let t = run(m, frame([body("aft", "hers", 12, { at: HER_QD })]), 0, 2);
    t = run(m, frame([body("aft", "hers", 12, { at: HER_QD, doing: "given-up" })], { over: "hers" }), t, 5);
    expect(m.on("hers").every((f) => f.arms === "none" && (f.act === "yield" || f.act === "sit"))).toBe(true);
  });

  it("gives the captain his elbow room, and those with nothing to do keep out from between him and the fight", () => {
    const m = new Melee(SHIPS), eye = { x: -9.5, y: 2.3 }, s = frame([body("second", "ours", 35, { at: { deck: "ours", place: "quarterdeck" } }), body("aft", "hers", 20, { at: HER_QD })]);
    for (let i = 0; i < 100; i++) m.step(s, LIE, i / 10, eye);
    for (const f of m.on("ours")) { expect(Math.hypot(f.x - eye.x, f.y - eye.y)).toBeGreaterThan(CAPTAIN_ROOM - 0.35); const a = Math.atan2(f.y - eye.y, f.x - eye.x); expect(a > 0.05 && a < 1.2, `${f.id} at ${f.x.toFixed(1)}, ${f.y.toFixed(1)}`).toBe(false); }
  });

  it("has people who come into sight standing where they are, and not coming up from below", () => {
    const m = new Melee(SHIPS), ours_ = body("guns", "ours", 10, { doing: "guns" }), t = run(m, frame([ours_], { unseen: [HER_QD] }), 0, 3);
    m.step(frame([ours_, body("aft", "hers", 20, { at: HER_QD })]), LIE, t + 0.1);
    const y = m.on("hers").map((f) => f.x); expect(y).toHaveLength(20); expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(3);
  });

  it("has the people at the wheel driven from it when the enemy has the quarterdeck, and back at it when we have it again", () => {
    const m = new Melee(SHIPS), OUR_QD = { deck: "ours", place: "quarterdeck" } as const, aft = (place: "quarterdeck" | "waist") => body("aft", "ours", 14, { look: "afterguard", at: { deck: "ours", place } }), theirs = body("their boarders", "hers", 20, { at: OUR_QD });
    const t = run(m, frame([aft("quarterdeck")]), 0, 1); expect(m.wheelLost).toBe(false); expect(count(m, "ours", "ours")).toBe(14 - KEPT);
    run(m, frame([aft("quarterdeck"), theirs]), t, 1); expect(m.wheelLost).toBe(false);
    run(m, frame([aft("waist"), theirs]), t + 1, 1); expect(m.wheelLost).toBe(true); expect(count(m, "ours", "ours")).toBe(14);
    run(m, frame([aft("waist"), { ...theirs, at: { deck: "ours", place: "waist" } }]), t + 2, 1); expect(m.wheelLost).toBe(true);
    run(m, frame([aft("quarterdeck")]), t + 3, 1); expect(m.wheelLost).toBe(false);
  });

  it("is no more than a weak machine can draw, each body the fewer by its share", () => {
    const m = new Melee(SHIPS, { most: 60, fallen: 5 }); m.step(frame([body("guns", "ours", 80), body("aft", "hers", 40, { at: HER_QD })], { down: [{ side: "hers", deck: "hers", men: 30 }] }), LIE, 1);
    expect(count(m, "ours", "ours")).toBe(40); expect(count(m, "hers", "hers")).toBe(20); expect(m.on("hers").filter((f) => f.act === "fallen")).toHaveLength(5);
  });

  it("tells of a round of grape once, of muskets fired, and of the shout as they go", () => {
    const m = new Melee(SHIPS), heard: string[] = [], shots = (ago: number) => [{ id: "ours-waist", side: "ours" as const, at: "waist" as const, bears: HER_QD, ago }];
    for (let i = 0; i <= 60; i++) { m.step(frame([body("marines", "ours", 14, { look: "marines", arms: "bayonet", at: { deck: "ours", place: "quarterdeck" }, fires: HER_QD })], { guns: i < 1 ? [] : shots(i / 10) }), LIE, 50 + i / 10); heard.push(...m.noises().map((n) => n.kind)); }
    expect(new Set(heard.filter((k) => k === "gun")).size).toBe(1); expect(heard.filter((k) => k === "gun").length).toBeLessThanOrEqual(3);
    expect(heard.filter((k) => k === "musket").length).toBeGreaterThan(1);
    m.step(frame([body("first", "ours", 20, { doing: "crossing", crossing: { way: "gangway", to: HER_QD, over: 1 } })]), LIE, 57);
    expect(m.noises().some((n) => n.kind === "shout" && n.side === "ours")).toBe(true);
  });
});

describe("the hurt", () => {
  const OUR_WAIST = { deck: "ours", place: "waist" } as const;
  const lying = (m: Melee, deck: "ours" | "hers" = "ours") => m.on(deck).filter((f) => f.act === "fallen"), borne = (m: Melee, deck: "ours" | "hers" = "ours") => m.on(deck).filter((f) => f.act === "carried" || f.act === "helped");
  const some = (n: number, down: number, o: Partial<DeckSeen> = {}) => frame([body("guns", "ours", n)], { down: [{ side: "ours", deck: "ours", men: down }], ...o });
  /** Struck down one after another, and looked at every tenth of a second. */
  const struck = (m: Melee, n: number, each: () => void = () => {}, secs = 60): number => {
    let t = run(m, some(40, 0), 0, 2);
    for (let i = 1; i <= n; i++) for (let k = 0; k < 10; k++) { m.step(some(40 - i, i), LIE, (t += 0.1)); each(); }
    for (let k = 0; k < secs * 10; k++) { m.step(some(40 - n, n), LIE, (t += 0.1)); each(); }
    return t;
  };

  it("lie where they fell while there is room for them", () => {
    const m = new Melee(SHIPS, { most: 200, fallen: 6 }); let moved = 0; struck(m, 6, () => { moved += borne(m).length; });
    expect(lying(m)).toHaveLength(6); expect(moved).toBe(0);
  });

  it("are carried or helped below when there are more than that, the first to fall first, and none is there one moment and gone the next", () => {
    const m = new Melee(SHIPS, { most: 200, fallen: 6 }), hatch = { x: 0, y: 0 }, was = new Map<string, { x: number; y: number; act: string }>(), acts = new Set<string>(); let vanished = 0, first: string[] = [], bearers = 0;
    struck(m, 10, () => {
      const now = new Map(m.on("ours").map((f) => [f.id, { x: f.x, y: f.y, act: f.act }] as const));
      if (!first.length && lying(m).length) first = lying(m).map((f) => f.id);
      for (const [id, f] of was) if (!now.has(id)) { if (f.act === "fallen") vanished++; else if (f.act === "carried" || f.act === "helped") { hatch.x = f.x; hatch.y = f.y; } }
      for (const f of borne(m)) acts.add(f.act); bearers = Math.max(bearers, m.on("ours").filter((f) => f.act === "bear" || f.act === "lend").length);
      was.clear(); for (const [id, f] of now) was.set(id, f);
    });
    expect(vanished).toBe(0); expect(lying(m)).toHaveLength(6); expect(borne(m)).toHaveLength(0);
    expect(acts.size).toBeGreaterThan(0); expect(bearers).toBeGreaterThan(0);
    expect(m.on("ours").some((f) => f.id === first[0])).toBe(false);
    // Down the main hatch.
    const at = outOfThings(brig, waistBlock(brig)!.x0 - 0.1, 1); expect(Math.hypot(hatch.x - at.x, hatch.y - at.y)).toBeLessThan(1.3);
    // Those who carried them are at their places again, and as many as he sees.
    expect(count(m, "ours", "ours")).toBe(30); expect(m.on("ours").some((f) => f.act === "bear" || f.act === "lend")).toBe(false);
  });

  it("are carried by two men, one at his head and one at his feet, or helped by one who has him by the arm", () => {
    const m = new Melee(SHIPS, { most: 200, fallen: 2 }); let two = 0, one = 0;
    struck(m, 14, () => {
      for (const h of borne(m)) { const near = m.on("ours").filter((f) => (f.act === "bear" || f.act === "lend") && Math.hypot(f.x - h.x, f.y - h.y) < 2.6); if (h.act === "carried") { two++; expect(near.length).toBeGreaterThanOrEqual(2); expect(h.z).toBeGreaterThan(brig.hull.deck + 0.3); } else { one++; expect(near.some((f) => Math.hypot(f.x - h.x, f.y - h.y) < 0.8)).toBe(true); } }
    }, 90);
    expect(two).toBeGreaterThan(0); expect(one).toBeGreaterThan(0);
  });

  it("wait where they lie while everybody is fighting, and are set down again if the enemy is upon those who carry them", () => {
    const m = new Melee(SHIPS, { most: 200, fallen: 3 }), hot = (n: number, down: number) => frame([body("guns", "ours", n, { doing: "fighting" }), body("their boarders", "hers", 25, { at: OUR_WAIST, doing: "fighting" })], { down: [{ side: "ours", deck: "ours", men: down }] });
    let t = run(m, hot(25, 0), 0, 6); for (let i = 1; i <= 6; i++) t = run(m, hot(25 - i, i), t, 1);
    expect(borne(m)).toHaveLength(0); expect(lying(m)).toHaveLength(6);
    // The enemy gone, they are seen to; and come back upon them, he is laid down where he is.
    const quiet = some(19, 6); let k = 0; while (!borne(m).length && k++ < 400) m.step(quiet, LIE, (t += 0.1));
    expect(borne(m).length).toBeGreaterThan(0);
    t = run(m, hot(19, 6), t, 1.5); expect(borne(m)).toHaveLength(0);
    for (const f of lying(m)) { const o = outOfThings(brig, f.x, f.y); expect(Math.hypot(o.x - f.x, o.y - f.y)).toBeLessThan(0.05); expect(f.z).toBeCloseTo(brig.hull.deck, 1); }
  });

  it("are all carried below when it is over", () => {
    const m = new Melee(SHIPS); let t = struck(m, 5, undefined, 5); expect(lying(m)).toHaveLength(5);
    t = run(m, some(35, 5, { over: "hers" }), t, 120); expect(lying(m)).toHaveLength(0); expect(count(m, "ours", "ours")).toBe(35);
  });

  it("come back over the rail with a party that comes home in good order, each with a man to help him", () => {
    const m = new Melee(SHIPS), there = (n: number, down: number) => frame([body("first", "ours", n, { at: HER_QD, doing: "ready" })], { down: [{ side: "ours", deck: "hers", men: down }] });
    let t = run(m, there(16, 0), 0, 5); t = run(m, there(12, 4), t, 3); expect(lying(m, "hers")).toHaveLength(4);
    const home = (over: number): DeckSeen => frame([body("first", "ours", 12, { at: HER_QD, doing: "back", crossing: { way: "gangway", to: OUR_WAIST, over } })], { down: [{ side: "ours", deck: "hers", men: 4 }] });
    const across = new Set<string>(); let vanished = 0, was = new Set(m.on("hers").filter((f) => f.act === "fallen").map((f) => f.id)); const hurt = new Set(was);
    const look = () => { const here = new Set([...m.on("hers"), ...m.on("ours")].map((f) => f.id)); for (const id of was) if (!here.has(id) && m.on("ours").length < 3) vanished++; for (const f of borne(m, "ours")) if (hurt.has(f.id)) across.add(f.id); was = new Set([...hurt].filter((id) => here.has(id))); };
    for (let n = 1; n <= 12; n++) for (let k = 0; k < 18; k++) { m.step(home(n), LIE, (t += 0.1)); look(); }
    const back = frame([body("first", "ours", 12, { at: OUR_WAIST })], { down: [{ side: "ours", deck: "ours", men: 4 }] });
    for (let k = 0; k < 900; k++) { m.step(back, LIE, (t += 0.1)); look(); }
    expect(across.size).toBe(4); expect(vanished).toBe(0);
    expect(m.on("hers")).toHaveLength(0); expect(lying(m)).toHaveLength(0); expect(count(m, "ours", "ours")).toBe(12);
  });

  it("are below already, when the clock has been run on", () => {
    const m = new Melee(SHIPS, { most: 200, fallen: 6 }); const t = struck(m, 10, undefined, 1); m.step(some(30, 10), LIE, t + 60);
    expect(lying(m)).toHaveLength(6); expect(borne(m)).toHaveLength(0); expect(count(m, "ours", "ours")).toBe(30);
  });
});

describe("the men at a rope", () => {
  it("are where the rope is, and not where the ships are nearest", () => {
    const m = new Melee(SHIPS), x = 9, s = frame([body("guns", "ours", 40)], { ropes: [{ side: "ours", at: { deck: "ours", place: "forecastle" }, what: "axes", x, y: 4 }] }); run(m, s, 0, 20);
    const axes = m.on("ours").filter((f) => f.act === "axe"); expect(axes.length).toBeGreaterThan(0); for (const f of axes) expect(Math.hypot(f.x - x, f.y - 4)).toBeLessThan(2.5);
  });
});

/** A whole fight as the game has it, looked at six times a second. */
function whole(w: World, orders: (w: World, s: number) => void, each: (m: Melee, seen: DeckSeen, t: number) => void, most = 330): void {
  const m = new Melee(SHIPS), me = ours(w), v = w.ships.find((x) => x.id === w.handToHand!.enemy)!;
  for (let i = 0; i < most * 2 && !w.handToHand!.ended; i++) {
    orders(w, i / 2); w.t += 0.5; stepBoarding(w, 0.5);
    const h = (me.ship.heading * Math.PI) / 180, dx = v.ship.x - me.ship.x, dy = v.ship.y - me.ship.y, seen = deckSeen(w); if (!seen) return;
    const lie: Lie = { ahead: dx * Math.sin(h) + dy * Math.cos(h), right: dx * Math.cos(h) - dy * Math.sin(h), turned: ((v.ship.heading - me.ship.heading + 540) % 360) - 180 };
    for (let k = 2; k >= 0; k--) m.step(seen, lie, w.t - k / 6);
    each(m, seen, w.t);
  }
}
const boards = (w: World, s: number) => { if (s === 1) grapeAt(w, "quarterdeck"); if (s === 5) callBand(w, "first"); if (s === 90) sendBand(w, "first"); if (s % 20 === 0) keepFast(w); };
const repels = (w: World, s: number) => { if (s === 1) post(w, "first", "quarterdeck"); if (s === 170) post(w, "second", "waist"); };

describe("a whole fight", () => {
  for (const [name, level, orders] of [["boarding her, seed 1", () => boardersLevel(1), boards], ["repelling her, seed 2", () => boardersLevel(2, { repel: true }), repels]] as const) it(`has every man in a place of his own, on a deck, and as many as he sees: ${name}`, () => {
    const faults = new Set<string>(); let looks = 0, close = 0, pairs = 0, off = 0, fell = 0;
    whole(level(), orders, (m, seen) => {
      looks++;
      for (const deck of ["ours", "hers"] as const) {
        const men = m.on(deck), standing = men.filter((f) => f.act !== "fallen" && f.act !== "aloft" && f.act !== "climb" && f.act !== "over" && f.act !== "carried" && f.act !== "helped");
        for (const f of standing) {
          if (Math.abs(f.z - brig.hull.deck) > 0.05) faults.add(`${f.id} ${f.act} not on the deck`);
          if (Math.abs(f.y) > railAt(brig, f.x) + 0.02) faults.add(`${f.id} ${f.act} through the bulwark`);
          const o = outOfThings(brig, f.x, f.y); if (Math.hypot(o.x - f.x, o.y - f.y) > 0.05) faults.add(`${f.id} ${f.act} in a gun or a mast`);
        }
        for (let i = 0; i < standing.length; i++) for (let j = i + 1; j < standing.length; j++) { pairs++; if (Math.hypot(standing[i]!.x - standing[j]!.x, standing[i]!.y - standing[j]!.y) < 0.3) close++; }
        for (const side of ["ours", "hers"] as const) {
          const want = seen.bodies.filter((b) => b.side === side).reduce((n, b) => n + (b.crossing ? (b.at.deck === deck ? b.men - b.crossing.over : 0) + (b.crossing.to.deck === deck ? b.crossing.over : 0) : b.at.deck === deck ? b.men : 0), 0);
          const have = men.filter((f) => f.side === side && !["fallen", "aloft", "climb", "carried", "helped"].includes(f.act)).length;
          if (Math.abs(have - want) > Math.max(5, 0.2 * want)) off++;
        }
        fell = Math.max(fell, men.filter((f) => f.act === "fallen").length);
      }
    });
    expect([...faults]).toEqual([]);
    expect(looks).toBeGreaterThan(200); expect(fell).toBeGreaterThan(5);
    expect(close / pairs, "men in one place").toBeLessThan(0.0005);
    // Those going over, and those smoke hides, are a few behind the frame.
    expect(off / (looks * 4), "numbers out").toBeLessThan(0.08);
  });
});
