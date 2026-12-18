/**
 * The master's close orders (docs/design/the-masters-close-orders.md, the user's direction 2026-12-11): take the
 * weather gauge of her, cross her stern and rake her, and "engage her" (ticket T6), closing to gun range on her
 * quarter first. Our frigate in a force 5 from the north, at quarters and cleared for action, under our colours;
 * a French frigate under easy sail steering east, holding her course (no captain).
 */
import { describe, expect, it } from "vitest";
import { windwardOf } from "../../src/core/relative.ts";
import { CABLE } from "../../src/core/units.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { addVessel, ours, type World } from "../../src/orders/world.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { describeEvent } from "../../src/present/text.ts";
import { carryOutDeck } from "../../src/cli/deck.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

/** Us heading east at 7 knots; the French frigate `east` m ahead and `south` m to leeward of us, steering east. */
function enemy(opts: { east: number; south: number; heading?: number }): World {
  const w = frigateAtSea({ heading: 90, speedKn: 7, preset: "plain sail" });
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  const me = ours(w);
  me.colours = "british";
  addVessel(w, { id: "fr", cls: APOLLO, name: "Méduse", preset: "close-reefed topsails", heading: opts.heading ?? 90, speedKn: 4, x: me.ship.x + opts.east, y: me.ship.y - opts.south, weatherliness: F5_WEATHERLINESS });
  const her = w.ships.find((v) => v.id === "fr")!;
  her.nation = "french";
  her.colours = "french";
  for (const v of w.ships) delete v.known;
  sail(w, 6); // the first look
  return w;
}
const her = (w: World) => w.ships.find((v) => v.id === "fr")!.ship;
const range = (w: World) => Math.hypot(her(w).x - ours(w).ship.x, her(w).y - ours(w).ship.y);
/** The order compiled from an intent, or the officer's refusal. */
const compiled = (w: World, intent: Record<string, unknown>): OrderSpec | { error: string } => {
  const c = compileDirective(w, { intent } as never) as { specs?: OrderSpec[]; error?: string };
  return c.specs ? c.specs[0]! : { error: c.error! };
};

describe("take the weather gauge of her", () => {
  it("compiled: a station directly to windward of her, three cables off unless named", () => {
    const w = enemy({ east: 600, south: 900 });
    const spec = compiled(w, { kind: "gauge", target: "fr" }) as Extract<OrderSpec, { kind: "keep-station" }>;
    expect(spec).toMatchObject({ kind: "keep-station", target: "fr", mode: "station", at: { range: 3 * CABLE }, weather: true });
    // The wind from the north, she heading about east: her larboard beam.
    expect((spec.at as { bearing: number }).bearing).toBeGreaterThan(-100);
    expect((spec.at as { bearing: number }).bearing).toBeLessThan(-80);
    expect(compiled(w, { kind: "gauge", target: "fr", range: 2 * CABLE })).toMatchObject({ at: { range: 2 * CABLE } });
  });

  it("from her lee, he works up to windward of her and says when he has the gauge", () => {
    const w = enemy({ east: 600, south: 900 });
    // Put us to leeward of her: she is a little to windward, and we must work up to her weather side.
    ours(w).ship.y = her(w).y - 4 * CABLE;
    issueOrder(w, compiled(w, { kind: "gauge", target: "fr" }) as OrderSpec);
    const events = sail(w, 45 * 60, (types) => types.includes("OnStation"));
    const on = events.find((e) => e.type === "OnStation");
    expect(on).toBeDefined();
    expect(describeEvent(on!, w)).toMatch(/^Master: We have the weather gauge of (the )?M[ée]duse, sir: three cables to windward of her\.$/i);
    expect(windwardOf(ours(w).ship, her(w), 0)).toBeGreaterThan(2 * CABLE);
  });
});

