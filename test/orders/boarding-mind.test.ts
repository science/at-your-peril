/** How a coded captain judges boarding: whether to lay the other aboard, and what he does about being laid aboard (docs/design/boarding-while-fighting.md, B7; src/orders/boarding-mind.ts). */
import { describe, expect, it } from "vitest";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { createMind, factsFor, lookOver, oddsOn, settle, turnsBack, weigh, welcomes, type BoardFacts } from "../../src/orders/boarding-mind.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** Two whole crews of a brig, nobody hurt. */
const even: BoardFacts = { careful: false, mine: { people: 121, muskets: 18, lost: 0, below: 0 }, hers: { people: 121, muskets: 18, lost: 0 }, crippled: false, slack: false, sea: 0.8 };
const with_ = (o: Partial<Omit<BoardFacts, "mine" | "hers">> & { mine?: Partial<BoardFacts["mine"]>; hers?: Partial<BoardFacts["hers"]> }): BoardFacts => ({ ...even, ...o, mine: { ...even.mine, ...o.mine }, hers: { ...even.hers, ...o.hers } });
const goes = (o: Parameters<typeof with_>[0]) => weigh(with_(o)).goes;

describe("whether he lays her aboard", () => {
  it("not a whole crew as strong as his own, whoever he is", () => { expect(goes({})).toBe(false); expect(goes({ careful: true })).toBe(false); });
  it("an eager man for one reason: her people shaken, a mast gone, her fire slackened, or half as many again of his own", () => {
    expect(goes({ hers: { people: 98, lost: 0.19 } })).toBe(true);
    expect(goes({ crippled: true })).toBe(true);
    expect(goes({ slack: true })).toBe(true);
    expect(goes({ mine: { people: 200 } })).toBe(true);
  });
  it("a careful man wants two, and three while he is winning at the guns", () => {
    expect(goes({ careful: true, crippled: true })).toBe(false);
    expect(goes({ careful: true, crippled: true, slack: true })).toBe(true);
    expect(goes({ careful: true, crippled: true, slack: true, mine: { lost: 0.02 }, hers: { people: 105, lost: 0.13 } })).toBe(false);
    expect(goes({ careful: true, crippled: true, slack: true, mine: { lost: 0.02 }, hers: { people: 70, lost: 0.4 } })).toBe(true);
  });
  it("not when he is the weaker; but an eager man who is losing at the guns will go at three quarters of her strength", () => {
    expect(goes({ slack: true, mine: { people: 110 } })).toBe(false);
    expect(goes({ mine: { people: 95, lost: 0.2 }, hers: { lost: 0.05 } })).toBe(true);
    expect(goes({ mine: { people: 80, lost: 0.34 }, hers: { lost: 0.05 } })).toBe(false);
    expect(goes({ careful: true, slack: true, mine: { people: 100, lost: 0.2 }, hers: { lost: 0.05 } })).toBe(false);
  });
  it("nor with a third of his own people run below, nor in a sea that would part them", () => {
    expect(goes({ slack: true, mine: { below: 0.35 } })).toBe(false);
    expect(goes({ slack: true, sea: 3 })).toBe(false);
  });
  it("muskets on her deck count twice: soldiers in red coats keep him off", () => {
    expect(goes({ slack: true, hers: { people: 121, muskets: 60 } })).toBe(false);
  });
});

describe("whether he would sooner have her come than get away from her", () => {
  it("an eager man if he is as strong as she is; a careful one only at half as strong again", () => {
    expect(welcomes(even)).toBe(true); expect(welcomes(with_({ mine: { people: 100 } }))).toBe(false);
    expect(welcomes(with_({ careful: true }))).toBe(false); expect(welcomes(with_({ careful: true, mine: { people: 200 } }))).toBe(true);
  });
});

