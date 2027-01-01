/** An open-sea fight in which either ship may be laid aboard while she fights (docs/design/boarding-while-fighting.md, B6; src/orders/laying-on.ts). */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { tellOffToRepel, waysAsSheLies } from "../../src/orders/laying-on.ts";
import { handToHandLevel } from "../../src/cli/hand-to-hand-level.ts";
import { bandState, callBand, cutClear, fighting, heldFast, HER_WAYS, WAYS } from "../../src/orders/boarding.ts";
import { partyBy } from "../../src/orders/deck-fight.ts";
import { BOARDERS, createMind } from "../../src/orders/boarding-mind.ts";
import { captainOf, createCaptain } from "../../src/orders/captain.ts";
import { menAt, partyMen, partyOf } from "../../src/orders/parties.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { menOut, rulingsOf } from "../../src/orders/rulings.ts";
import { holdLieutenant, woundCaptain } from "../../src/orders/wounded.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import * as Maths from "../../src/core/maths.ts";

/** Two brigs side by side: she lies so far ahead of us (m) and so far to starboard, her head so many degrees off ours. */
const lie = (ahead: number, starboard: number, dh = 0, heading = 40) => {
  const h = (heading * Math.PI) / 180, at = (x: number, y: number, hd: number) => ({ cls: ALBATROSS, ship: { x, y, heading: hd, sectionsLost: {} } }) as never;
  return [at(0, 0, heading), at(ahead * Maths.sin(h) + starboard * Maths.cos(h), ahead * Maths.cos(h) - starboard * Maths.sin(h), (heading + dh + 360) % 360)] as const;
};
const pairs = (ws: readonly { id: string; ours: string; hers: string; perMin: number }[]) => ws.map((w) => `${w.id}: our ${w.ours}, her ${w.hers}, ${w.perMin}`);

describe("the ways across as she lies", () => {
  it("are those of the two boarders levels when she lies as she does there, on either side", () => {
    expect(pairs(waysAsSheLies(...lie(10, 9.5)))).toEqual(pairs(WAYS));
    expect(pairs(waysAsSheLies(...lie(10, -9.5)))).toEqual(pairs(WAYS));
    expect(pairs(waysAsSheLies(...lie(-10, -9.5)))).toEqual(pairs(HER_WAYS));
  });
  it("side by side, are waist to waist by the gangway and forecastle to forecastle by the chains", () => {
    expect(pairs(waysAsSheLies(...lie(0, 9.5))).slice(0, 2)).toEqual(["gangway: our waist, her waist, 25", "chains: our forecastle, her forecastle, 10"]);
  });
  it("there is always one while the ships touch, and none when she is away", () => {
    for (const [a, s, dh] of [[17, 9, 30], [22, 3, 60], [-20, 8, -40], [5, 9.5, 170]] as const) expect(waysAsSheLies(...lie(a, s, dh)).length).toBeGreaterThan(0);
    expect(waysAsSheLies(...lie(0, 60))).toEqual([]);
  });
});

/** Runs on for so many seconds, or till it is so. */
const run = (w: World, s: number, until?: () => boolean): GameEvent[] => {
  const es: GameEvent[] = [];
  for (let i = 0; i < 2 * s && !until?.(); i++) es.push(...stepWorld(w));
  return es;
};
/** She lies to with nobody to command her, and her guns do not fire: what is tried is the laying aboard. */
const meek = (seed = 1): World => {
  const w = handToHandLevel(seed), v = w.ships[1]!;
  issueOrder(w, { kind: "steer", heading: v.ship.heading }, v);
  captainOf(v)!.fighting = false; delete captainOf(v)!.mind;
  return w;
};

describe("laying her aboard while she fights", () => {
  it("begins at the guns: nobody is fast to anybody, and there is no fight on deck", () => {
    const w = handToHandLevel(1);
    expect(fighting(w)).toBe(false); expect(heldFast(w)).toBe(false);
    run(w, 30);
    expect(w.handToHand!.ended).toBeUndefined(); expect(fighting(w)).toBe(false);
  });
  it("the master lays us alongside her, the grapnels hold, and the fight on deck begins as the ships lie", () => {
    const w = meek();
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 1800, () => fighting(w));
    expect(fighting(w)).toBe(true); expect(heldFast(w)).toBe(true);
    const b = w.handToHand!;
    expect(b.fight.ways).toEqual(waysAsSheLies(ours(w), w.ships[1]!));
    expect(b.fight.lashings.length).toBeGreaterThan(0);
    expect(b.repels).toBeUndefined();
    // A lashing is passed as soon as the sides are near enough for it.
    run(w, 150, () => w.holds!.list.some((h) => h.kind === "lashing"));
    expect(w.holds!.list.some((h) => h.kind === "lashing")).toBe(true);
  });
});

