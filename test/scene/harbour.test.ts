/** The harbour in the inn's window (T208): what moves in it, and where the light comes from. */
import { describe, expect, it } from "vitest";
import { BEARING, dayOf, DROP, fromRoom, lampsLit, moonAt, placed, ROOM_TO_HARBOUR, quay, roomAt, seenAt, sunAt } from "../../tools/scene/src/harbour/place.ts";
import { chances } from "../../tools/scene/src/harbour/dress.ts";
import { Builder, frame } from "../../tools/scene/src/harbour/town.ts";
import { along, braced, EBB, harbourAt, LENGTH, SLIPS, sounds, SUNSET, type HarbourWord, type Vessel } from "../../tools/scene/src/harbour/timetable.ts";

const WORDS: HarbourWord[] = ["flagship-lying", "flagship-sailing", "quiet"];
const at = (w: HarbourWord, t: number, id: string): Vessel | undefined => harbourAt(w, t).find((v) => v.id === id);

describe("where the harbour lies", () => {
  it("looks out west-south-west", () => {
    const p = placed(0, 100);
    expect(p.x).toBeCloseTo(-96.6, 1); expect(p.z).toBeCloseTo(25.9, 1);
    expect(seenAt(placed(12, 340))).toEqual({ a: expect.closeTo(12, 6), d: expect.closeTo(340, 6) });
    // The eye at the table stands so high above the water.
    expect(fromRoom(0, 0, 1.2).y).toBeCloseTo(34.2);
  });
  it("stands a room anywhere in the harbour: in the inn's own place it is the inn, and aboard a ship it looks out along her stern", () => {
    roomAt({ a: 0, d: 0, up: DROP, bearing: BEARING }).forEach((n, i) => expect(n).toBeCloseTo(ROOM_TO_HARBOUR[i]!, 9));
    const m = roomAt({ a: 47, d: 432, up: 5, bearing: 90 }), p = placed(47, 432, 5);
    // Column by column: her right hand is south, out of the stern is east, and her cabin's floor is where it was put.
    [0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, p.x, 5, p.z, 1].forEach((n, i) => expect(m[i]!).toBeCloseTo(n, 9));
  });
  it("turns the room's axes into the harbour's", () => {
    const m = ROOM_TO_HARBOUR, v = [0.7, 2.2, 1.5, 1], r = [0, 1, 2].map((i) => [0, 1, 2, 3].reduce((s, j) => s + m[j * 4 + i]! * v[j]!, 0)), p = fromRoom(0.7, 2.2, 1.5);
    expect(r[0]).toBeCloseTo(p.x); expect(r[1]).toBeCloseTo(p.y); expect(r[2]).toBeCloseTo(p.z);
  });
});

describe("the town's houses", () => {
  /** The faces turned inward, counted by what they are: a dormer's cheeks are judged from their own dormer's middle; the ridge's tiles, a row of boxes, are left out. */
  const inward = (build: (b: Builder) => void, middle: readonly [number, number, number]): Record<string, number> => {
    const b = new Builder(chances(3)); build(b); const g = b.f.geometry(), p = g.getAttribute("position"), n = g.getAttribute("normal"), w = g.getAttribute("aWhat"), ix = g.index!, bad: Record<string, number> = {}, tris: { what: number; m: number[]; n: number[] }[] = [];
    for (let i = 0; i < ix.count; i += 3) { const k = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; tris.push({ what: w.getX(k[0]!), m: [0, 1, 2].map((c) => k.reduce((t, j) => t + p.getComponent(j, c), 0) / 3), n: [0, 1, 2].map((c) => n.getComponent(k[0]!, c)) }); }
    const fronts = tris.filter((t) => t.what === 9);
    for (const t of tris) {
      if (t.what === 7) continue;
      const cheek = t.what === 1 && Math.abs(t.n[1]!) < 0.01, far = (q: { m: number[] }) => Math.hypot(q.m[0]! - t.m[0]!, q.m[2]! - t.m[2]!), own = cheek ? fronts.reduce((x, y) => (far(y) < far(x) ? y : x)).m : middle;
      if (t.n.reduce((s, x, c) => s + x * (t.m[c]! - own[c]!), 0) < 0) bad[t.what] = (bad[t.what] ?? 0) + 1;
    }
    return bad;
  };
  const at = frame(4, 40, 90), mid = at(0, 0, 14);
  it("turns a box's faces outward", () => { expect(inward((b) => b.box(at, 3, 2, 10, 18, 5, 1), mid)).toEqual({}); });
  it("turns a house's walls, slopes, gables and dormers outward, so that it is seen from without and not into", () => {
    expect(inward((b) => b.house(at, 7.2, 9, 8, 14.4, 19, 1, { stacks: 0, dormers: 1 }), mid)).toEqual({});
    expect(inward((b) => b.house(at, 7.2, 9, 8, 14.4, 19, 1, { stacks: 0, hip: 1.8 }), mid)).toEqual({});
  });
});

