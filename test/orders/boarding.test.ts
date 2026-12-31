/** The fight on deck as the captain has it (src/orders/boarding.ts): the first lieutenant's counsel by what he can see, the parties made up from the guns, and the ship held while she is fast. */
import { describe, expect, it } from "vitest";
import { boardingAdvice, boardingWords } from "../../src/present/boarding-words.ts";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { bandState, boardingCost, callBand, CLOSES_S, counsel, cutClear, fighting, grapeAt, hurtThere, post, pressedAt, rally, sendBand, strikeToHer, marinesAloft } from "../../src/orders/boarding.ts";
import { toTheGuns } from "../../src/orders/boarding-guns.ts";
import { strikesWhy, toldOf } from "../../src/orders/strike.ts";
import { partyBy, sideIn } from "../../src/orders/deck-fight.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { drawInOrder, GUN_CREWS, partyMen, partyOf } from "../../src/orders/parties.ts";
import { enforce, menOut, rulingsOf } from "../../src/orders/rulings.ts";
import { musterOf } from "./muster.ts";

const run = (w: World, seconds: number): GameEvent[] => { const out: GameEvent[] = []; for (let i = 0; i < seconds * 2; i++) out.push(...stepWorld(w)); return out; };
/** Her guns are silent, so that nothing befalls the party while it is called. */
const quiet = (w: World) => { for (const g of w.handToHand!.fight.guns) if (g.side === "hers") g.ready = Infinity; return w; };
const parties = (w: World, side: string) => w.handToHand!.fight.parties.filter((p) => p.side === side && !p.gone);

describe("a ship fast alongside", () => {
  it("advises grape while her people stand, and to go when few are left aft", () => {
    const w = boardersLevel(1); run(w, 1);
    expect(counsel(w.handToHand!)).toBe("soon");
    for (const p of parties(w, "hers")) if (p.at.place === "quarterdeck") p.men = Math.min(p.men, 3);
    expect(counsel(w.handToHand!)).toBe("go");
  });
  it("does not advise the captain to send a handful against ninety", () => {
    const w = quiet(boardersLevel(1)); callBand(w, "first"); callBand(w, "second"); run(w, 62);
    expect(bandState(w.handToHand!, "first")).toBe("ready");
    partyBy(w.handToHand!.fight, "first")!.men = 15; partyBy(w.handToHand!.fight, "second")!.men = 8;
    expect(counsel(w.handToHand!)).toBe("no-more");
  });
  it("has gunners driven to her forecastle back at their guns when nobody is upon them", () => {
    for (const id of ["their guns' crews", "guns"]) {
      // Driven there with cutlasses in their hands, or while they were still told off to the guns.
      for (const guns of [false, true]) {
        const w = quiet(boardersLevel(1)), p = partyBy(w.handToHand!.fight, id)!;
        p.at = { deck: p.side, place: "forecastle" }; p.guns = guns; p.task = { kind: "hold" };
        run(w, 90);
        expect(p.at.place, `${id} ${guns}`).toBe("waist");
        expect(p.guns, `${id} ${guns}`).toBe(true);
      }
    }
  });
  it("does not send gunners back to a waist that the enemy holds alone", () => {
    const w = quiet(boardersLevel(1)), f = w.handToHand!.fight, p = partyBy(f, "guns")!, theirs = partyBy(f, "their guns' crews")!;
    for (const x of f.parties) if (x.side === "ours" && x !== p) x.gone = "below";
    p.at = { deck: "ours", place: "forecastle" }; p.guns = false; p.task = { kind: "hold" };
    theirs.at = { deck: "ours", place: "waist" }; theirs.guns = false; theirs.task = { kind: "hold" };
    for (let i = 0; i < 80; i++) { run(w, 0.5); theirs.at = { deck: "ours", place: "waist" }; theirs.task = { kind: "hold" }; expect(p.task.kind, `at ${i / 2} s`).toBe("hold"); }
  });
  it("takes the boarders from the guns", () => {
    const w = quiet(boardersLevel(1)), guns = partyBy(w.handToHand!.fight, "guns")!, before = guns.men;
    callBand(w, "first"); run(w, 62);
    expect(guns.men).toBeLessThanOrEqual(before - 15);
    expect(partyBy(w.handToHand!.fight, "first")!.men).toBeGreaterThan(25);
  });
  it("says what the grape did before what came of it", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const w = boardersLevel(seed); grapeAt(w, "quarterdeck");
      const said = run(w, 40).map((e) => String(e.data?.what)), gave = said.indexOf("they-give"), grape = said.indexOf("grape-ours");
      if (gave >= 0 && grape >= 0) expect(grape, `seed ${seed}: ${said.join(" ")}`).toBeLessThan(gave);
    }
  });
  it("is asked about once, and then cut clear, with a party just going over", () => {
    const w = quiet(boardersLevel(1)); callBand(w, "first"); run(w, 62); sendBand(w, "first"); run(w, 1);
    expect(cutClear(w).how).toBe("asks");
    expect(cutClear(w).how).toBe("cutting");
  });
  it("a party beaten back does not stand in the waist to be shot at", () => {
    let seen = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const w = boardersLevel(seed); callBand(w, "first"); run(w, 62); sendBand(w, "first"); run(w, 600);
      const p = partyBy(w.handToHand!.fight, "first")!;
      if (!p.gone && p.at.deck === "ours" && !p.crossing) { seen++; expect(p.lying, `seed ${seed}`).toBeTruthy(); }
    }
    expect(seen).toBeGreaterThan(1);
  });
  it("holds the brig against her side", () => {
    const w = boardersLevel(1), me = w.ships[0]!.ship; run(w, 30);
    const v = w.ships.find((x) => x.id === "hermine")!.ship;
    expect(Math.hypot(v.x - me.x, v.y - me.y)).toBeLessThan(20);
  });
  it("speaks at longer and longer waits when nothing changes", () => {
    const w = boardersLevel(1); for (const g of w.handToHand!.fight.guns) g.ready = Infinity;
    w.handToHand!.fight.coded = [];
    const at = run(w, 900).filter((e) => e.data?.what === "lull");
    expect(at.length).toBeLessThanOrEqual(3);
  });
});

