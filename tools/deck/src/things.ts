/**
 * The things on the sea that are not ships: buoys, mark boats, the target raft, casks, the hoy;
 * shot in flight and where it falls; and the ghosts of things lost to sight.
 */
import * as THREE from "three";

export interface Fadeable { root: THREE.Object3D; fade(air: number, toward: THREE.Color): void; dispose(): void }

function fadeable(root: THREE.Object3D): Fadeable {
  const mats: { m: THREE.MeshLambertMaterial; base: THREE.Color }[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshLambertMaterial) mats.push({ m: o.material, base: o.material.color.clone() });
  });
  return {
    root,
    fade(air, toward) { for (const { m, base } of mats) m.color.copy(base).lerp(toward, 1 - Math.max(0, Math.min(1, air))); },
    dispose() { root.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); },
  };
}

const lambert = (color: number, side: THREE.Side = THREE.FrontSide) => new THREE.MeshLambertMaterial({ color, fog: false, side });

/** A sea object by its kind (`ObjectKind`), its height (m) as the game gives it. Local axes as a ship's: x forward, y up, z starboard. */
export function buildMark(kind: string, height: number): Fadeable {
  const g = new THREE.Group();
  g.rotation.order = "YXZ";
  const add = (geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, side?: THREE.Side) => {
    const m = new THREE.Mesh(geo, lambert(color, side));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  switch (kind) {
    case "can": add(new THREE.CylinderGeometry(0.7, 0.75, height + 0.4, 12), 0xb3261e, 0, height / 2 - 0.2); break;
    case "nun": add(new THREE.ConeGeometry(0.75, height + 0.4, 12), 0x161616, 0, height / 2 - 0.2); break;
    case "cask":
      add(new THREE.CylinderGeometry(0.35, 0.35, 0.8, 10), 0x6b4a2b, 0, 0.2);
      add(new THREE.CylinderGeometry(0.03, 0.03, height, 4), 0x3a2c1c, 0, height / 2);
      add(new THREE.PlaneGeometry(1.2, 1.2), 0xe8e0c8, 0, height - 0.7, 0, THREE.DoubleSide);
      break;
    case "target-raft":
      add(new THREE.BoxGeometry(3, 0.6, 3), 0x6b4a2b, 0, 0.2);
      add(new THREE.PlaneGeometry(3, height - 0.6), 0xe8e0c8, 0, 0.6 + (height - 0.6) / 2, 0, THREE.DoubleSide).rotation.y = Math.PI / 2;
      break;
    case "mark-boat":
      add(new THREE.BoxGeometry(5, 0.9, 1.8), 0x3d3328, 0, 0.3);
      add(new THREE.CylinderGeometry(0.05, 0.06, height, 4), 0x3a2c1c, 0, height / 2);
      add(new THREE.PlaneGeometry(1.4, 0.9), 0xd8372a, -0.7, height - 0.5, 0, THREE.DoubleSide);
      break;
    case "hoy": {
      add(new THREE.BoxGeometry(13, 2, 5), 0x2f2a24, 0, 0.7);
      add(new THREE.CylinderGeometry(0.15, 0.22, height, 6), 0x8a6a42, 1, height / 2);
      const sail = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, height * 0.8), new THREE.Vector2(-7, height * 0.6), new THREE.Vector2(-7, 0)]);
      add(new THREE.ShapeGeometry(sail), 0xe6dcc2, 1, 2, 0, THREE.DoubleSide);
      break;
    }
    default: add(new THREE.SphereGeometry(Math.max(0.5, height / 2), 10, 8), 0x888888, 0, height / 2);
  }
  return fadeable(g);
}

/** A ball in flight. */
export function buildShot(): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
}

/** A splash or a graze: a column of white water that falls as it ages. */
export function buildSplash(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xf4f7f8, transparent: true }));
  return m;
}

/** The splash's height and opacity at its age (s): up to 8 m within a second, gone in four. */
export function splashAt(age: number): { height: number; opacity: number } {
  const rise = Math.min(1, age / 0.8);
  return { height: 8 * rise * Math.max(0, 1 - Math.max(0, age - 1) / 3), opacity: Math.max(0, 1 - age / 4) };
}

/** A ghost: a faint outline of a sail where she was last seen, and her region shaded on the water. */
export function buildGhost(): { root: THREE.Group; outline: THREE.Mesh; region: THREE.Mesh } {
  const root = new THREE.Group();
  const shape = new THREE.Shape([new THREE.Vector2(-6, 0), new THREE.Vector2(6, 0), new THREE.Vector2(4.5, 24), new THREE.Vector2(-4.5, 24)]);
  const outline = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }));
  outline.position.y = 2;
  const region = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0xb2f2bb, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  region.rotation.x = -Math.PI / 2;
  root.add(outline, region);
  return { root, outline, region };
}

/**
 * An ensign: the French tricolour (blue, white, red from the hoist, as since 1794), or the British red
 * ensign with the union in the canton. `hoist` metres high, twice as long, its hoist on the staff.
 */
export function buildEnsign(nation: string, hoist: number): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 96; c.height = 48;
  const g = c.getContext("2d")!;
  if (nation === "french") {
    ["#1d2f7a", "#f4f1ea", "#c8102e"].forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 32, 0, 32, 48); });
  } else {
    g.fillStyle = "#c8102e"; g.fillRect(0, 0, 96, 48);
    g.fillStyle = "#1d2f7a"; g.fillRect(0, 0, 44, 24);
    g.strokeStyle = "#f4f1ea"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(44, 24); g.moveTo(44, 0); g.lineTo(0, 24); g.moveTo(22, 0); g.lineTo(22, 24); g.moveTo(0, 12); g.lineTo(44, 12); g.stroke();
    g.strokeStyle = "#c8102e"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(22, 0); g.lineTo(22, 24); g.moveTo(0, 12); g.lineTo(44, 12); g.stroke();
  }
  const geo = new THREE.PlaneGeometry(2 * hoist, hoist, 6, 1);
  geo.translate(-hoist, 0, 0); // the hoist at the staff, the fly streaming aft
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide, fog: false }));
  m.userData.nation = nation;
  return m;
}
