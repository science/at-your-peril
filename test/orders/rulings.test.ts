import { describe, expect, it } from "vitest";
import { toKnots } from "../../src/core/units.ts";
import { rigWorkSeconds } from "../../src/orders/rig-work.ts";
import { ballDiameter, liftRulings, meanMen, menAloft, menOut, penetration, rule, scantlingsOf, stepRulings, sweepOf, TACKLES_S, WHEEL_S } from "../../src/orders/rulings.ts";
import { fireAsTheyBear } from "../../src/orders/firing.ts";
import { issuePowder, runOut } from "../../src/orders/guns.ts";
import { beatRetreat, beatToQuarters } from "../../src/orders/quarters.ts";
import { cloneWorld, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { BRIG_CORVETTE } from "../../src/ship/classes/brig-corvette.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { carryAway } from "../../src/ship/ship.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { engaged, frigateAtSea, sail } from "./support.ts";
import { bodyOf, strikes } from "../../src/ballistics/strike.ts";

/** A strike on the target as shot.ts reports it: from our ship's number-7 starboard gun unless told. */
function struck(w: World, part: Record<string, unknown>, o: { speed?: number; shot?: string; gun?: string } = {}) {
  return { by: ours(w).id, gun: o.gun ?? "upper-starboard-7", target: "target", shot: o.shot ?? "round", notional: true, speed: o.speed ?? 450, from: { x: ours(w).ship.x, y: ours(w).ship.y }, pellets: 1, ...part };
}
/** Her side toward us: she heads east, 300 m to our south, so her larboard side faces us. */
const side = (u = 0, z = 2.2) => ({ part: "hull", face: "side", side: "larboard", u, z, below: z < 0, raking: false });
const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;

describe("the mark a hull strike leaves, as it was ruled (T163)", () => {
  it("a ball through or lodged leaves a hole on the strike drawn; one that glanced, a scar", () => {
    const w = engaged({ south: 300 }), g = (w.gunnery ??= { flights: [], effects: [], falls: [], next: {} });
    g.effects.push({ kind: "strike", x: 0, y: 0, t: w.t, part: "hull", z: 2.2, flight: 1 }, { kind: "strike", x: 0, y: 0, t: w.t, part: "hull", z: 2.2, flight: 2 });
    const ev = (data: Record<string, unknown>): GameEvent => ({ t: w.t, type: "ShotStruck", significance: 0, data });
    stepRulings(w, [ev(struck(w, { ...side(), inc: 75, flight: 1 })), ev(struck(w, { ...side(), inc: 0, flight: 2 }))]);
    expect(g.effects.map((e) => e.mark)).toEqual(["scar", "hole"]);
  });
});

describe("whether a ball goes through (gunnery.md, D8)", () => {
  it("goes as Robins and the Victory's figures: an 18-pounder at 1,200 ft/s about 30 inches of oak, a 32 at 100 yards about 46", () => {
    expect(ballDiameter(18)).toBeCloseTo(0.129, 2);
    const robins = penetration(ballDiameter(18), 366) / 0.0254;
    expect(robins).toBeGreaterThan(26);
    expect(robins).toBeLessThan(36);
    const victory = penetration(ballDiameter(32), 442) / 0.0254;
    expect(victory).toBeGreaterThan(38);
    expect(victory).toBeLessThan(54);
  });

  it("lets a 12-pounder pierce the Apollo's side close in, and not at the end of its range", () => {
    const side = scantlingsOf(APOLLO).side;
    expect(penetration(ballDiameter(12), 420)).toBeGreaterThan(side);
    expect(penetration(ballDiameter(12), 240)).toBeLessThan(side);
    expect(scantlingsOf(THAMES).side).toBeLessThan(side);
  });

  // Steel's contract for a brig of her guns, breadth and depth (1822, pp. lix to lxiv): 8½ inches of wood at the guns on the average, gaps between the timbers and all, and about 13 at the wales.
  // The user, 2027-01-01: "hull strength is comparable between french and english vessels". So every brig of war has it, smaller by her breadth as her side at the wales is.
  it("a brig's side is as thick at the wales as it was, and at her guns what the contract gives, an English brig and a French alike; no other class is changed", () => {
    const sc = scantlingsOf(ALBATROSS);
    expect(sc.topside! / 0.0254).toBeCloseTo(8.5, 0);
    expect(sc.side / 0.0254).toBeCloseTo(13.2, 0);
    const brigs = [ALBATROSS, BRIG_CORVETTE, GUN_BRIG];
    for (const b of brigs) expect(scantlingsOf(b).topside! / b.hull.beam, b.id).toBeCloseTo(sc.topside! / ALBATROSS.hull.beam, 6);
    expect(scantlingsOf(BRIG_CORVETTE).topside! / 0.0254).toBeCloseTo(7.6, 1);
    expect(scantlingsOf(GUN_BRIG).topside! / 0.0254).toBeCloseTo(6.8, 1);
    for (const cls of SHIP_CLASSES) if (!brigs.includes(cls)) expect(scantlingsOf(cls).topside, cls.id).toBeUndefined();
    // The two frigates, one of them the French Circe's class, are comparable by the same rule already.
    expect(scantlingsOf(THAMES).side / THAMES.hull.beam / (scantlingsOf(APOLLO).side / APOLLO.hull.beam)).toBeCloseTo(1, 1);
    // A 32-pounder carronade's ball from two hundred yards, fifty degrees from square on.
    const w = engaged({ south: 300 }), v = target(w), sill = Math.min(...ALBATROSS.armament!.filter((g) => g.deck === "upper").map((g) => g.sill));
    for (const x of w.ships) Object.assign(x, { cls: ALBATROSS });
    const gun = ALBATROSS.armament!.find((g) => g.kind === "carronade-32")!.id;
    const at = (z: number, inc: number) => rule(w, v, struck(w, { ...side(), z, inc }, { speed: 204, gun }) as never)!.kind;
    expect(at(sill, 50)).toBe("through");
    expect(at(0.3, 50)).toBe("lodged");
    expect(at(0.3, 10)).toBe("through");
  });

  // The user's decision (2026-12-18): chain and bar in the hull are half-weight balls of half the diameter, so they
  // seldom pierce a side except very close.
  it("chain and bar lodge in her side where round shot at the same speed goes through", () => {
    for (const shot of ["chain", "bar"]) {
      const w = engaged({ south: 300 });
      expect(rule(w, target(w), struck(w, side(), { speed: 350 }) as never)!.kind).toBe("through");
      expect(rule(w, target(w), struck(w, side(), { speed: 350, shot }) as never)!.kind).toBe("lodged");
    }
  });

  it("rules a ball that cannot pierce lodged, and does no harm", () => {
    const w = engaged({ south: 300 });
    const r = rule(w, target(w), struck(w, side(), { speed: 150 }) as never)!;
    expect(r.kind).toBe("lodged");
    expect(menOut(target(w))).toBe(0);
  });
});

/** A point `ahead` m before her midships and `across` m to starboard, `z` m up, in the world. */
function inHerFrame(v: Vessel, ahead: number, across: number, z: number) {
  const h = (v.ship.heading * Math.PI) / 180;
  return { x: v.ship.x + ahead * Math.sin(h) + across * Math.cos(h), y: v.ship.y + ahead * Math.cos(h) - across * Math.sin(h), z };
}

describe("where a ball enters, and whether it goes through (raking-fire.md, R1)", () => {
  it("glances off planks struck at a shallow slant, and does no harm; a steeper ball is ruled by the oak", () => {
    const w = engaged({ south: 300 }), v = target(w);
    const glanced = rule(w, v, struck(w, { ...side(), inc: 75 }) as never)!;
    expect(glanced.kind).toBe("glanced");
    expect(glanced.men).toBe(0);
    expect(menOut(v)).toBe(0);
    expect(rule(w, v, struck(w, { ...side(), inc: 60 }) as never)!.kind).toBe("through");
  });

  it("never glances off her stern: a ball into it goes through at any slant, the oak no thicker for it", () => {
    const w = engaged({ south: 300 }), v = target(w);
    const stern = (inc: number, speed = 380) => rule(w, v, struck(w, { ...side(), face: "stern", u: -20, inc }, { speed }) as never)!;
    for (const inc of [0, 45, 75, 85, 89]) expect(stern(inc).kind).toBe("through");
  });

  it("stops a ball too slow for the stern's planks at the stern, at any slant, and at every other plank", () => {
    const w = engaged({ south: 300 }), v = target(w), sc = scantlingsOf(v.cls), d = ballDiameter(18);
    // The speed at which an 18-pound ball pierces `share` of the stern's oak, square on.
    const speedFor = (share: number) => { let sp = 450; while (penetration(d, sp) > share * sc.stern) sp -= 1; return sp; };
    const at = (face: string, inc: number, speed: number, z = 2.2) => rule(w, v, struck(w, { ...side(0, z), face, u: face === "stern" ? -20 : face === "bow" ? 18 : 0, inc }, { speed }) as never)!.kind;
    const slow = speedFor(0.8);
    expect(slow).toBeGreaterThan(0);
    for (const inc of [0, 45, 85]) expect(at("stern", inc, slow)).toBe("lodged");
    for (const inc of [0, 60]) {
      expect(at("side", inc, slow)).toBe("lodged");
      expect(at("bow", inc, slow)).toBe("lodged");
      expect(at("side", inc, slow, 3.5)).toBe("lodged"); // the bulwark, above the spar deck (3.3 m), below the rail
    }
    // A little faster, it pierces the stern at any slant, and still none of the others.
    const faster = speedFor(1.2);
    for (const inc of [0, 85]) expect(at("stern", inc, faster)).toBe("through");
    expect(at("side", 0, faster)).toBe("lodged");
    expect(at("bow", 0, faster)).toBe("lodged");
    expect(menOut(v)).toBeGreaterThan(0); // only the stern shots did harm
  });

  it("goes in at her thin, flat stern nearly always, and at her massive, rounded bow seldom", () => {
    const w = engaged({ south: 300 }), v = target(w);
    const body = bodyOf(v.cls, v.ship);
    let ahead = 0, astern = 0, lines = 0;
    for (let across = -4; across <= 4; across++) {
      lines++;
      for (const dir of [1, -1]) {
        const from = inHerFrame(v, dir * 200, across, 2.2), to = inHerFrame(v, -dir * 200, across, 2.2);
        const st = strikes(body, from, to, { radius: 0, pellets: 1 })[0]!;
        expect(st.part).toBe("hull");
        const r = rule(w, v, struck(w, st as never, { speed: 380 }) as never)!;
        if (r.kind === "through") { if (dir > 0) ahead++; else astern++; }
      }
    }
    expect(astern).toBe(lines);
    expect(ahead).toBeLessThanOrEqual(lines / 3);
    expect(scantlingsOf(APOLLO).bow).toBeGreaterThan(scantlingsOf(APOLLO).side);
  });
});

/** What a line from `from` to `to` (each [ahead, across, z] in her frame) strikes first on her hull. */
function hullStrike(v: Vessel, from: [number, number, number], to: [number, number, number]) {
  const st = strikes(bodyOf(v.cls, v.ship), inHerFrame(v, ...from), inHerFrame(v, ...to), { radius: 0, pellets: 1 })[0]!;
  expect(st.part).toBe("hull");
  return st as Extract<typeof st, { part: "hull" }>;
}

describe("how far a ball sweeps her deck, and the harm by it (raking-fire.md, R2)", () => {
  const w = engaged({ south: 300 }), v = target(w);

  it("sweeps her whole gun deck from dead astern, level with it: three times the side shot's harm", () => {
    const s = hullStrike(v, [-200, 1, 2.6], [200, 1, 2.6]);
    expect(sweepOf(v.cls, s).length).toBeGreaterThan(APOLLO.hull.lwl * 0.9);
    expect(meanMen(v.cls, s, "round")).toBeCloseTo(7.5, 1);
  });

  it("crosses her beam from abeam: the side shot's 2.5; at 45 degrees about 3.5", () => {
    expect(meanMen(v.cls, hullStrike(v, [0, 60, 2.6], [0, -60, 2.6]), "round")).toBeCloseTo(2.5, 1);
    const slant = hullStrike(v, [-30, 30, 2.6], [30, -30, 2.6]);
    expect(sweepOf(v.cls, slant).length).toBeCloseTo(APOLLO.hull.beam * Math.SQRT2, 0);
    expect(meanMen(v.cls, slant, "round")).toBeGreaterThan(3.2);
    expect(meanMen(v.cls, slant, "round")).toBeLessThan(3.8);
  });

  it("sweeps little of the deck when its line slopes across it: fired upward from close below", () => {
    const s = hullStrike(v, [-30, 1, 0.35], [30, 1, 12.35]); // rising one in five
    expect(sweepOf(v.cls, s).length).toBeLessThan(10);
    expect(meanMen(v.cls, s, "round")).toBeCloseTo(2.5, 1);
  });

  it("scales a grape ball's harm the same way", () => {
    const astern = hullStrike(v, [-200, 1, 2.6], [200, 1, 2.6]), abeam = hullStrike(v, [0, 60, 2.6], [0, -60, 2.6]);
    expect(meanMen(v.cls, astern, "grape")).toBeCloseTo(3 * meanMen(v.cls, abeam, "grape"), 5);
  });

  it("puts out the men along the sweep: from astern, the crews all down her deck", () => {
    const x = engaged({ south: 300 }), t = target(x);
    const s = hullStrike(t, [-200, 1, 2.6], [200, 1, 2.6]);
    for (let i = 0; i < 6; i++) rule(x, t, struck(x, s as never) as never);
    const crews = Object.keys(t.rulings!.out).filter((id) => id.startsWith("upper-"));
    expect(crews.length).toBeGreaterThanOrEqual(8);
  });
});

describe("guns dismounted along the sweep (raking-fire.md, R3)", () => {
  /** A line this far to starboard of her centre line enters her transom and runs close by her starboard carriages. */
  const alongGuns = 4.0;

  it("can dismount several guns, one after another, with one ball from astern along her guns", () => {
    let most = 0;
    for (let seed = 1; seed <= 20 && most < 2; seed++) {
      const w = engaged({ south: 300, seed }), v = target(w);
      const s = hullStrike(v, [-200, alongGuns, 2.6], [200, alongGuns, 2.6]);
      const r = rule(w, v, struck(w, s as never) as never)!;
      most = Math.max(most, r.guns?.length ?? 0);
      expect(v.rulings!.dismounted.every((id) => id.startsWith("upper-starboard-"))).toBe(true);
    }
    expect(most).toBeGreaterThanOrEqual(2);
  });

  it("dismounts with a side shot about as often as before: a gun at its own port, or the one beside it", () => {
    let balls = 0, guns = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const w = engaged({ south: 300, seed }), v = target(w);
      for (let u = -14; u <= 14; u += 0.5) {
        const s = hullStrike(v, [u, -60, 2.6], [u, 60, 2.6]);
        const before = v.rulings?.dismounted.length ?? 0;
        rule(w, v, struck(w, s as never) as never);
        balls++;
        guns += (v.rulings!.dismounted.length - before);
        v.rulings!.dismounted = [];
        v.rulings!.out = {};
      }
    }
    expect(guns / balls).toBeGreaterThan(0.25);
    expect(guns / balls).toBeLessThan(0.45);
  });

  it("dismounts nothing with grape", () => {
    const w = engaged({ south: 300 }), v = target(w);
    const s = hullStrike(v, [-200, alongGuns, 2.6], [200, alongGuns, 2.6]);
    for (let i = 0; i < 20; i++) rule(w, v, struck(w, { ...s, pellets: 9 } as never, { shot: "grape" }) as never);
    expect(v.rulings!.dismounted).toEqual([]);
  });
});