describe("a ship that boards us", () => {
  const repel = (seed: number) => boardersLevel(seed, { repel: true });
  const told = (es: GameEvent[]) => es.map((e) => String(e.data?.what));
  it("gives us two or three minutes, and says where they gather before she touches", () => {
    const w = repel(1), said = told(run(w, CLOSES_S + 1));
    expect(said.filter((x) => ["opening", "gather", "touches"].includes(x))).toEqual(["opening", "gather", "touches"]);
    expect(sideIn(w.handToHand!.fight, "hers", { deck: "ours", place: "quarterdeck" })).toBe(0);
  });
  it("puts a party where it is told to stand, and nobody goes over before she touches", () => {
    const w = repel(1); run(w, 1);
    expect(sendBand(w, "first")).toMatchObject({ ok: false, why: "closes" });
    expect(post(w, "first", "quarterdeck")).toBe("calls"); run(w, 61);
    expect(partyBy(w.handToHand!.fight, "first")!.at).toEqual({ deck: "ours", place: "quarterdeck" });
    expect(post(w, "marines", "waist")).toBe("going");
    expect(partyBy(w.handToHand!.fight, "marines")!.at.place).toBe("waist");
  });
  it("comes over on us, in most fights, and her people are thrown back or hold a place", () => {
    let came = 0;
    for (let seed = 1; seed <= 12; seed++) { const w = repel(seed), said = told(run(w, CLOSES_S + 300)); if (said.includes("they-come")) came++; }
    expect(came).toBeGreaterThan(8);
  });
  it("fires grape that was held for her as she touches, and round shot makes it late", () => {
    const first = (held: boolean) => { const w = repel(3); run(w, 1); if (held) grapeAt(w, "waist"); run(w, CLOSES_S); if (!held) grapeAt(w, "waist"); for (let s = 0; s < 90; s++) if (told(run(w, 1)).includes("grape-ours")) return s; return 90; };
    expect(first(true)).toBeLessThan(10);
    expect(first(false)).toBeGreaterThan(30);
  });
  it("wants help where they are aboard us", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const w = repel(seed);
      for (let s = 0; s < CLOSES_S + 200; s++) { run(w, 1); if (pressedAt(w.handToHand!)) break; }
      if (!pressedAt(w.handToHand!)) continue;
      expect(counsel(w.handToHand!)).toBe("help");
      return;
    }
    throw new Error("nobody came aboard in twelve fights");
  });
  it("cuts herself clear when she has had enough, and not before", () => {
    const w = repel(2); run(w, 1); expect(w.handToHand!.fight.cuts).toBe("not");
    let left = -1, parted = -1;
    for (let s = 0; s < 1800 && !w.handToHand!.ended; s++) { const said = told(run(w, 1)); if (said.includes("leaves") && left < 0) left = s; if (said.includes("apart")) parted = s; }
    expect(left < 0 || parted < 0 || parted > left).toBe(true);
  });
  it("strikes to her when it is said twice", () => {
    const w = repel(1); run(w, CLOSES_S + 5);
    expect(strikeToHer(w)).toBe("asks"); expect(strikeToHer(w)).toBe("struck");
    run(w, 1); expect(w.handToHand!.ended!.how).toBe("lost");
  });
});