describe("cross her stern and rake her", () => {
  it("refused for a ship that is not our enemy", () => {
    const w = enemy({ east: 1200, south: 600 });
    w.ships.find((v) => v.id === "fr")!.nation = "british";
    expect(compiled(w, { kind: "rake", target: "fr" })).toEqual({ error: "She's no enemy of ours, sir." });
  });

  it("from her weather quarter he crosses her wake under her stern, never her bows, the guns firing as they bear, and says so", () => {
    const w = enemy({ east: 800, south: 500 });
    runOut(w, "starboard");
    runOut(w, "larboard");
    sail(w, 120);
    const spec = compiled(w, { kind: "rake", target: "fr" }) as OrderSpec;
    expect(spec).toMatchObject({ kind: "chase", how: "rake", target: "fr" });
    issueOrder(w, spec);
    expect(ours(w).order?.rake).toMatchObject({ from: -1, guns: "firing" });
    const all: string[] = [];
    let crossedBow = false, nearest = Infinity;
    for (let s = 0; s < 30 * 60 && ours(w).order?.status === "active"; s += 5) {
      all.push(...sail(w, 5).map((e) => e.type));
      const h = (her(w).heading * Math.PI) / 180, dx = ours(w).ship.x - her(w).x, dy = ours(w).ship.y - her(w).y;
      const aft = -(dx * Math.sin(h) + dy * Math.cos(h)), out = dx * Math.cos(h) - dy * Math.sin(h);
      if (out > 0 && aft < 0) crossedBow = true; // on her starboard side, forward of her centre
      nearest = Math.min(nearest, range(w));
    }
    expect(all).toContain("OrderCompleted");
    expect(crossedBow).toBe(false);
    expect(nearest).toBeLessThan(2 * CABLE);
    expect(all).toContain("ShotsFired");
    expect(all).not.toContain("ContactStarted");
  });
});

describe("cross her stern and rake her, she turning under us (ticket T20 d)", () => {
  // The playtest's seed 5 (09:47): the Vigilante turned through 140 degrees as we came on, which put us on her other
  // side 650 m off, and the master said "We've crossed Vigilante's stern" with not a gun fired.
  it("she turns and puts us on her other side: the rake is not done until he has crossed her wake under her stern", () => {
    const w = enemy({ east: 800, south: 500 });
    runOut(w, "starboard");
    runOut(w, "larboard");
    issueOrder(w, compiled(w, { kind: "rake", target: "fr" }) as OrderSpec);
    expect(ours(w).order?.rake).toMatchObject({ from: -1 });
    sail(w, 5);
    const fr = w.ships.find((v) => v.id === "fr")!;
    fr.ship.heading = 200;
    issueOrder(w, { kind: "steer", heading: 200 }, fr);
    sail(w, 5);
    expect(ours(w).order?.status).toBe("active");
    expect(ours(w).order?.rake?.done).toBeFalsy();
    expect(ours(w).order?.rake?.from).toBe(1); // the quarter we are on, now she has turned
    let doneAt = Infinity;
    for (let s = 0; s < 30 * 60 && ours(w).order?.status === "active"; s += 5) {
      sail(w, 5);
      if (ours(w).order?.status !== "active") doneAt = range(w);
    }
    expect(doneAt).toBeLessThan(4 * CABLE);
  });
});

describe("engage her (ticket T6)", () => {
  it("beyond our guns' reach, the master closes her on her quarter to gun range, and then keeps her on our beam", () => {
    const w = enemy({ east: 2500, south: 1200 });
    runOut(w, "starboard");
    sail(w, 60);
    const said = carryOutDeck(w, { kind: "fire", how: "engage", target: "fr" });
    expect(said[0]).toMatch(/^Master: (The )?M[ée]duse is beyond our guns, sir: I'll close her on her quarter to .+, and bring her on our beam\.$/i);
    // Ticket T30: "to 1.66 cables" against "1.75 cables" in the orders line. Spoken in words since 2026-12-18, to the half
    // cable (the deck worker's play): never a figure.
    const to = /to (.+?), and bring/.exec(said[0]!)![1]!;
    expect(to).toMatch(/^(?:a cable|half a cable|a cable and a half|[a-z]+(?: and a half)? cables)$/);
    expect(said.join("\n")).toMatch(/Fire as they bear, aye aye, sir/);
    expect(ours(w).crew.station).toMatchObject({ mode: "close", engage: true });
    let turned = Infinity;
    for (let s = 0; s < 50 * 60 && turned === Infinity; s += 10) {
      sail(w, 10);
      if (ours(w).crew.station?.mode === "station") turned = s;
    }
    expect(turned).toBeLessThan(50 * 60);
    const at = ours(w).crew.station?.at as { bearing?: number } | undefined;
    expect(Math.abs(at?.bearing ?? 0)).toBe(90);
  });

  it("within reach, it is fire as they bear, and the helm is the captain's still", () => {
    const w = enemy({ east: 200, south: 400 });
    runOut(w, "starboard");
    sail(w, 60);
    const said = carryOutDeck(w, { kind: "fire", how: "engage" });
    expect(said.join("\n")).not.toMatch(/beyond our guns/);
    expect(ours(w).crew.station).toBeNull();
  });
});