describe("the light by the hour", () => {
  it("has the sun low and to the left of the window in the afternoon", () => { const s = sunAt(15.8); expect(s.altitude).toBeGreaterThan(5); expect(s.altitude).toBeLessThan(8); expect(255 - s.bearing).toBeGreaterThan(15); expect(255 - s.bearing).toBeLessThan(29); });
  it("sets the sun over Cornwall, in the window, before five", () => {
    expect(Math.abs(sunAt(SUNSET).altitude)).toBeLessThan(1);
    expect(sunAt(SUNSET).bearing).toBeGreaterThan(238); expect(sunAt(SUNSET).bearing).toBeLessThan(255);
    expect(sunAt(12.24).bearing).toBeCloseTo(180, 0);
    expect(sunAt(12.24).altitude).toBeCloseTo(22.4, 0);
  });
  it("lights the lamps as the day goes, and the young moon follows the sun down in the window", () => {
    expect(lampsLit(15.5)).toBe(0); expect(lampsLit(19.5)).toBe(1); expect(lampsLit(17.4)).toBeGreaterThan(0.1);
    expect(dayOf(13)).toBe(1); expect(dayOf(19.5)).toBe(0);
    for (let h = 14; h < 20; h += 0.25) expect(dayOf(h + 0.25)).toBeLessThanOrEqual(dayOf(h));
    expect(moonAt(19.5).altitude).toBeGreaterThan(5); expect(moonAt(19.5).altitude).toBeLessThan(28); expect(Math.abs(moonAt(19.5).bearing - 250)).toBeLessThan(20);
  });
});