describe("a rush of ours beaten", () => {
  it("is followed by an eager captain's people, and not by a careful one's", () => {
    const n = { eager: 0, careful: 0 };
    for (let seed = 1; seed <= 24; seed++) {
      const w = boardersLevel(seed); callBand(w, "first"); run(w, 62); sendBand(w, "first");
      if (run(w, 400).some((e) => e.data?.what === "they-come")) n[w.handToHand!.careful ? "careful" : "eager"]++;
    }
    expect(n.eager).toBeGreaterThan(0);
    expect(n.careful).toBe(0);
  });
});

describe("when it stands still", () => {
  it("the first lieutenant says so once, before her captain does anything", () => {
    const w = quiet(boardersLevel(2)), es: GameEvent[] = [];
    for (let i = 0; i < 700 * 2 && !es.some((e) => ["leaves", "they-come"].includes(String(e.data?.what))); i++) { es.push(...stepWorld(w)); }
    const still = es.filter((e) => e.data?.what === "still");
    expect(still).toHaveLength(1);
    expect(boardingWords(still[0]!.data!, w)).toMatch(/He'll come over to us, or he'll cut/);
  });
  it("with hardly anybody left on our deck he would be rid of her, and says why", () => {
    const w = quiet(boardersLevel(1)), b = w.handToHand!;
    b.trimmers = 0; for (const p of b.fight.parties) if (p.side === "ours" && p.id !== "aft") p.gone = "below";
    expect(counsel(b)).toBe("hopeless");
    expect(boardingAdvice(w)).toMatch(/cut her clear/);
  });
  it("men who walk over to an empty deck are told as that, and not as coming after our people", () => {
    const w = boardersLevel(1);
    expect(boardingWords({ what: "they-come", way: "gangway", at: "waist", walks: true }, w)).toMatch(/how few/);
  });
});