describe("masts, and what each kind of shot does (raking-fire.md, R4)", () => {
  const mastStrike = (w: World, section: string, o: { shot?: string; pellets?: number } = {}) =>
    struck(w, { part: "mast", mast: section.split("-")[0], section, u: 0, z: 10, pellets: o.pellets ?? 1 }, { shot: o.shot ?? "round" });

  it("cuts a topgallant mast with fewer balls than a lower mast", () => {
    const balls = (section: string) => {
      const w = engaged({ south: 300 }), v = target(w);
      let n = 0;
      while (!v.ship.sectionsLost[section] && n < 50) { rule(w, v, mastStrike(w, section) as never); n++; }
      return n;
    };
    expect(balls("main-topgallant")).toBeLessThan(balls("main-lower"));
  });

  it("wounds a mast with chain a quarter as much as with round shot, and with a whole round of grape by almost nothing", () => {
    const wound = (shot: string, pellets = 1) => {
      const w = engaged({ south: 300 }), v = target(w);
      rule(w, v, mastStrike(w, "main-lower", { shot, pellets }) as never);
      return 1 - (v.ship.wounded?.["main-lower"] ?? 1);
    };
    expect(wound("chain") / wound("round")).toBeCloseTo(0.25, 2);
    expect(wound("grape", 9)).toBeLessThan(0.01);
    expect(wound("grape", 9)).toBeGreaterThan(0);
  });

  // Holes by their size over the sail's (T105 item 4, 2026-12-18; sail-holes.test.ts): before, a fixed share of any sail.
  it("holes a sail with a whole round of grape as much as a round shot, with chain six times as much", () => {
    const holes = (shot: string, pellets = 1) => {
      const w = engaged({ south: 300 }), v = target(w);
      rule(w, v, struck(w, { part: "sail", sail: "main-topsail", mast: "main", u: 0, z: 20, pellets }, { shot }) as never);
      return v.ship.sails["main-topsail"]!.holes ?? 0;
    };
    expect(holes("grape", 9) / holes("round")).toBeCloseTo(1, 2);
    expect(holes("chain") / holes("round")).toBeCloseTo(6, 1);
    expect(holes("round")).toBeLessThan(0.01);
  });

  it("wounds the mizzen with a ball raking her from astern along her centre line", () => {
    const w = engaged({ south: 300 }), v = target(w);
    const s = hullStrike(v, [-200, 0.1, 2.6], [200, 0.1, 2.6]);
    const r = rule(w, v, struck(w, s as never) as never)!;
    expect(r.mast).toBe("mizzen");
    expect(v.ship.wounded?.["mizzen-lower"]).toBeLessThan(1);
  });
});

