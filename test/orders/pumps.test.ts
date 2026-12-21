/**
 * The pumps (docs/design/real-damage.md, step 4b; the user's direction, 2026-12-10): each class has its
 * pumps, each needing a least crew and pumping more with more men up to a most; the men are taken from
 * other stations only by the captain's order (from the guns, aftmost first, or the sail trimmers, or the
 * watch when she is not at quarters); the carpenter presses the first lieutenant for men at each sounding
 * while the water rises, and the first lieutenant puts it to the captain.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { ensureGuns, gunPace } from "../../src/orders/guns.ts";
import { drawParty, drawSurplus, menAway, trimmersFree } from "../../src/orders/parties.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { enforce, rulingsOf } from "../../src/orders/rulings.ts";
import { noteFindings } from "../../src/orders/damage.ts";
import { manPumps, pumpingTph, pumpsOf, pumpTph, stopPumps, menAtPumps, fullPumpCrew, stepWater, wellFeet } from "../../src/orders/water.ts";
import { ours, type World } from "../../src/orders/world.ts";
import type { Ruling } from "../../src/orders/rulings.ts";
import { frigateAtSea, idlersElsewhere, sail } from "./support.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "vigilante", kind: "through", men: 0, ...r });
const D18 = 0.127;
const SUSTAINED = 0.65;

describe("the pumps", () => {
  it("a brig-sloop has two chain pumps, a frigate two chain and two hand pumps, a chasse-marée one hand pump", () => {
    expect(pumpsOf(ours(createFirstCommand(1)).cls).map((p) => p.kind)).toEqual(["chain", "chain"]);
    expect(pumpsOf(frigateAtSea().ships[0]!.cls).map((p) => p.kind)).toEqual(["chain", "chain", "hand", "hand"]);
    const w = createFirstCommand(1);
    expect(pumpsOf(w.ships.find((v) => v.id === "marie-jeanne")!.cls).map((p) => p.kind)).toEqual(["hand"]);
  });

  it("a chain pump needs two men; four give the Seaford trial's 83 tons an hour, sustained at two thirds; no more than eight work it", () => {
    const [chain] = pumpsOf(ours(createFirstCommand(1)).cls);
    expect(pumpTph(chain!, 1)).toBe(0);
    expect(pumpTph(chain!, 2)).toBeCloseTo(65 * SUSTAINED);
    expect(pumpTph(chain!, 4)).toBeCloseTo(83 * SUSTAINED);
    expect(pumpTph(chain!, 12)).toBe(pumpTph(chain!, 8));
    expect(pumpTph(chain!, 8)).toBeGreaterThan(pumpTph(chain!, 4));
  });

  it("men are shared among the pumps, each manned to its least first", () => {
    const cls = ours(createFirstCommand(1)).cls;
    const [chain] = pumpsOf(cls);
    expect(pumpingTph(cls, 3)).toBeCloseTo(pumpTph(chain!, 3));
    expect(pumpingTph(cls, 4)).toBeCloseTo(2 * pumpTph(chain!, 2));
    expect(pumpingTph(cls, 8)).toBeCloseTo(2 * pumpTph(chain!, 4));
    expect(fullPumpCrew(cls)).toBe(8);
  });

  it("from the guns, at quarters: men above each crew's working half go first, so every gun is worked, the after ones slower; secured, they go back", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    ensureGuns(us);
    const st0 = ensureGuns(us);
    const guns = us.cls.armament!;
    const aftmost = guns.reduce((a, g) => (g.number > a.number ? g : a));
    const foremost = guns.reduce((a, g) => (g.number < a.number ? g : a));
    const full = gunPace(us, st0, aftmost)!;
    drawSurplus(w, us, "rigging", 17); // nobody to make up the guns (T138)
    idlersElsewhere(w);
    const r = manPumps(w, us, undefined, "guns");
    expect(r).toMatchObject({ ok: true, men: 8, from: "guns", silenced: 0 });
    expect(menAtPumps(us)).toBe(8);
    enforce(w, us);
    const st = ensureGuns(us);
    expect(gunPace(us, st, aftmost)).toBeGreaterThan(full);
    expect(gunPace(us, st, foremost)).toBe(gunPace(us, st0, foremost));
    const taken = quarterBill(us.cls).groups.filter((g) => g.kind === "gun-crew").reduce((n, g) => n + (g.men - (st.men?.[g.id] ?? g.men)), 0);
    expect(taken).toBe(8);
    expect(stopPumps(w, us)).toBe(8);
    enforce(w, us);
    expect(gunPace(us, ensureGuns(us), aftmost)).toBe(full);
  });

  it("with no station named, the hands to spare first, then the sail trimmers that can be spared; the guns' crews are not touched (T131)", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    expect(manPumps(w, us)).toMatchObject({ ok: true, from: "order", men: 8, spare: 8, trimmers: 0, short: 0 });
    stopPumps(w, us);
    drawSurplus(w, us, "rigging", 17);
    expect(manPumps(w, us, 12)).toMatchObject({ ok: true, from: "order", men: 9, spare: 0, trimmers: 9, short: 3 });
    expect(quarterBill(us.cls).groups.filter((g) => g.kind === "gun-crew").every((g) => menAway(us, g.id) === 0)).toBe(true);
  });

  it("from the sail trimmers, her sail work is slower; not at quarters, the watch pumps and nothing else changes", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    beatToQuarters(w);
    manPumps(w, us, 10, "trimmers");
    enforce(w, us);
    expect(us.ship.crew.hands).toBeLessThan(1);
    const w2 = createFirstCommand(1);
    const them = ours(w2);
    expect(manPumps(w2, them, 10, "guns")).toMatchObject({ ok: true, men: 10, from: "watch" });
    enforce(w2, them);
    expect(them.ship.crew.hands).toBeUndefined();
  });

  it("pumping takes the water out faster than one plugged hole lets it in, down to a dry well", () => {
    const w = createFirstCommand(1);
    const us = ours(w);
    noteFindings(w, us, [ruling({ leak: true, hole: { z: -0.5, side: "starboard", d: D18 } })]);
    rulingsOf(us).holes![0]!.unreachable = true;
    for (let i = 0; i < 1200; i++) { w.t += 0.5; stepWater(w, us, 0.5); }
    const full = us.ship.water!;
    manPumps(w, us, undefined, "guns");
    for (let i = 0; i < 1200; i++) { w.t += 0.5; stepWater(w, us, 0.5); }
    expect(us.ship.water!).toBeLessThan(full);
    for (let i = 0; i < 20000; i++) { w.t += 0.5; stepWater(w, us, 0.5); }
    expect(us.ship.water).toBe(0);
    expect(wellFeet(us)).toBeCloseTo(1.25);
  });
});

describe("the carpenter presses for men", () => {
  function play(): Session {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    return r.session;
  }
  function holed(w: World, n: number) {
    const us = ours(w);
    noteFindings(w, us, Array.from({ length: n }, (_, i) => ruling({ leak: true, hole: { z: -0.8, side: i % 2 ? "larboard" : "starboard", d: D18 } })));
    rulingsOf(us).holes!.forEach((h) => (h.unreachable = true));
  }

  it("at a sounding gaining, the first lieutenant asks for the hands to spare; again at the next; yes mans the pumps (T131)", () => {
    const s = play();
    const w = s.clock.world;
    execute(s, "beat to quarters");
    holed(w, 3);
    const first = execute(s, "wait 10").join("\n");
    expect(first).toMatch(/Mr Ashby \(1st Lieut\.\): The carpenter's asking for men at the pumps, sir: \w+ feet[\w ]* in the well and gaining\. Shall I send him the hands to spare\?/);
    execute(s, "no");
    const second = execute(s, "wait 10").join("\n");
    expect(second).toMatch(/The carpenter's asking for men at the pumps again, sir/);
    const yes = execute(s, "yes").join("\n");
    expect(yes).toMatch(/Eight men to the pumps, aye aye, sir, of the hands to spare\./);
    expect(menAtPumps(ours(w))).toBe(8);
  });

  it("'man the pumps', 'put ten men on the pumps' and 'secure the pumps' are read and carried out", () => {
    const s = play();
    const w = s.clock.world;
    expect(execute(s, "man the pumps").join("\n")).toContain("Eight men of the watch to the pumps, aye aye, sir.");
    expect(execute(s, "secure the pumps").join("\n")).toContain("Secure the pumps, aye aye, sir:");
    expect(menAtPumps(ours(w))).toBe(0);
    execute(s, "beat to quarters");
    expect(execute(s, "put ten men on the pumps").join("\n")).toContain("Ten men to the pumps, aye aye, sir, of the hands to spare.");
    expect(execute(s, "send the waisters to the pumps").join("\n")).toContain("The pumps have their full crews, sir"); // ten there, full crews eight
    execute(s, "secure the pumps");
    expect(execute(s, "send the waisters to the pumps").join("\n")).toContain("Eight men to the pumps, aye aye, sir, from the sail trimmers.");
  });

  it("the hands to spare all at work, he asks before he takes men from the guns; yes takes them, no leaves the guns manned (T131)", () => {
    const s = play();
    const w = s.clock.world, us = ours(w);
    execute(s, "beat to quarters");
    drawSurplus(w, us, "rigging", 17);
    drawParty(w, us, "fother", trimmersFree(us), "trimmers");
    const asked = execute(s, "man the pumps").join("\n");
    expect(asked).toContain("The hands to spare are all at work, sir. Shall I take eight from the after guns' crews? The idlers would make up their crews as far as they go. Every pair would keep a crew, the slower for it.");
    expect(menAtPumps(us)).toBe(0);
    execute(s, "no");
    expect(menAtPumps(us)).toBe(0);
    execute(s, "man the pumps");
    expect(execute(s, "yes").join("\n")).toContain("Eight men to the pumps, aye aye, sir, from the after guns' crews.");
    expect(menAtPumps(us)).toBe(8);
  });

  it("asked of the guns past every crew's working half, he names the pairs it would leave without crews (T131)", () => {
    const s = play();
    const w = s.clock.world, us = ours(w);
    execute(s, "beat to quarters");
    drawSurplus(w, us, "rigging", 17);
    drawParty(w, us, "fother", trimmersFree(us), "trimmers");
    drawParty(w, us, "boat", 22, "guns");
    enforce(w, us); // the idlers make up four (T138): every crew at its working half
    expect(execute(s, "put four men on the pumps").join("\n")).toContain("Shall I take four from the after guns' crews? That would leave the two aftermost pairs of guns without crews.");
  });

  it("a side named: one crew works each pair, he says so, and goes on in order (T131)", () => {
    const s = play();
    execute(s, "beat to quarters");
    expect(execute(s, "put four men on the pumps from the starboard guns").join("\n")).toContain(
      "The starboard guns have no crews of their own, sir: one crew works each pair. Four men to the pumps, aye aye, sir, of the hands to spare.");
  });

  it("'send the idlers to the pumps': the idlers first, then the hands to spare, and he says which (T138, the user)", () => {
    const s = play();
    execute(s, "beat to quarters");
    expect(execute(s, "send the idlers to the pumps").join("\n")).toContain("Eight men to the pumps, aye aye, sir: four of the idlers and four of the hands to spare.");
    expect(menAway(ours(s.clock.world), "idlers")).toBe(4);
  });

  it("'put the spare hands on the pumps' is the hands to spare, as T131 had it", () => {
    const s = play();
    execute(s, "beat to quarters");
    expect(execute(s, "put the spare hands on the pumps").join("\n")).toContain("Eight men to the pumps, aye aye, sir, of the hands to spare.");
  });

  it("men at the pumps with no hole in her make no water and take none out", () => {
    const w = frigateAtSea({ preset: "plain sail", windKn: 12 });
    manPumps(w, w.ships[0]!, 4, "guns");
    sail(w, 30);
    expect(w.ships[0]!.ship.water ?? 0).toBe(0);
  });
});
