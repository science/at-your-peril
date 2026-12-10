/**
 * A ship in the deck view, built from the shape the game sends (`src/ship/shape.ts`): hull, decks,
 * masts, yards and sails, the sails swung by their braces, reefed, furled, bellied by the wind or
 * flogging. Local axes: x forward, y up, z to starboard (a body point (x, y, z) is (x, z, y) here).
 */
import * as THREE from "three";
import type { ShipShape, SailShape } from "../../../src/ship/shape.ts";
import { clipOutline, reefSail, swingForeAft, swingSquare, type P3 } from "./geometry.ts";

/** How each sail stands, as the page knows it. */
export interface SailLook {
  shown: boolean;
  reef: number;
  /** Clewed up in its gear: a fold under its yard. */
  gear: boolean;
  flogging: boolean;
}

export interface RigState {
  /** Brace angle by trim group (deg). */
  braces: Partial<Record<string, number>>;
  sails: Record<string, SailLook>;
  /** Sections carried away (ids as the class names them: "fore-top", "bowsprit"). */
  lost: string[];
  /** The wind over her deck: from (deg off the bow, + starboard). */
  windFrom: number;
  /** Seconds, for the canvas's shaking. */
  time: number;
}

export interface ShipModel {
  root: THREE.Group;
  shape: ShipShape;
  update(state: RigState): void;
  /** Fade toward the colour of the air: 1 plain, 0 gone (the frame's `air`). */
  fade(air: number, toward: THREE.Color): void;
  dispose(): void;
}

const COLORS = {
  hull: 0x22201c, inside: 0x8a4a32, band: 0xc9a54a, bottom: 0x6b4a2b, deck: 0xb59c74, mast: 0x8a6a42, yard: 0x3a2c1c, sail: 0xf1ead8, rope: 0x2a2018,
};

interface SailMesh { shape: SailShape; meshes: THREE.Mesh[]; yard?: THREE.Mesh; }