describe("the rigging, a target of its own (raking-fire.md, R4)", () => {
  const rigging = (w: World, mast = "main", shot = "chain") => struck(w, { part: "rigging", mast, u: 0, z: 20 }, { shot });

  it("cuts a brace or sheet of that mast's sails, or one of its stays, though no sail is set", () => {
    const w = engaged({ south: 300 }), v = target(w);
    for (let i = 0; i < 60; i++) rule(w, v, rigging(w) as never);
    expect(v.rulings!.cut.length).toBeGreaterThan(0);
    expect(v.rulings!.cut.every((c) => APOLLO.sails.some((s) => s.mast === "main" && s.trim === c.group))).toBe(true);
    expect(v.rulings!.stays?.map((x) => x.mast)).toEqual(["main"]);
  });

  it("leaves a mast with a stay cut at half its strength until the boatswain's mates have knotted it", () => {
    const w = engaged({ south: 300 }), v = target(w);
    for (let i = 0; i < 60 && !v.rulings?.stays?.length; i++) rule(w, v, rigging(w) as never);
    stepRulings(w, []);
    expect(v.ship.unstayed?.main).toBe(true);
    const words = describeEvent({ t: w.t, type: "Ruled", significance: 1, data: { ours: true, men: 0, through: 0, lodged: 0, stays: ["main"] } }, w);
    expect(words).toBe("Umpire: Our mainstay ruled cut, sir: the boatswain's mates are knotting it.");
    const wk = toKnots(w.wind.meanSpeed), long = rigWorkSeconds(v, "preventer", wk) + rigWorkSeconds(v, "stay", wk) + rigWorkSeconds(v, "brace", wk) * 4;
    for (let t = 0; t < long + 2; t += 0.5) { w.t += 0.5; stepRulings(w, []); }
    expect(v.ship.unstayed).toBeUndefined();
  });

  it("brings down the mast with its stay gone under plain sail in a fresh breeze; under topsails it stands", () => {
    const stands = (preset: string) => {
      const w = frigateAtSea({ preset, windKn: 17, speedKn: 8, heading: 90, windFrom: 0, seed: 1 });
      w.officers.enabled = false;
      ours(w).ship.unstayed = { main: true };
      for (let i = 0; i < 2 * 600 && !Object.entries(ours(w).ship.sectionsLost).some(([k, x]) => x && k.startsWith("main")); i++) stepWorld(w);
      return !Object.entries(ours(w).ship.sectionsLost).some(([k, x]) => x && k.startsWith("main"));
    };
    expect(stands("plain sail")).toBe(false);
    expect(stands("topsails")).toBe(true);
  });
});

