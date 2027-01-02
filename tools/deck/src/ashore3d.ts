/**
 * What is ashore in a harbour looked into (docs/design/the-captain-aloft.md, 5), in plain shapes to be told from one another through the glass at two or three miles: a battery's bank of earth with its guns, soldiers in two
 * ranks, houses, boats drawn up, a signal mast. Each is built about its own foot, looking along +x, as a vessel is.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { LandmarkSeen } from "../../../src/present/landmarks.ts";

/** A part of one colour. */
export interface Part { g: THREE.BufferGeometry; color: number }
const join = (l: THREE.BufferGeometry[]): THREE.BufferGeometry => { const flat = l.map((x) => (x.index ? x.toNonIndexed() : x)), g = mergeGeometries(flat.map((x) => { for (const k of Object.keys(x.attributes)) if (k !== "position" && k !== "normal") x.deleteAttribute(k); return x; }), false)!; for (const x of [...l, ...flat]) x.dispose(); return g; };
const box = (x: number, y: number, z: number, l: number, h: number, b: number) => new THREE.BoxGeometry(l, h, b).translate(x, y + h / 2, z);

/** A bank of earth, sloped on both faces, `long` across the way it looks. */
function bank(long: number, high: number): THREE.BufferGeometry {
  const s = new THREE.Shape([new THREE.Vector2(-3, 0), new THREE.Vector2(4.5, 0), new THREE.Vector2(1.2, high), new THREE.Vector2(-1.2, high)]);
  return new THREE.ExtrudeGeometry(s, { depth: long, bevelEnabled: false }).translate(0, 0, -long / 2);
}
/** A house with its ridge along z. */
function house(x: number, z: number, long: number, deep: number, wall: number): { walls: THREE.BufferGeometry; roof: THREE.BufferGeometry } {
  const r = new THREE.Shape([new THREE.Vector2(-deep / 2 - 0.3, 0), new THREE.Vector2(deep / 2 + 0.3, 0), new THREE.Vector2(0, deep * 0.55)]);
  return { walls: box(x, 0, z, deep, wall, long), roof: new THREE.ExtrudeGeometry(r, { depth: long + 0.6, bevelEnabled: false }).translate(x, wall, z - long / 2 - 0.3) };
}

/** The parts of a thing ashore. */
export function ashoreParts(m: Pick<LandmarkSeen, "kind" | "many">): Part[] {
  const n = m.many ?? 0;
  switch (m.kind) {
    case "works": {
      // So many guns run out over the bank, each on its platform; none, and the bank is broken down.
      if (!n) return [{ g: join([bank(7, 1.2).translate(0, 0, -7), bank(6, 0.8).translate(1, 0, 5)]), color: 0x6b5a3f }, { g: new THREE.CylinderGeometry(0.2, 0.28, 3, 8).rotateX(Math.PI / 2).rotateY(0.5).translate(1, 0.9, 0.5), color: 0x141414 }];
      const guns = Array.from({ length: n }, (_, i) => 9 * (i - (n - 1) / 2));
      return [
        { g: bank(9 * n + 8, 2.3), color: 0x7a6746 },
        { g: join(guns.map((z) => new THREE.CylinderGeometry(0.2, 0.3, 3.4, 8).rotateZ(-Math.PI / 2).translate(1.6, 2.65, z))), color: 0x101010 },
        { g: join([...guns.map((z) => box(-1.6, 1.5, z, 2.2, 1, 1.5)), box(-6, 0, 4.5 * n, 0.16, 9, 0.16)]), color: 0x4a3626 },
        { g: box(-6, 7.6, 4.5 * n + 1.1, 0.05, 1.3, 0.7), color: 0x26356b }, { g: box(-6, 7.6, 4.5 * n + 1.8, 0.05, 1.3, 0.7), color: 0xe8e4da }, { g: box(-6, 7.6, 4.5 * n + 2.5, 0.05, 1.3, 0.7), color: 0xa32b26 },
      ];
    }
    case "men": {
      // Two ranks, and an officer before them; not quite in line, for they are men.
      const at = Array.from({ length: n }, (_, i) => { const file = Math.floor(i / 2), h = ((i * 7919) % 97) / 97; return { x: (i % 2 ? -1 : 0) + 0.25 * (h - 0.5), z: 0.72 * (file - n / 4) + 0.18 * (h - 0.5), h: 0.94 + 0.1 * h }; });
      at.push({ x: 4, z: 0.4, h: 1 });
      return [
        { g: join(at.map((p) => box(p.x, 0, p.z, 0.26, 0.85 * p.h, 0.36))), color: 0xd8d2c0 },
        { g: join(at.map((p) => box(p.x, 0.85 * p.h, p.z, 0.3, 0.6, 0.46))), color: 0x23305c },
        { g: join(at.map((p) => box(p.x, 1.45 * p.h, p.z, 0.22, 0.2, 0.2))), color: 0xb98a6a },
        { g: join(at.map((p) => box(p.x, 1.64 * p.h, p.z, 0.3, 0.2, 0.46))), color: 0x17171a },
        { g: join(at.slice(0, -1).map((p) => box(p.x + 0.16, 0.7, p.z + 0.22, 0.05, 1.5, 0.05))), color: 0x777a80 },
      ];
    }
    case "houses": {
      const hs = Array.from({ length: n || 5 }, (_, i) => { const k = ((i * 7919 + 31) % 101) / 101; return house(-14 * k, 17 * (i - ((n || 5) - 1) / 2) + 5 * k, 9 + 4 * k, 6, 3 + 1.4 * k); });
      return [{ g: join(hs.map((h) => h.walls)), color: 0x9a9284 }, { g: join(hs.map((h) => h.roof)), color: 0x3d4147 }];
    }
    case "boats": {
      const hull = (i: number) => { const k = ((i * 7919 + 13) % 101) / 101; return new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(3.2 + k, 1.3, 1.05).rotateX(0.25 * (k - 0.5)).rotateY(0.5 * (k - 0.5)).translate(3 * k, 1.35, 4.6 * (i - (n - 1) / 2)); };
      const boats = Array.from({ length: n }, (_, i) => hull(i));
      return [{ g: join(boats.filter((_, i) => i % 3 !== 1)), color: 0x2b2620 }, ...(n > 1 ? [{ g: join(boats.filter((_, i) => i % 3 === 1)), color: 0x5b4630 }] : [])];
    }
    case "signal": {
      const h = house(-5, 4, 4, 3.4, 2.2);
      return [{ g: join([box(0, 0, 0, 0.28, 12, 0.28), box(0, 9.5, 0, 0.16, 0.16, 7)]), color: 0x3a2c1d }, { g: h.walls, color: 0x9a9284 }, { g: h.roof, color: 0x4a4034 }, { g: join([box(1.5, 0, 1, 0.3, 1.75, 0.45), box(1.2, 0, 2.4, 0.3, 1.7, 0.45)]), color: 0x23305c }];
    }
    default: return [];
  }
}
