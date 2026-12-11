/**
 * The marks on the sea drawn with care (docs/design/the-deck-drawn.md, model 9): a can buoy with its
 * hoops and staff, a nun buoy, a cask with its staff and flag, the target raft with its screen, a
 * mark boat lying to her grapnel with her crew, the hoy under her sail. Each floats: it rides up and
 * down on the waves and tilts with their slope.
 */
import * as THREE from "three";
import { Kit, box, post, boatHull, rod } from "./fittings.ts";
import { figure } from "./figures.ts";

export interface MarkModel {
  root: THREE.Group;
  fade(air: number, toward: THREE.Color): void;
  dispose(): void;
}

const lambert = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, fog: false, ...extra });

/** A sea object by its kind (`ObjectKind`), its height (m) as the game gives it. Local axes as a ship's: x forward, y up, z starboard. */
export function buildMarkModel(kind: string, height: number): MarkModel {
  const root = new THREE.Group();
  root.rotation.order = "YXZ";
  const mats: { m: THREE.MeshLambertMaterial; base: THREE.Color }[] = [];
  const mesh = (g: THREE.BufferGeometry, m: THREE.MeshLambertMaterial, x = 0, y = 0, z = 0) => {
    if (!mats.some((e) => e.m === m)) mats.push({ m, base: m.color.clone() });
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  };
  const flag = (w: number, h: number, colour: number, at: [number, number, number]) => {
    const g = new THREE.PlaneGeometry(w, h, 4, 1);
    g.translate(-w / 2, 0, 0);
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * w * Math.sin(p.getX(i) * 3));
    return mesh(g, lambert(colour, { side: THREE.DoubleSide, emissive: 0x220000 }), ...at);
  };
  switch (kind) {
    case "can": {
      // A can buoy: a cylinder of staves bound with iron hoops, a staff and a ball on it.
      const red = lambert(0xb3261e), iron = lambert(0x222222);
      const body = Math.max(0.8, height * 0.55);
      mesh(new THREE.CylinderGeometry(0.75, 0.62, body + 0.5, 16), red, 0, body / 2 - 0.25);
      for (const y of [0.1, body * 0.5, body - 0.15]) mesh(new THREE.TorusGeometry(0.73, 0.04, 6, 20).rotateX(Math.PI / 2), iron, 0, y);
      mesh(new THREE.CylinderGeometry(0.04, 0.05, height - body + 0.2, 5), iron, 0, body + (height - body) / 2);
      mesh(new THREE.SphereGeometry(0.22, 10, 8), red, 0, height);
      break;
    }
    case "nun": {
      // A nun buoy: two cones base to base, black and white in bands.
      const black = lambert(0x161616), white = lambert(0xe9e5da);
      mesh(new THREE.ConeGeometry(0.8, height * 0.55, 16), black, 0, height * 0.42);
      mesh(new THREE.ConeGeometry(0.8, 0.5, 16).rotateX(Math.PI), white, 0, -0.05);
      mesh(new THREE.CylinderGeometry(0.81, 0.81, 0.25, 16), white, 0, 0.3);
      break;
    }
    case "cask": {
      const wood = lambert(0x6b4a2b), iron = lambert(0x222222);
      const cask = new THREE.CylinderGeometry(0.33, 0.33, 0.85, 12);
      // A cask is fullest at its middle.
      const p = cask.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const k = 1 + 0.18 * (1 - (2 * p.getY(i) / 0.85) ** 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      cask.rotateZ(Math.PI / 2);
      mesh(cask, wood, 0, 0.15);
      for (const x of [-0.3, 0.3]) mesh(new THREE.TorusGeometry(0.35, 0.025, 5, 16).rotateY(Math.PI / 2), iron, x, 0.15);
      mesh(new THREE.CylinderGeometry(0.03, 0.035, height, 5), lambert(0x3a2c1c), 0, height / 2);
      flag(1.1, 0.8, 0xe8e0c8, [0, height - 0.5, 0]);
      break;
    }
    case "target-raft": {
      const kit = new Kit();
      for (const z of [-1.2, -0.4, 0.4, 1.2]) box(kit, "darkWood", 3.2, 0.7, 0.35, 0, z, 0);
      for (const z of [-1.4, 1.4]) post(kit, "darkWood", 0.07, 0, z, 0.3, height);
      for (const g of kit.merged().map(([, g]) => g)) mesh(g, lambert(0x4a3520));
      const screen = new THREE.PlaneGeometry(2.8, height - 0.9);
      screen.rotateY(Math.PI / 2);
      mesh(screen, lambert(0xe8e0c8, { side: THREE.DoubleSide }), 0, 0.6 + (height - 0.9) / 2, 0);
      mesh(new THREE.CircleGeometry(0.45, 16).rotateY(Math.PI / 2), lambert(0x111111, { side: THREE.DoubleSide }), 0.02, 0.6 + (height - 0.9) / 2, 0);
      break;
    }
    case "mark-boat": {
      // A boat lying to her grapnel with two men in her, and a staff with a red flag.
      const kit = new Kit();
      boatHull(kit, 5.5, 0, 0, -0.35, 0, "darkWood", "paleWood");
      const colours: Record<string, number> = { darkWood: 0x3b2a1b, paleWood: 0xa88d66 };
      for (const [stuff, g] of kit.merged()) mesh(g, lambert(colours[stuff] ?? 0x888888));
      const men = lambert(0xffffff, { vertexColors: true });
      for (const [x, id] of [[-1.2, "mark-a"], [0.9, "mark-b"]] as const) {
        const m = mesh(figure("hand", id), men, x, -0.15, 0);
        m.scale.setScalar(0.85);
        m.rotation.y = x > 0 ? Math.PI : 0;
      }
      mesh(new THREE.CylinderGeometry(0.04, 0.05, height, 5), lambert(0x3a2c1c), 1.9, height / 2);
      flag(1.4, 0.9, 0xd8372a, [1.9, height - 0.5, 0]);
      break;
    }
    case "hoy": {
      // A hoy: a bluff little vessel with one mast and a big gaff sail.
      const kit = new Kit();
      boatHull(kit, 14, 0, 0, -0.6, 0, "darkWood", "paleWood");
      box(kit, "paleWood", 9, 3.2, 0.12, -0.5, 0, 1.3);
      rod(kit, "wood", 0.16, [1, 0, 1], [1, 0, height]);
      const colours: Record<string, number> = { darkWood: 0x2f2a24, paleWood: 0x9c8462, wood: 0x8a6a42 };
      for (const [stuff, g] of kit.merged()) mesh(g, lambert(colours[stuff] ?? 0x888888));
      const sail = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, height * 0.72), new THREE.Vector2(-6.5, height * 0.82), new THREE.Vector2(-7, 0)]);
      mesh(new THREE.ShapeGeometry(sail), lambert(0xc9b58e, { side: THREE.DoubleSide }), 1, 2, 0);
      break;
    }
    default: mesh(new THREE.SphereGeometry(Math.max(0.5, height / 2), 10, 8), lambert(0x888888), 0, height / 2);
  }
  return {
    root,
    fade(air, toward) { for (const { m, base } of mats) m.color.copy(base).lerp(toward, 1 - Math.max(0, Math.min(1, air))); },
    dispose() { root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const { m } of mats) m.dispose(); },
  };
}

/** How a float lies on the sea: its height and its tilt (rad, about the scene's x and z) from the sea's height at four points round it. */
export function floatOn(height: (x: number, z: number) => number, x: number, z: number, size: number): { y: number; rx: number; rz: number } {
  const e = height(x + size, z), w = height(x - size, z), s = height(x, z + size), n = height(x, z - size);
  return { y: (e + w + s + n) / 4, rx: Math.atan2(s - n, 2 * size), rz: -Math.atan2(e - w, 2 * size) };
}