describe("the harbour's timetable", () => {
  it("has the flagship plainly there from the table, a little right of the middle", () => { const f = at("flagship-lying", 0, "flagship")!; for (const k of [-26, 26]) { const e = Math.atan2(f.a + along(f.heading).a * k, f.d) * (180 / Math.PI); expect(e).toBeGreaterThan(-4); expect(e).toBeLessThan(14); } });
  it("keeps no vessel over the land, and none jumps", () => {
    for (const w of WORDS) {
      let was = new Map<string, Vessel>();
      for (let t = 0; t < 1400; t += 1) {
        const now = harbourAt(w, t);
        for (const v of now) {
          expect(v.d, `${w} ${v.id} at ${t}`).toBeGreaterThan(quay(v.a) + (v.kind === "boat" ? 4 : 5));
          expect(v.d).toBeLessThan(1000);
          const b = was.get(v.id);
          if (!b) continue;
          expect(Math.hypot(v.a - b.a, v.d - b.d), `${w} ${v.id} at ${t}`).toBeLessThan(3.8);
          const turned = Math.abs(((v.heading - b.heading + 540) % 360) - 180);
          expect(turned, `${w} ${v.id} turned at ${t}`).toBeLessThan(v.kind === "boat" ? 42 : 1.3);
        }
        was = new Map(now.map((v) => [v.id, v]));
      }
    }
  });
  it("lets no two of them meet", () => {
    for (const w of WORDS) for (let t = 0; t < 1400; t += 3) {
      const all = harbourAt(w, t);
      for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) {
        const p = all[i]!, q = all[j]!;
        if (p.kind === "buoy" && q.kind === "buoy") continue;
        // Two boards, each as long as its ship: the nearest their points come.
        let near = 1e9; const pts = (v: Vessel) => [-0.5, -0.25, 0, 0.25, 0.5].map((k) => { const f = along(v.heading); return [v.a + f.a * k * LENGTH[v.kind], v.d + f.d * k * LENGTH[v.kind]] as const; });
        for (const a of pts(p)) for (const b of pts(q)) near = Math.min(near, Math.hypot(a[0] - b[0], a[1] - b[1]));
        const boat = p.kind === "boat" || q.kind === "boat" || p.kind === "buoy" || q.kind === "buoy";
        expect(near, `${w}: ${p.id} and ${q.id} at ${t}`).toBeGreaterThan(boat ? 4.5 : 40);
      }
    }
  });
  it("has the flagship lie, or go, or be gone", () => {
    expect(at("quiet", 0, "flagship")).toBeUndefined();
    const l0 = at("flagship-lying", 0, "flagship")!, l1 = at("flagship-lying", 900, "flagship")!;
    expect(Math.hypot(l0.a - l1.a, l0.d - l1.d)).toBeLessThan(1);
    const s0 = at("flagship-sailing", 0, "flagship")!; expect([s0.a, s0.d]).toEqual([l0.a, l0.d]);
  });
  it("sends her out as a ship goes: she slips within the half minute, casts, gathers way, and leaves the window in four to seven minutes", () => {
    expect(SLIPS).toBeLessThan(30);
    let leaves = 0, most = 0;
    for (let t = 0; t < 1000; t++) {
      const v = at("flagship-sailing", t, "flagship")!; most = Math.max(most, Math.abs(v.speed));
      if (!leaves && Math.atan2(v.a, v.d) * (180 / Math.PI) < -31.5) leaves = t;
      const n = at("flagship-sailing", t + 1, "flagship")!; expect(Math.abs(n.speed - v.speed)).toBeLessThan(0.03);
    }
    expect(leaves - SLIPS).toBeGreaterThan(240); expect(leaves).toBeLessThan(450);
    expect(most).toBeLessThan(3.6);
    // Topsails are set before she moves, and the yards are square once the wind is aft.
    expect(at("flagship-sailing", SLIPS, "flagship")!.sails!.topsails).toBe(1);
    expect(at("flagship-sailing", 400, "flagship")!.sails!.main).toBeCloseTo(90, 0);
    expect(at("flagship-sailing", 60, "flagship")!.sails!.fore).toBeGreaterThan(130);
  });
  it("braces the yards to the wind", () => { expect(braced(60)).toBeLessThan(40); expect(braced(-60)).toBeGreaterThan(140); expect(braced(180)).toBe(90); expect(EBB.speed).toBeLessThan(1); });
  it("tells what is heard: the bells by the half hour, and a gun when the sun goes", () => {
    const h = sounds("flagship-lying", 0, 3600, 16.4);
    expect(h.filter((s) => s.kind === "gun").map((s) => Math.round(s.at))).toEqual([Math.round((SUNSET - 16.4) * 3600)]);
    expect(h.filter((s) => s.kind === "bell" && s.far === 506).map((s) => s.strokes)).toEqual([1, 2]);
    expect(sounds("quiet", 0, 10, 16).some((s) => s.kind === "bell" && s.strokes === 8)).toBe(true);
    expect(sounds("flagship-sailing", 0, 30, 15.5).some((s) => s.kind === "pipe")).toBe(true);
  });

  it("nobody shouts across the water: with no words in it a hail was taken for a horn (the user, 2026-12-23)", () => {
    for (const word of ["flagship-lying", "flagship-sailing"] as const) expect(sounds(word, 0, 3600, 15.5).map((s) => s.kind)).not.toContain("hail");
  });
});