// The user (2026-12-18): "grape is probably very dangerous for topmen, which are prime seamen". Grape and canister
// through her rigging, sails or masts close in put out the men aloft (counted with her sail trimmers); fewer at range.
describe("grape aloft and the men in the tops (the user's decision)", () => {
  const aloft = (w: World, shot: string, part: Record<string, unknown>) => struck(w, part, { shot, speed: 300 });
  const parts = [{ part: "rigging", mast: "main", u: 0, z: 20 }, { part: "sail", sail: "main-topsail", u: 0, z: 20 }];

  it("close in, a round of grape through her rigging or sails puts out men aloft, and her sails are worked slower", () => {
    const w = engaged({ south: 250 }), v = target(w);
    let men = 0;
    for (let i = 0; i < 30; i++) for (const p of parts) men += rule(w, v, { ...aloft(w, "grape", p), pellets: 9 } as never)?.men ?? 0;
    expect(men).toBeGreaterThan(10);
    expect(v.rulings!.out["sail-trimmers"]).toBe(men);
    stepRulings(w, []);
    expect(v.ship.crew.hands).toBeLessThan(1);
  });

  // The first command's demo at seed 1 (2026-12-18): 32 of the sloop's 73 men lost were taken "aloft", as if every
  // sail trimmer stood in the tops. Only the men stationed aloft can be put out there: once the tops are cleared, none.
  it("only the men stationed aloft: a few to each mast, and no more once the tops are cleared", () => {
    const w = engaged({ south: 250 }), v = target(w);
    let men = 0;
    for (let i = 0; i < 400; i++) for (const p of parts) men += rule(w, v, { ...aloft(w, "grape", p), pellets: 9 } as never)?.men ?? 0;
    expect(men).toBe(menAloft(v.cls));
    expect(menAloft(v.cls)).toBeLessThan(25);
    expect(menAloft(v.cls)).toBeGreaterThan(9);
  });

  it("fewer at range: none beyond grape's reach", () => {
    const near = engaged({ south: 250 }), far = engaged({ south: 1200 });
    const count = (w: World) => { let n = 0; for (let i = 0; i < 30; i++) for (const p of parts) n += rule(w, target(w), { ...aloft(w, "grape", p), pellets: 9 } as never)?.men ?? 0; return n; };
    expect(count(far)).toBe(0);
    expect(count(near)).toBeGreaterThan(0);
  });

  it("a single ball aloft puts out no one: round and chain cut, they do not sweep the tops", () => {
    const w = engaged({ south: 250 }), v = target(w);
    for (let i = 0; i < 30; i++) for (const p of parts) for (const shot of ["round", "chain"]) rule(w, v, aloft(w, shot, p) as never);
    expect(v.rulings?.out["sail-trimmers"] ?? 0).toBe(0);
  });
});