export function buildShip(shape: ShipShape): ShipModel {
  const root = new THREE.Group();
  root.rotation.order = "YXZ";
  const materials: { m: THREE.MeshLambertMaterial; base: THREE.Color }[] = [];
  const mat = (color: number, side: THREE.Side = THREE.FrontSide, vertexColors = false) => {
    const m = new THREE.MeshLambertMaterial({ color: vertexColors ? 0xffffff : color, side, vertexColors, fog: false });
    materials.push({ m, base: m.color.clone() });
    return m;
  };
  const hullMat = mat(COLORS.hull, THREE.BackSide, true);
  const insideMat = mat(COLORS.inside, THREE.FrontSide);
  const deckMat = mat(COLORS.deck);
  const mastMat = mat(COLORS.mast);
  const yardMat = mat(COLORS.yard);
  const sailMat = mat(COLORS.sail, THREE.DoubleSide);

  const h = shape.hull;
  const sheer = (x: number) => (h.open ? 0 : 0.35 * (2 * x / h.lwl) ** 2); // kept below the eye on the quarterdeck
  // Sides: from below the water to the rail, rising at the ends by the sheer.
  {
    const pts = h.outline, n = pts.length, pos: number[] = [], col: number[] = [];
    const bottom = -0.85 * h.draught, c = new THREE.Color();
    const shade = (z: number) => c.setHex(z < 0.2 ? COLORS.bottom : !h.open && z > h.deck - 0.45 && z < h.deck + 0.05 ? COLORS.band : COLORS.hull);
    for (let i = 0; i < n; i++) {
      const a = pts[i]!, b = pts[(i + 1) % n]!;
      const ta = h.rail + sheer(a[0]), tb = h.rail + sheer(b[0]);
      const levels = [bottom, 0.2, h.deck - 0.45, h.deck + 0.05, Math.max(ta, tb)];
      for (let k = 0; k < levels.length - 1; k++) {
        const z0 = levels[k]!, z1 = Math.min(levels[k + 1]!, ta), z1b = Math.min(levels[k + 1]!, tb);
        if (z0 >= z1 && z0 >= z1b) continue;
        const quad: P3[] = [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], Math.max(z0, z1b)], [a[0], a[1], Math.max(z0, z1)]];
        for (const idx of [0, 1, 2, 0, 2, 3]) {
          const [x, y, z] = quad[idx]!;
          pos.push(x, z, y);
          shade((z0 + Math.max(z1, z1b)) / 2);
          col.push(c.r, c.g, c.b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    // The sides are wound with their front faces inward: the outside is drawn from their backs in
    // the hull's colours, the inside of the bulwarks in red ochre, as the navy painted them.
    root.add(new THREE.Mesh(g, hullMat), new THREE.Mesh(g, insideMat));
  }
  // Decks: the waist, and a raised quarterdeck and forecastle where she has them.
  const deck = (outline: [number, number][], z: number) => {
    if (outline.length < 3) return;
    const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, -y)));
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2); // shape (x, −y) → local (x, 0, y)
    g.translate(0, z, 0);
    root.add(new THREE.Mesh(g, deckMat));
  };
  const plan = h.outline.map(([x, y]) => [x * 0.97, y * 0.94] as [number, number]);
  deck(plan, h.deck);
  if (h.raised) {
    deck(clipOutline(plan, -Infinity, h.raised.aftOf), h.raised.deck);
    deck(clipOutline(plan, h.raised.foreOf, Infinity), h.raised.deck);
  }

  // Masts in sections, so a section carried away can be taken out.
  const sections: { mast: string; level: number; mesh: THREE.Mesh }[] = [];
  for (const m of shape.masts) {
    let from = h.deck - 0.2;
    m.tops.forEach((top, level) => {
      const r = m.radius * (1 - 0.28 * level);
      const len = top - from;
      const g = new THREE.CylinderGeometry(r * 0.75, r, len, 8);
      const mesh = new THREE.Mesh(g, mastMat);
      mesh.position.set(m.x, from + len / 2, 0);
      mesh.rotation.z = (m.rake * Math.PI) / 180; // raked aft: the head toward −x
      root.add(mesh);
      sections.push({ mast: m.id, level, mesh });
      from = level === 0 ? top - 0.12 * len : top - 0.1 * len;
    });
  }
  let bowsprit: THREE.Mesh | null = null;
  if (shape.bowsprit) {
    const { from, to } = shape.bowsprit;
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const g = new THREE.CylinderGeometry(0.12, Math.max(0.15, len / 60), len, 8);
    bowsprit = new THREE.Mesh(g, mastMat);
    bowsprit.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0);
    bowsprit.rotation.z = -Math.atan2(to[0] - from[0], to[1] - from[1]);
    root.add(bowsprit);
  }

  // Sails: each a grid of points, so it can belly.
  const sails: SailMesh[] = shape.sails.map((s) => {
    const parts = s.kind === "studding" ? [s.points.slice(0, 4), s.points.slice(4)] : [s.points];
    const meshes = parts.map((pts) => {
      const g = sailGeometry(pts.length);
      const mesh = new THREE.Mesh(g, sailMat);
      root.add(mesh);
      return mesh;
    });
    let yard: THREE.Mesh | undefined;
    if (s.yard) {
      const g = new THREE.CylinderGeometry(0.1, 0.16, s.yard.length, 6);
      g.rotateX(Math.PI / 2); // along local z: square across
      yard = new THREE.Mesh(g, yardMat);
      yard.position.set(s.pivot!, s.yard.z, 0);
      root.add(yard);
    }
    return { shape: s, meshes, yard };
  });

  const levelOf = (section: string) => (section.endsWith("-topgallant") ? 2 : section.endsWith("-top") ? 1 : 0);
  return {
    root,
    shape,
    update(state) {
      const lost = new Set(state.lost);
      for (const sec of sections) {
        const gone = [...lost].some((id) => id.startsWith(`${sec.mast}-`) && levelOf(id) <= sec.level);
        sec.mesh.visible = !gone;
      }
      if (bowsprit) bowsprit.visible = !lost.has("bowsprit");
      for (const sm of sails) {
        const s = sm.shape, look = state.sails[s.id] ?? { shown: false, reef: 0, gear: false, flogging: false };
        const brace = state.braces[s.group] ?? (s.kind === "fore-aft" ? 0 : 90);
        const mastGone = sections.some((sec) => sec.mast === s.mast && !sec.mesh.visible && sec.level <= 1);
        if (sm.yard) {
          sm.yard.visible = !mastGone;
          sm.yard.rotation.y = -((brace - 90) * Math.PI) / 180;
          const furled = !look.shown && !look.gear;
          sm.yard.scale.set(furled ? 2.2 : 1, 1, furled ? 2.2 : 1);
        }
        const show = (look.shown || look.gear) && !mastGone;
        const parts = s.kind === "studding" ? [s.points.slice(0, 4), s.points.slice(4)] : [s.points];
        parts.forEach((pts, i) => {
          const mesh = sm.meshes[i]!;
          mesh.visible = show;
          if (!show) return;
          let p: P3[] = reefSail(pts, look.gear ? 4.5 : look.reef);
          p = s.kind === "fore-aft" ? swingForeAft(p, brace) : swingSquare(p, s.pivot ?? p[0]![0], brace);
          writeSail(mesh.geometry, p, state.windFrom, look.flogging ? state.time : null, s.id.length);
        });
      }
    },
    fade(air, toward) {
      const a = Math.max(0, Math.min(1, air));
      for (const { m, base } of materials) m.color.copy(base).lerp(toward, 1 - a);
    },
    dispose() {
      root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      for (const { m } of materials) m.dispose();
    },
  };
}