describe("having made up his mind, he keeps to it while nothing much changes", () => {
  const losing = with_({ mine: { people: 97, lost: 0.2 }, hers: { lost: 0.09 } }), began = { odds: oddsOn(losing), below: 0 };
  it("a man or two seen to fall is no reason to turn back, though he would not begin on it now", () => {
    const now = with_({ mine: { people: 97, lost: 0.2 }, hers: { people: 119, lost: 0.11 } });
    expect(weigh(losing).goes).toBe(true); expect(weigh(now).goes).toBe(false);
    expect(turnsBack(began, now)).toBeNull();
  });
  it("he turns back when he is the weaker, and by a tenth more than when he began", () => {
    expect(turnsBack(began, with_({ mine: { people: 84, lost: 0.31 }, hers: { lost: 0.09 } }))).toBe("weaker");
    expect(turnsBack({ odds: 1.6, below: 0 }, with_({ mine: { people: 145 } }))).toBeNull(); // fewer than he had, and still the stronger
  });
  it("or when a third of his people have run below, and a tenth of them since he began", () => {
    expect(turnsBack({ odds: 1, below: 0.32 }, with_({ mine: { below: 0.35 } }))).toBeNull();
    expect(turnsBack({ odds: 1, below: 0.1 }, with_({ mine: { below: 0.35 } }))).toBe("unwilling");
  });
  it("whether he lets her come is held in the same way", () => {
    const m = createMind(1);
    settle(m, with_({ mine: { people: 122 } })); expect(m.lets).toBe(true);
    settle(m, with_({ mine: { people: 119 } })); expect(m.lets).toBe(true);
    settle(m, with_({ mine: { people: 100 } })); expect(m.lets).toBeUndefined();
    settle(m, with_({ mine: { people: 121 } })); expect(m.lets).toBe(true);
  });
});

/** So many of a ship's people put out of action. */
const hurt = (v: World["ships"][number], n: number): void => { const r = rulingsOf(v); let left = n; for (const g of billFor(v.cls).groups) { const k = Math.min(left, Math.floor(g.men / 2)); r.out[g.id] = k; left -= k; } };
const at = (m: number) => { const w = handToHandLevel(1), v = w.ships[1]!, me = ours(w); Object.assign(v.ship, { x: me.ship.x + m, y: me.ship.y }); return { w, v, me, c: captainOf(v)! }; };

describe("what he goes by", () => {
  it("is what he can see: near, the people on her deck and those who fall; his count out by his own error", () => {
    const { w, v, me } = at(200), m = createMind(1.1);
    lookOver(w, v, me, m);
    const whole = factsFor(w, v, me, m, false).hers;
    hurt(me, 30); lookOver(w, v, me, m);
    const f = factsFor(w, v, me, m, false).hers;
    expect(whole.people - f.people).toBeCloseTo(33, 0); expect(whole.muskets).toBeGreaterThan(10);
    expect(f.lost).toBeCloseTo((30 / me.cls.complement) * 0.9, 2);
  });
  it("far off he does not know who has fallen, nor when he comes near how many fell before", () => {
    const { w, v, me } = at(900), m = createMind(1);
    hurt(me, 30); lookOver(w, v, me, m);
    const f = factsFor(w, v, me, m, false).hers;
    expect(f.lost).toBe(0); expect(f.people).toBe(me.cls.complement);
    v.ship.x = me.ship.x + 200; lookOver(w, v, me, m);
    const near = factsFor(w, v, me, m, false).hers;
    expect(near.lost).toBe(0); expect(near.people).toBeLessThan(me.cls.complement - 20); // but he can count who is standing
  });
  it("of his own ship he knows what he has been told, and not what nobody has told him yet", () => {
    const { w, v, me } = at(200), m = createMind(1);
    hurt(v, 24); lookOver(w, v, me, m);
    expect(factsFor(w, v, me, m, false).mine.lost).toBe(0);
    rulingsOf(v).told = [{ t: w.t, items: [{ what: "men", by: "first-lieutenant", after: 0, men: 24 }] }];
    expect(factsFor(w, v, me, m, false).mine.lost).toBeCloseTo(24 / v.cls.complement, 3);
  });
  it("a mast gone is seen by anybody", () => {
    const { w, v, me } = at(500), m = createMind(1);
    me.ship.sectionsLost["main-lower"] = true; lookOver(w, v, me, m);
    expect(factsFor(w, v, me, m, false).crippled).toBe(true);
  });
});