describe("what a ball through her does", () => {
  it("puts men out among the gun crews nearest the place struck, and thins their numbers", () => {
    const w = engaged({ south: 300 }), v = target(w);
    let men = 0;
    for (let i = 0; i < 20; i++) men += rule(w, v, struck(w, side(10)) as never)!.men;
    expect(men).toBeGreaterThan(20);
    const near = Object.entries(v.rulings!.out).filter(([id]) => id.startsWith("upper-")).sort((a, b) => b[1] - a[1]);
    expect(near.length).toBeGreaterThan(0);
    // The crews near 10 m forward of midships took the most.
    const g = APOLLO.armament!.find((x) => `${x.deck}-${x.number}` === near[0]![0])!;
    expect(Math.abs(g.x - 10)).toBeLessThan(6);
    stepRulings(w, []);
  });

  it("puts out more men when it rakes her, along her whole deck", () => {
    const a = engaged({ south: 300 }), b = engaged({ south: 300 });
    let side = 0, raking = 0;
    for (let i = 0; i < 30; i++) {
      side += rule(a, target(a), struck(a, { part: "hull", face: "side", side: "larboard", u: 0, z: 2.2, below: false, raking: false }) as never)!.men;
      raking += rule(b, target(b), struck(b, { part: "hull", face: "stern", side: "starboard", u: -20, z: 2.2, below: false, raking: true, inc: 0 }) as never)!.men;
    }
    expect(raking).toBeGreaterThan(side * 2);
  });

  it("dismounts the guns in its way across her deck, and a dismounted gun is not worked again until the retreat", () => {
    const w = engaged({ south: 300 }), v = target(w);
    for (let i = 0; i < 40 && !v.rulings?.dismounted.length; i++) rule(w, v, struck(w, side(APOLLO.armament!.find((g) => g.id === "upper-larboard-5")!.x)) as never);
    const id = v.rulings!.dismounted[0]!;
    expect(id).toMatch(/^upper-(larboard|starboard)-5$/); // the number five gun at the place struck, or across the deck from it
    const gunSide = id.includes("larboard") ? "larboard" : "starboard";
    stepRulings(w, [{ t: w.t, type: "ShotStruck", significance: 0, data: struck(w, { part: "sail", sail: "main-topsail", mast: "main", u: 0, z: 20 }) }]);
    expect(v.guns!.state[id]!.dismounted).toBe(true);
    beatToQuarters(w, v); v.quarters!.readyAt = w.t;
    expect(runOut(w, gunSide, v)).toMatchObject({ ok: true });
    sail(w, 200);
    expect(v.guns!.state[id]!.stage).toBe("secured");
  });

  it("holes her sails, shoots one away at last, and cuts a brace that the boatswain's mates reeve anew in five to ten minutes", () => {
    const w = engaged({ south: 300 }), v = target(w);
    v.ship.sails["main-topsail"] = { stage: "set", reef: 0, lost: false, split: false };
    const s = (shot: string) => ({ t: w.t, type: "ShotStruck", significance: 0, data: struck(w, { part: "sail", sail: "main-topsail", mast: "main", u: 0, z: 20 }, { shot }) }) as GameEvent;
    const rig = (shot: string) => ({ t: w.t, type: "ShotStruck", significance: 0, data: struck(w, { part: "rigging", mast: "main", u: 0, z: 20 }, { shot }) }) as GameEvent;
    let cut = false;
    for (let i = 0; i < 12; i++) { stepRulings(w, [s("bar"), rig("bar")]); cut ||= !!v.ship.fouled?.main; }
    // Shot to rags at last (T105 item 4: holes by their size, a bar shot's 2 m² of a topsail's hundred and more).
    for (let i = 0; i < 80 && !v.ship.sails["main-topsail"]!.split; i++) stepRulings(w, [s("bar")]);
    expect(v.ship.sails["main-topsail"]!.split).toBe(true);
    expect(v.ship.sails["main-topsail"]!.letFly).toBe(true);
    expect(cut).toBe(true);
    const knots = v.rulings!.cut.length; // the boatswain's mates knot each in turn
    const each = rigWorkSeconds(v, "brace", toKnots(w.wind.meanSpeed));
    for (let t = 0; t < each * knots + 2; t += 0.5) { w.t += 0.5; stepRulings(w, []); }
    expect(v.ship.fouled).toBeUndefined();
  });

  it("shoots away her wheel: she steers by relieving tackles until it is repaired", () => {
    const w = engaged({ south: 300 }), v = target(w);
    for (let i = 0; i < 60 && !v.rulings?.wheel; i++) rule(w, v, struck(w, { part: "hull", face: "stern", side: "starboard", u: -20, z: 2, below: false, raking: true, inc: 0 }) as never);
    expect(v.rulings!.wheel).toBeDefined();
    stepRulings(w, []);
    expect(v.ship.steering).toBe(0.1);
    for (let t = 0; t < TACKLES_S + 1; t += 0.5) { w.t += 0.5; stepRulings(w, []); }
    expect(v.ship.steering).toBe(0.4);
    for (let t = 0; t < WHEEL_S; t += 0.5) { w.t += 0.5; stepRulings(w, []); }
    expect(v.ship.steering).toBeUndefined();
  });

  it("rules her beaten with a third of her people out of action, and tells both ships", () => {
    const w = engaged({ south: 300 }), v = target(w);
    v.rulings = { out: { "sail-trimmers": 30, marines: 40, officers: 20 }, dismounted: [], cut: [], leaks: 0, log: [], touched: { sails: [], sections: [] } };
    const r = stepRulings(w, []);
    expect(r.ours.map((e) => e.type)).toContain("RuledBeaten");
    expect(describeEvent(r.ours.find((e) => e.type === "RuledBeaten")!, w)).toMatch(/rule the Target beaten/);
    expect(v.rulings.beaten?.why).toBe("men");
  });

  it("rules her unmanageable only with her wheel and two sets of braces gone: a cut sheet is not a brace (P9 match, seed 4)", () => {
    const w = engaged({ south: 300 }), v = target(w);
    const later = w.t + 600;
    v.rulings = { out: {}, dismounted: [], cut: [{ group: "spanker", done: later }, { group: "fore", done: later }], wheel: { tackles: later, repaired: later }, leaks: 0, log: [], touched: { sails: [], sections: [] } };
    stepRulings(w, []);
    expect(v.rulings.beaten).toBeUndefined();
    v.rulings.cut.push({ group: "main", done: later });
    stepRulings(w, []);
    expect(v.rulings.beaten?.why).toBe("unmanageable");
  });

  it("lifts every ruling of notional shot at our retreat: the men come up, the guns and the rig as they were", () => {
    const w = engaged({ south: 300 }), v = target(w);
    v.ship.sails["main-topsail"] = { stage: "set", reef: 0, lost: false, split: false };
    for (let i = 0; i < 30; i++) stepRulings(w, [{ t: w.t, type: "ShotStruck", significance: 0, data: struck(w, i % 2 ? side(i - 15) : { part: "sail", sail: "main-topsail", mast: "main", u: 0, z: 20 }, { shot: "bar" }) }]);
    expect(menOut(v)).toBeGreaterThan(0);
    expect(beatRetreat(w)).toMatchObject({ ok: true });
    expect(v.rulings).toBeUndefined();
    expect(v.ship.sails["main-topsail"]!.split).toBe(false);
    expect(v.ship.crew.hands).toBeUndefined();
    expect(Object.values(v.guns?.state ?? {}).some((s) => s.dismounted)).toBe(false);
  });

  it("keeps each umpire's own chance in a copy of the world, as a forecast makes, apart from the original", () => {
    const w = engaged({ south: 300 });
    rule(w, target(w), struck(w, side()) as never);
    const copy = cloneWorld(w);
    const a = rule(w, target(w), struck(w, side()) as never)!, b = rule(copy, target(copy), struck(copy, side()) as never)!;
    expect(b).toEqual(a);
  });

  it("restores at the retreat a mast wounded by shot and carried away after in the wind, with all above it", () => {
    const w = engaged({ south: 300 }), v = target(w);
    v.ship.sails["main-topsail"] = { stage: "set", reef: 0, lost: false, split: false };
    rule(w, v, struck(w, { part: "mast", mast: "main", u: 0, z: 5 }) as never);
    const lower = Object.keys(v.ship.wounded ?? {})[0]!;
    expect(lower).toBeDefined();
    carryAway(v.ship, v.cls, lower); // the wind does the rest
    expect(v.ship.sails["main-topsail"]!.lost).toBe(true);
    beatToQuarters(w); ours(w).quarters!.readyAt = w.t;
    expect(beatRetreat(w)).toMatchObject({ ok: true });
    expect(Object.keys(v.ship.sectionsLost).filter((id) => v.ship.sectionsLost[id])).toEqual([]);
    expect(v.ship.sails["main-topsail"]!.lost).toBe(false);
  });

  it("does not lift the harm of real shot", () => {
    const w = engaged({ south: 300 }), v = target(w);
    rule(w, v, { ...struck(w, side()), notional: false } as never);
    expect(liftRulings(w, v)).toBe(false);
  });
});

