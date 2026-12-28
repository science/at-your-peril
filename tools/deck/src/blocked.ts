/**
 * No study through our own ship (T117, the user's UAT, 2026-12-19). Rays from the eye to a few points on the vessel
 * in the middle of the glass: if every one strikes a part of our own ship nearer than she is, she is hidden and is
 * not studied. Only the parts tagged here block: the hull's sides and bulwarks, the masts with their tops, the yards,
 * the bowsprit and jib-boom (ship3d.ts tags them). The sails do not (T119: with the glass up they are see-through),
 * nor the rigging's lines, the flags, the people or the small fittings on deck. The page's alone: what the game's
 * officers and lookouts see (known.ts) is untouched.
 */
import * as THREE from "three";
import { STATIONS, stationKey } from "./stations.ts";

/** A part's words, or how to name it from where the ray strikes it (in the ship's own axes: x forward, y up). */
export type PartName = string | ((at: THREE.Vector3) => string);

const KEY = "blocksGlass", SCREEN = "screensMark";

/** Tag a part of our ship, and every mesh it holds, as standing in the glass's way. Returns it. */
export function blocks<O extends THREE.Object3D>(o: O, part: PartName): O {
  o.traverse((x) => { if (x instanceof THREE.Mesh) x.userData[KEY] = part; });
  return o;
}

/** Tag a thing that hides a mark on the land and stops no study (hidden.ts): a plain shape of it, which need not be drawn. */
export function screens(o: THREE.Mesh, part: string): THREE.Mesh { o.userData[SCREEN] = part; return o; }

/** The tagged meshes of a ship, with the ship whose axes name a part; and those that only screen a mark. */
export interface Blockers { root: THREE.Object3D; meshes: THREE.Mesh[]; screens: THREE.Mesh[] }

export function blockersOf(root: THREE.Object3D): Blockers {
  const meshes: THREE.Mesh[] = [], screens: THREE.Mesh[] = [];
  root.traverse((x) => { if (x instanceof THREE.Mesh) { if (x.userData[KEY] !== undefined) meshes.push(x); else if (x.userData[SCREEN] !== undefined) screens.push(x); } });
  return { root, meshes, screens };
}

/** Whether it is drawn: it and everything it hangs from shown (a mast carried away is hidden, guns run in, ...). */
function shown(o: THREE.Object3D | null): boolean {
  for (let x = o; x; x = x.parent) if (!x.visible) return false;
  return true;
}
/** The nearest of a ray's hits that is drawn: three.js's rays strike hidden things as well. */
export const firstShown = <H extends { object: THREE.Object3D }>(hits: readonly H[]): H | undefined => hits.find((h) => shown(h.object));

const ray = new WeakMap<Blockers, THREE.Raycaster>();

/** The part nearest the eye on the way to `to`, short of it, or null if the way is clear. */
function blockerOn(b: Blockers, eye: THREE.Vector3, to: THREE.Vector3): string | null {
  const dir = to.clone().sub(eye);
  const far = dir.length();
  if (far === 0) return null;
  let r = ray.get(b);
  if (!r) { r = new THREE.Raycaster(); ray.set(b, r); }
  r.set(eye, dir.normalize());
  r.near = 0;
  r.far = far;
  const hit = firstShown(r.intersectObjects(b.meshes, false));
  if (!hit) return null;
  const part = hit.object.userData[KEY] as PartName;
  return typeof part === "string" ? part : part(b.root.worldToLocal(hit.point.clone()));
}

/**
 * Hidden behind our own ship: the part in the way of the first ray, if every ray from the eye to her points is
 * blocked; null if any one is clear (she shows somewhere, and the glass makes her out).
 */
export function hiddenBehind(eye: THREE.Vector3, points: readonly THREE.Vector3[], b: Blockers): string | null {
  let first: string | null = null;
  for (const p of points) {
    const part = blockerOn(b, eye, p);
    if (part === null) return null;
    first ??= part;
  }
  return first;
}

/** The part in the way of each of these points, or null where the way to it is clear. */
export function stopped(eye: THREE.Vector3, points: readonly THREE.Vector3[], b: Blockers): (string | null)[] {
  return points.map((p) => {
    const part = blockerOn(b, eye, p);
    if (part !== null || !b.screens.length) return part;
    // The ray as blockerOn left it, on its way to this point.
    const hit = ray.get(b)!.intersectObjects(b.screens, false)[0];
    return hit ? (hit.object.userData[SCREEN] as string) : null;
  });
}

/** The line under the glass, once a hold: "(The foremast is in the way.)"; with the key to a place it can be seen from, where that is known. */
export function inTheWay(part: string, go: number | null = null): string {
  return `(The ${part} is in the way.${go === null ? "" : ` ${stationKey(go)}: ${STATIONS[go]}.`})`;
}