/** Fast alongside her, by the master's own work. */
const fast = (seed = 1): World => {
  const w = meek(seed);
  issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
  run(w, 1800, () => fighting(w));
  if (!fighting(w)) throw new Error("not fast");
  return w;
};
const told = (es: GameEvent[]) => es.filter((e) => e.type === "DeckFight").map((e) => String(e.data?.what));

describe("parted, and again", () => {
  it("they go back to their guns with those who are left, her captain has his ship, and she can be laid aboard a second time", () => {
    const w = fast(), v = w.ships[1]!;
    expect(captainOf(v)).toBeNull(); // he is not sailing her by the rules of the guns while they are at it on deck
    const d = w.handToHand!.fight.decks; d.ours.down += 9; d.hers.down += 6;
    partyBy(w.handToHand!.fight, "guns")!.men -= 9;
    run(w, 1);
    const f = w.handToHand!.fight, ours9 = f.decks.ours.down, hers6 = f.decks.hers.down;
    cutClear(w);
    run(w, 120, () => !fighting(w));
    expect(fighting(w)).toBe(false); // nobody of ours passes a lashing after the order to cut
    expect(w.handToHand!.ended).toBeUndefined();
    expect(menOut(ours(w))).toBeGreaterThanOrEqual(ours9); expect(menOut(v)).toBeGreaterThanOrEqual(hers6);
    expect(captainOf(v)).not.toBeNull();
    expect(w.handToHand!.open!.times).toBe(1);
    captainOf(v)!.fighting = false;
    issueOrder(w, { kind: "steer", heading: 90 }, v);
    holdLieutenant(w); // should the captain have been struck, it is still his order
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 3600, () => fighting(w));
    expect(fighting(w)).toBe(true); expect(w.handToHand!.open!.times).toBe(2);
    // Those who fell the first time are not there the second.
    expect(w.handToHand!.fight.decks.ours.before).toBe(menOut(ours(w)));
  });
  it("the boarders told off before she touches are up as soon as she does", () => {
    const w = meek();
    expect(callBand(w, "first")).toBe("called");
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 1800, () => fighting(w)); run(w, 1);
    expect(bandState(w.handToHand!, "first")).toBe("ready");
  });
  it("when it was she who came aboard us, ours are where she comes", () => {
    const w = meek(), v = w.ships[1]!;
    tellOffToRepel(w);
    const me = ours(w).ship, h = (me.heading * Math.PI) / 180; // forty metres on our starboard quarter, at our speed
    Object.assign(v.ship, { x: me.x - 45 * Math.sin(h) + 25 * Math.cos(h), y: me.y - 45 * Math.cos(h) - 25 * Math.sin(h), heading: me.heading, u: me.u + 0.5, v: me.v });
    issueOrder(w, { kind: "steer", heading: me.heading });
    issueOrder(w, { kind: "lay-aboard", target: ours(w).id, name: "the Pelican" }, v);
    run(w, 2400, () => fighting(w)); run(w, 1);
    const b = w.handToHand!;
    expect(b.repels).toBe(true); expect(b.closes).toBeUndefined();
    expect(b.posts?.first).toBe(b.fight.ways[0]!.ours);
  });
});

/** So many of a ship's people put out of action, the guns' crews first. */
const hurt = (v: World["ships"][number], n: number): void => { const r = rulingsOf(v); let left = n; for (const g of billFor(v.cls).groups) { const k = Math.min(left, Math.floor(g.men / 2)); r.out[g.id] = k; left -= k; } };
/** Four hundred metres apart, she before our beam, both under topsails; how her captain is. */
const near = (temper: "eager" | "careful", our: number, her: number, seed = 1): World => {
  const w = handToHandLevel(seed), v = w.ships[1]!, me = ours(w).ship, h = (me.heading * Math.PI) / 180;
  captainOf(v)!.temperament = temper; w.handToHand!.open!.careful = temper === "careful"; captainOf(v)!.mind!.eye = 1;
  Object.assign(v.ship, { x: me.x + 60 * Math.sin(h) + 220 * Math.cos(h), y: me.y + 60 * Math.cos(h) - 220 * Math.sin(h) });
  hurt(ours(w), our); hurt(v, her);
  return w;
};

