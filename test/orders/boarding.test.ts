/** The fight on deck as the captain has it (src/orders/boarding.ts): the first lieutenant's counsel by what he can see, the parties made up from the guns, and the ship held while she is fast. */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { bandState, callBand, CLOSES_S, counsel, cutClear, grapeAt, post, pressedAt, sendBand, stepBoarding, strikeToHer } from "../../src/orders/boarding.ts";
import { partyBy, sideIn } from "../../src/orders/deck-fight.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import type { World } from "../../src/orders/world.ts";

const run = (w: World, seconds: number): GameEvent[] => { const out: GameEvent[] = []; for (let i = 0; i < seconds * 2; i++) { w.t += 0.5; out.push(...stepBoarding(w, 0.5)); } return out; };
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
