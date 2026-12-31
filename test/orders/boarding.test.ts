/** The fight on deck as the captain has it (src/orders/boarding.ts): the first lieutenant's counsel by what he can see, the parties made up from the guns, and the ship held while she is fast. */
import { describe, expect, it } from "vitest";
import { boardersLevel } from "../../src/cli/boarders-level.ts";
import { bandState, callBand, counsel, cutClear, grapeAt, sendBand, stepBoarding } from "../../src/orders/boarding.ts";
import { partyBy } from "../../src/orders/deck-fight.ts";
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