describe("what is said of the ropes and of grape that finds nobody", () => {
  it("does not say she hangs by one rope while others hold, nor ask for another", () => {
    const w = boardersLevel(1);
    expect(boardingWords({ what: "lashing", left: 5, over: 0, aft: false, fast: true }, w)).toBe("One of the ropes forward has gone, sir. There are five on her yet.");
    expect(boardingWords({ what: "lashing", left: 1, over: 0, aft: false, fast: true }, w)).toMatch(/held by the after one\. \(keep her fast\)/);
  });
  it("says once that there is nobody where the grape goes, and where they are", () => {
    const w = quiet(boardersLevel(1)), f = w.handToHand!.fight; f.cuts = "not"; run(w, 1); grapeAt(w, "quarterdeck");
    for (const p of f.parties) if (p.side === "hers") { p.at = { deck: "hers", place: "waist" }; p.task = { kind: "hold" }; }
    const es = run(w, 200).filter((e) => e.data?.what === "nobody-there");
    expect(es).toHaveLength(1);
    expect(boardingWords(es[0]!.data!, w)).toMatch(/^There's nobody left on her quarterdeck to fire at, sir\. .*in her waist\. \(clear her waist with grape\)$/);
    grapeAt(w, "waist"); expect(run(w, 200).some((e) => e.data?.what === "nobody-there")).toBe(false);
  });
});

describe("after a beaten rush", () => {
  const home = (seed: number): World => { const w = quiet(boardersLevel(seed)); callBand(w, "first"); run(w, 62); return w; };

  it("makes the boarders up again from the hands that are left, with somebody to lead them, in a minute", () => {
    const w = home(1), b = w.handToHand!, p = partyBy(b.fight, "first")!, trims = b.trimmers;
    p.men = 14; p.leader!.up = false; b.told["home:first"] = w.t;
    expect(rally(w)).toMatchObject({ how: "rallies", leader: "Mr Coombe" });
    const said = run(w, 62).map((e) => e.data?.what);
    expect(said).toContain("rallied");
    expect(p.men).toBeGreaterThan(28);
    expect(p.leader).toMatchObject({ name: "Mr Coombe", up: true });
    expect(boardingWords({ what: "over-all", band: "first" }, w)).toBe("Mr Coombe's people are all across, sir.");
    expect(b.trimmers).toBeLessThan(trims);
    expect(bandState(b, "first")).toBe("ready");
  });

  it("puts the two parties together when both are home, and finds nobody when nobody is left", () => {
    const w = home(1), b = w.handToHand!; callBand(w, "second"); run(w, 62);
    const p = partyBy(b.fight, "first")!, q = partyBy(b.fight, "second")!; p.men = 10; q.men = 12; b.trimmers = 0; partyBy(b.fight, "guns")!.men = 0;
    expect(rally(w).how).toBe("rallies"); run(w, 62);
    expect(q.gone).toBe("home"); expect(p.men).toBeGreaterThan(12); expect(p.men).toBeLessThanOrEqual(22); // less those hit meanwhile
    p.men = 4;
    expect(rally(w).how).toBe("nobody");
  });

  it("keeps count of the hurt who lie in her, and those called back in order bring theirs with them", () => {
    const w = home(1), b = w.handToHand!, p = partyBy(b.fight, "first")!;
    p.fallen = 9;
    expect(hurtThere(b)).toBe(6);
    expect(cutClear(w)).toMatchObject({ how: "asks", hurt: 6 });
    expect(cutClear(w).how).toBe("cutting");
  });

  it("says a lull once, and is silent while it is of the same mind", () => {
    const w = quiet(boardersLevel(1)); w.handToHand!.fight.cuts = "not"; for (const g of w.handToHand!.fight.guns) g.ready = Infinity;
    const lulls = run(w, 900).filter((e) => e.data?.what === "lull");
    expect(lulls.length).toBeLessThan(3);
  });

  it("goes back to the great guns when she is thirty metres off, with the people each has left, and is not over yet", () => {
    const w = quiet(boardersLevel(1)), b = w.handToHand!, down = b.fight.decks.hers.down;
    cutClear(w);
    const said = run(w, 420).map((e) => e.data?.what); // two lashings and the yards to cut, and then she draws off
    expect(said).toContain("guns");
    expect([b.ended, w.sailedOnly, fighting(w)]).toEqual([undefined, undefined, false]);
    const v = w.ships.find((x) => x.id === "hermine")!;
    expect(v.officer?.kind).toBe("captain");
    expect(Object.values(v.rulings!.out).reduce((n, x) => n + x, 0)).toBeGreaterThanOrEqual(down);
    expect(boardingCost(b).taken).toBe(0);
  });

  it("her captain at the guns has not forgotten the men he saw fall while she was fast, and strikes on the next that fall and not on none", () => {
    // The plan, "Cut her clear", 40 where it was 73: he began to count afresh when the ships parted.
    const w = quiet(boardersLevel(1)), b = w.handToHand!, v = w.ships.find((x) => x.id === "hermine")!;
    b.fight.decks.hers.down = b.fight.decks.hers.company / 2;
    toTheGuns(w, b);
    expect(toldOf(v.rulings!).men).toBeCloseTo(v.cls.complement / 2, 0);
    expect(strikesWhy(w, v)).toBeNull();
    v.rulings!.told!.push({ t: w.t, items: [{ what: "men", by: "first-lieutenant", after: 0, men: 3 }] });
    expect(strikesWhy(w, v)).toBe("men");
  });

  it("those who fell on deck are gone from where they stood, the hands lent to the guns among them (T297)", () => {
    const w = quiet(boardersLevel(1)), b = w.handToHand!, me = ours(w), crew = billFor(me.cls).groups.find((g) => g.guns)!;
    rulingsOf(me).out = { [crew.id]: crew.men };
    enforce(w, me);
    drawInOrder(w, me, "pumps", 12);
    enforce(w, me);
    const fit = () => { const m = musterOf(me); return m.stations + m.parties; };
    expect(partyMen(partyOf(me, GUN_CREWS))).toBeGreaterThan(0);
    b.fight.decks.ours.down = Math.round(0.9 * me.cls.complement);
    toTheGuns(w, b);
    expect(menOut(me)).toBe(b.fight.decks.ours.down);
    expect(fit() + menOut(me)).toBe(me.cls.complement);
  });

  it("is over when she strikes to the guns, or has got away", () => {
    for (const how of ["struck", "parted"] as const) {
      const w = quiet(boardersLevel(1)), b = w.handToHand!; cutClear(w); run(w, 420);
      const v = w.ships.find((x) => x.id === "hermine")!;
      if (how === "struck") v.rulings!.beaten = { t: w.t, why: "men" }; else v.ship.x += 4000;
      run(w, 1);
      expect(b.ended?.how).toBe(how);
    }
  });
});

describe("the marines in the tops, her officers, and grape with our own people there", () => {
  it("sends half the marines up, says so when they are there, and has them down again", () => {
    const w = quiet(boardersLevel(1)), b = w.handToHand!; for (const g of b.fight.guns) g.ready = Infinity;
    const n = partyBy(b.fight, "marines")!.men;
    expect(marinesAloft(w)).toMatchObject({ how: "going", men: Math.floor(n / 2) });
    expect(marinesAloft(w).how).toBe("there");
    expect(run(w, 62).map((e) => e.data?.what)).toContain("aloft");
    expect(marinesAloft(w, true).how).toBe("coming-down");
    expect(run(w, 62).map((e) => e.data?.what)).toContain("from-aloft");
    expect(marinesAloft(w, true).how).toBe("none-up");
  });

  it("a careful French captain has up to six of his soldiers in his tops from the first, and never more than half, and an eager one none", () => {
    for (let seed = 1; seed <= 12; seed++) { const b = boardersLevel(seed).handToHand!; const up = b.fight.tops?.hers?.men ?? 0; expect(up > 0).toBe(b.careful); expect(up).toBeLessThanOrEqual(Math.min(6, partyBy(b.fight, "their soldiers")!.men)); }
  });

  it("asks once before grape is fired among our own people, and at the second word fires one round", () => {
    const w = quiet(boardersLevel(1)), b = w.handToHand!; callBand(w, "first"); run(w, 62);
    const p = partyBy(b.fight, "first")!; p.at = { deck: "hers", place: "quarterdeck" };
    expect(grapeAt(w, "quarterdeck")).toBe("own-people");
    expect(b.fight.aim.ours?.regardless).toBeUndefined();
    expect(grapeAt(w, "quarterdeck")).toBe("regardless");
    p.men = 30; for (const g of b.fight.guns) g.ready = 0;
    const said = run(w, 2).find((e) => e.data?.what === "grape-ours");
    expect(Number(said!.data!.own)).toBeGreaterThan(0);
    expect(boardingWords(said!.data!, w)).toMatch(/of ours/);
    expect(b.fight.aim.ours!.regardless).toBeUndefined();
  });
});