/** Grid points across each sail: so many along each side. */
const GRID = 6;

function sailGeometry(corners: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const n = (GRID + 1) * (GRID + 1);
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const idx: number[] = [];
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
    const a = i * (GRID + 1) + j, b = a + 1, c = a + GRID + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  g.setIndex(idx);
  g.userData.corners = corners;
  return g;
}

/**
 * The sail's points laid on its grid: a quadrilateral (head left, head right, foot right, foot
 * left) by bilinear blending, a triangle as one with two corners at the head. Then bellied away
 * from the wind, deepest in the middle, or shaking when it flogs.
 */
function writeSail(g: THREE.BufferGeometry, p: P3[], windFrom: number, shaking: number | null, seed: number): void {
  const quad: P3[] = p.length >= 4 ? p.slice(0, 4) : [p[1]!, p[1]!, p[2]!, p[0]!];
  const [a, b, c, d] = quad as [P3, P3, P3, P3];
  // The sail's plane normal (body axes), and the way the air flows over the deck.
  const e1 = sub(b, a), e2 = sub(d, a);
  let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
  if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-9) { const e3 = sub(c, a); nx = e3[1] * e2[2] - e3[2] * e2[1]; ny = e3[2] * e2[0] - e3[0] * e2[2]; nz = e3[0] * e2[1] - e3[1] * e2[0]; }
  const nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl; ny /= nl; nz /= nl;
  const flowX = -Math.cos((windFrom * Math.PI) / 180), flowY = -Math.sin((windFrom * Math.PI) / 180);
  const side = nx * flowX + ny * flowY >= 0 ? 1 : -1;
  const width = Math.max(Math.hypot(...sub(b, a)), Math.hypot(...sub(c, d)));
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i <= GRID; i++) {
    const v = i / GRID; // 0 at the head, 1 at the foot
    for (let j = 0; j <= GRID; j++) {
      const u = j / GRID;
      const x = (1 - v) * ((1 - u) * a[0] + u * b[0]) + v * ((1 - u) * d[0] + u * c[0]);
      const y = (1 - v) * ((1 - u) * a[1] + u * b[1]) + v * ((1 - u) * d[1] + u * c[1]);
      const z = (1 - v) * ((1 - u) * a[2] + u * b[2]) + v * ((1 - u) * d[2] + u * c[2]);
      const shape = 16 * u * (1 - u) * v * (1 - v) + 0.35 * 4 * u * (1 - u) * v;
      const depth = shaking === null ? side * 0.09 * width * shape : 0.05 * width * shape * Math.sin(shaking * 9 + u * 7 + v * 3 + seed);
      pos.setXYZ(i * (GRID + 1) + j, x + nx * depth, z + nz * depth, y + ny * depth);
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
}

const sub = (p: P3, q: P3): P3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