describe("her captain, when he likes the look of it", () => {
  const means = (w: World) => told(run(w, 60)).includes("means-to-board");
  it("lays us aboard: an eager man when he has seen many of us fall, a careful one, winning as he is, only when our guns are silent as well", () => {
    expect(means(near("eager", 30, 5))).toBe(true);
    expect(means(near("careful", 48, 5))).toBe(false);
    const w = near("careful", 48, 5); rulingsOf(ours(w)).dismounted = (ALBATROSS.armament ?? []).slice(0, 6).map((g) => g.id);
    expect(means(w)).toBe(true);
  });
  it("and neither while our people are whole", () => {
    expect(means(near("eager", 2, 0))).toBe(false); expect(means(near("careful", 2, 0))).toBe(false);
  });
  it("comes alongside, and it is she who boards us", () => {
    let came = 0;
    for (let seed = 1; seed <= 6; seed++) { const w = near("eager", 34, 5, seed); run(w, 1200, () => fighting(w)); if (w.handToHand!.repels) came++; }
    expect(came).toBeGreaterThan(1);
  });
  it("an eager man who is not outnumbered does not haul off because we come close, and a careful one does", () => {
    const hauls = (t: "eager" | "careful") => { const w = near(t, 0, 0), v = w.ships[1]!, me = ours(w).ship; Object.assign(v.ship, { x: me.x + 90, y: me.y }); run(w, 5); return captainOf(v)!.plan?.kind === "haul-off"; };
    expect(hauls("careful")).toBe(true); expect(hauls("eager")).toBe(false);
  });
});

describe("the first lieutenant's opinion", () => {
  const says = (our: number, her: number, seconds = 5, order = true) => { const w = near("careful", our, her); captainOf(w.ships[1]!)!.fighting = false; if (order) issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" }); return told(run(w, seconds)); };
  it("is that it is too soon, while she shows no harm; said once, when he is told to lay her aboard", () => {
    expect(says(0, 0, 120).filter((x) => x === "too-soon")).toHaveLength(1);
  });
  it("is nothing of the kind when a good many of hers are down", () => { expect(says(0, 40)).not.toContain("too-soon"); });
  it("and he says so of himself when there is a chance, once", () => {
    expect(says(0, 40, 120, false).filter((x) => x === "ripe")).toHaveLength(1);
    expect(says(0, 5, 60, false)).not.toContain("ripe");
  });
});

describe("the captain wounded in it", () => {
  /** Fast alongside, with the fight on deck begun. */
  const fast = (seed = 1): World => { const w = near("eager", 34, 5, seed); run(w, 1200, () => fighting(w)); return w; };
  it("he may be struck on his own quarterdeck, and is carried below", () => {
    let fell = 0;
    for (let seed = 15; seed <= 30 && !fell; seed++) { // about one in three of those not struck before she touches
      const w = fast(seed);
      if (!fighting(w)) continue;
      expect(w.handToHand!.fight.decks.ours.captain.up).toBe(!w.wounded);
      const said = run(w, 900, () => !fighting(w));
      if (!w.wounded) continue;
      if (fighting(w)) expect(w.handToHand!.fight.decks.ours.captain.up).toBe(false);
      if (said.some((e) => e.type === "CaptainWounded")) fell++;
    }
    expect(fell).toBeGreaterThan(0);
  });
  it("the first lieutenant fights on by his own judgement: he calls the boarders, or gives her grape, with no order given", () => {
    const w = meek();
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 1800, () => fighting(w)); woundCaptain(w, "hermine");
    expect(told(run(w, 30, () => !fighting(w)))).toContain("takes-over");
    expect(bandState(w.handToHand!, "first") !== "stations" || !!w.handToHand!.fight.aim.ours?.grape).toBe(true);
  });
  it("the ship is not sailed by the coded captain's rules while she is fast", () => {
    const w = fast(); woundCaptain(w, "hermine"); run(w, 20, () => !fighting(w));
    expect(captainOf(ours(w))).toBeNull();
  });
  it("struck down with the order to lay her aboard given, it is carried out: she is laid aboard, and the first lieutenant has the fight on deck", () => {
    const w = meek();
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 60); woundCaptain(w, "hermine"); captainOf(w.ships[1]!)!.fighting = true; run(w, 5);
    expect(captainOf(ours(w))).toBeNull(); // he does not go back to the guns of his own accord
    captainOf(w.ships[1]!)!.fighting = false;
    run(w, 1800, () => fighting(w));
    expect(fighting(w)).toBe(true);
    expect(told(run(w, 30, () => !fighting(w)))).toContain("takes-over");
  });
  it("an order sent up is his to obey, and he leaves off deciding", () => {
    const w = fast(); woundCaptain(w, "hermine"); holdLieutenant(w);
    const said = run(w, 60, () => !fighting(w));
    expect(said.some((e) => e.data?.what === "takes-over")).toBe(false);
  });
});