describe("the rulings in a fight", () => {
  it("rules our blank broadsides on her at 300 yards, and our umpire reports them", () => {
    const w = engaged({ south: 280 });
    issuePowder(w, 30, true);
    runOut(w, "starboard");
    fireAsTheyBear(w);
    const events = sail(w, 400);
    const ruled = events.filter((e) => e.type === "Ruled");
    expect(ruled.length).toBeGreaterThan(0);
    expect(ruled.every((e) => e.data!.ours === false)).toBe(true);
    const words = ruled.map((e) => describeEvent(e, w)).filter(Boolean);
    expect(words.join(" ")).toMatch(/^Umpire: /);
    expect(menOut(target(w)) + (target(w).rulings?.log.filter((r) => r.kind !== "lodged").length ?? 0)).toBeGreaterThan(0);
    void stepWorld;
  }, 600_000);

  it("says whose mast and braces the ruling on us is (P9 matches: 'The mainmast ruled wounded.')", () => {
    const w = engaged({ south: 280 });
    const line = describeEvent({ t: w.t, type: "Ruled", significance: 1, data: { ours: true, men: 0, through: 0, lodged: 0, cut: ["fore"], masts: [{ mast: "main", away: false }] } }, w);
    expect(line).toBe("Umpire: Our fore braces ruled cut; the boatswain's mates are knotting them. Our mainmast ruled wounded, sir.");
    const gun = (ours: boolean) => describeEvent({ t: w.t, type: "Ruled", significance: 1, data: { ours, name: "Target", men: 0, through: 0, lodged: 0, guns: ["upper-starboard-5"] } }, w);
    expect(gun(true)).toBe("Umpire: Our number five gun of the starboard battery ruled dismounted.");
    expect(gun(false)).toBe("Umpire: The Target's number five gun of the starboard battery ruled dismounted.");
  });

  it("says where a rake came in, ours or hers (raking-fire.md, R6)", () => {
    const w = engaged({ south: 280 });
    const say = (ours: boolean, rakedFrom: string) => describeEvent({ t: w.t, type: "Ruled", significance: 1, data: { ours, name: "Target", men: 6, through: 2, lodged: 0, raking: true, rakedFrom } }, w);
    expect(say(false, "astern")).toBe("Umpire: I make it two shot in at the Target's stern, raking her fore and aft, sir. I rule six of her people out of action.");
    expect(say(false, "ahead")).toBe("Umpire: I make it two shot in at the Target's bow, raking her fore and aft, sir. I rule six of her people out of action.");
    expect(say(true, "astern")).toBe("Umpire: Two of her shot ruled raking us from astern, sir. Six of our people ruled out of action, sir, marked with red lead and sent below.");
  });

  it("says when shot glanced off, ours or hers (raking-fire.md, R1)", () => {
    const w = engaged({ south: 280 });
    const say = (ours: boolean, through: number) => describeEvent({ t: w.t, type: "Ruled", significance: 1, data: { ours, name: "Target", men: 0, through, lodged: 0, glanced: 2 } }, w);
    expect(say(false, 0)).toBe("Umpire: Two shot glanced off the Target without going in, sir.");
    expect(say(false, 1)).toBe("Umpire: I make it one shot through the Target's side, sir. Two more glanced off.");
    expect(say(true, 0)).toBe("Umpire: Two of her shot ruled glanced off our timbers, sir: not through.");
  });
});