describe("a ship with hardly anybody left", () => {
  it("cannot be fought for ever: with three in four of her people down she is lost", () => {
    const w = near("careful", 60, 0); captainOf(w.ships[1]!)!.fighting = false;
    run(w, 2); expect(w.handToHand!.ended).toBeUndefined();
    rulingsOf(ours(w)).out["marines"] = 40;
    run(w, 2); expect(w.handToHand!.ended?.how).toBe("lost");
  });
});

/** She lies so many metres off on our starboard beam, both on one course with this way on her (kn). */
const off = (w: World, m: number, kn = 4): World => { const v = w.ships[1]!, me = ours(w).ship, h = (me.heading * Math.PI) / 180; Object.assign(v.ship, { x: me.x + m * Math.cos(h), y: me.y - m * Math.sin(h), heading: me.heading, u: kn * 0.5144, v: 0 }); return w; };

describe("what it costs him to come (B7)", () => {
  it("near her, three in ten of his people leave their stations for it, half of them the guns'; they go back when he gives it up", () => {
    const w = near("eager", 34, 5), v = w.ships[1]!, before = menAt(v, "sail-trimmers");
    const es = run(w, 900, () => !!partyOf(v, BOARDERS));
    expect(partyMen(partyOf(v, BOARDERS))).toBeGreaterThan(25);
    expect(menAt(v, "sail-trimmers")).toBeLessThan(before - 8);
    es.push(...run(w, 1)); expect(told(es)).toContain("they-muster");
    off(w, 1500); captainOf(v)!.mind!.comes = w.t - 3000; run(w, 15);
    expect(captainOf(v)!.boarding).toBeUndefined(); expect(partyOf(v, BOARDERS)).toBeUndefined();
  });
  it("he does not turn on the instant: he has seen it at two looks running", () => {
    const w = near("eager", 30, 5), v = w.ships[1]!; run(w, 11); expect(captainOf(v)!.boarding).toBeUndefined(); run(w, 11); expect(captainOf(v)!.boarding).toBe(true);
  });
  it("he does not make for a ship he cannot see, and gives it up when he loses her in fog", () => {
    const w = near("eager", 30, 5), v = w.ships[1]!; run(w, 60, () => !!captainOf(v)!.boarding);
    w.visibility = { clear: 150 }; off(w, 500);
    expect(told(run(w, 120))).toContain("sheers-off");
    captainOf(v)!.mind!.gave = -1e9; run(w, 60); expect(captainOf(v)!.boarding).toBeUndefined();
  });
  it("he thinks better of it when he sees that he is the weaker", () => {
    const w = near("eager", 0, 0), v = w.ships[1]!; ours(w).ship.sectionsLost.bowsprit = true; run(w, 60, () => !!captainOf(v)!.boarding);
    expect(captainOf(v)!.boarding).toBe(true);
    off(w, 250); rulingsOf(v).told = [{ t: w.t, items: [{ what: "men", by: "first-lieutenant", after: 0, men: 22 }] }];
    expect(told(run(w, 25))).toContain("sheers-off");
  });
});

describe("her captain, when it is we who come at him (B7)", () => {
  it("a careful man with way on hauls off, and we are told of it once", () => {
    const w = off(near("careful", 0, 0), 75), es = run(w, 60);
    expect(captainOf(w.ships[1]!)!.plan?.kind).toBe("haul-off");
    expect(told(es).filter((x) => x === "shies")).toHaveLength(1);
  });
  it("without the way to do it, or a mast gone, he turns his broadside to us and waits at the rail", () => {
    const w = near("careful", 0, 0), v = w.ships[1]!; v.ship.sectionsLost["fore-lower"] = true; off(w, 70, 1);
    const es = run(w, 30);
    expect(captainOf(v)!.mind!.stands).toBe(true); expect(captainOf(v)!.plan?.kind).not.toBe("haul-off");
    expect(told(es).filter((x) => x === "waits")).toHaveLength(1);
  });
  /** He has seen us come, and we are fast alongside him. */
  const boarded = (temper: "eager" | "careful") => {
    const w = near(temper, 0, 0), v = w.ships[1]!, c = captainOf(v)!; c.fighting = false; issueOrder(w, { kind: "steer", heading: v.ship.heading }, v);
    if (temper === "eager") c.mind!.lets = true; else c.mind!.stands = true;
    issueOrder(w, { kind: "lay-aboard", target: "hermine", name: "the Hermine" });
    run(w, 1800, () => fighting(w)); expect(fighting(w)).toBe(true);
    return w;
  };
  it("one who does not want us has everything cut at once, his people at the rail already", () => {
    const w = boarded("careful"), es = run(w, 25);
    expect(told(es)).toContain("he-cuts"); expect(w.handToHand!.called).toBe(true);
  });
  it("one who does keeps us: he cuts nothing, and passes a lashing of his own", () => {
    const w = boarded("eager"); let cut = false, lashed = false;
    run(w, 90, () => { for (const x of w.holds!.work) if (x.by === "hermine") { cut ||= x.what === "cut"; lashed ||= x.what === "lash"; } return !fighting(w); });
    expect(cut).toBe(false); expect(lashed).toBe(true);
  });
});

describe("our own ship under a coded captain (B7)", () => {
  it("thinks of it only if he has been given a mind for it", () => {
    const comes = (mind: boolean) => { const w = near("careful", 5, 34), me = ours(w); captainOf(w.ships[1]!)!.fighting = false; me.officer = createCaptain("hermine"); if (mind) captainOf(me)!.mind = createMind(1); run(w, 60, () => !!captainOf(me)?.boarding); return !!captainOf(me)?.boarding; };
    expect(comes(false)).toBe(false); expect(comes(true)).toBe(true);
  });
});

describe("a ship lying hove to (B7)", () => {
  // By the master's way with a ship under way the first two were never got alongside in forty minutes, and the third in twenty.
  it.each([[1, 60, "her lee bow"], [4, 240, "her weather quarter"], [5, 300, "her weather bow"]] as [number, number, string][])("is laid aboard within a quarter of an hour (seed %i, from %i degrees, %s)", (seed, from) => {
    const w = handToHandLevel(seed), me = ours(w), v = w.ships[1]!, c = captainOf(v)!; w.officers.enabled = false; c.fighting = false;
    issueOrder(w, { kind: "heave-to" }); run(w, 120);
    const at = ((me.ship.heading + from) * Math.PI) / 180; Object.assign(v.ship, { x: me.ship.x + 300 * Math.sin(at), y: me.ship.y + 300 * Math.cos(at) });
    issueOrder(w, { kind: "steer", heading: 40 }, v); v.crew.manoeuvre = null; v.quarters = undefined as never;
    c.fighting = true; c.boarding = true; c.mind!.tries = 9;
    run(w, 900, () => { c.boarding = true; c.fighting = true; Object.assign(c.mind!, { comes: w.t, began: { odds: 0, below: 1 } }); return fighting(w); });
    expect(fighting(w)).toBe(true);
  });
});

describe("the fight on deck won", () => {
  it("her guns are silent afterwards, though her captain was taken from them when the ships were made fast", () => {
    for (const how of ["carried", "struck"] as const) {
      const w = meek(), v = w.ships[1]!; run(w, 2);
      v.officer = null; v.guns!.fire = "as-they-bear"; w.handToHand!.ended = { how, t: w.t };
      run(w, 2); expect([v.guns!.fire, v.quarters]).toEqual([null, null]);
    }
  });
});
