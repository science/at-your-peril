/**
 * A ship in the deck view, built from the shape the game sends (`src/ship/shape.ts`;
 * docs/design/the-deck-drawn.md, models 4 to 7): her hull with its tumblehome, the black side and the
 * yellow band along her ports, the planked decks, gangways, rails and hammock nettings; her guns at
 * their ports; the wheel, binnacle, capstan, gratings and boats; masts, tops and crosstrees; the
 * rigging; the sails of cloth, swung by their braces, reefed, furled, bellied by the wind or
 * flogging; her ensign and masthead pennant streaming to leeward.
 *
 * Local axes: x forward, y up, z to starboard (a body point (x, y, z) is (x, z, y) here).
 */
import { clewed } from "./fine/handing.ts";
import { fit as fitted, holeCloth } from "./fine/holes.ts";
import { leftStanding, stands, stumpOf } from "./fine/wreck.ts";
import * as THREE from "three";
import type { ShipShape, SailShape } from "../../../src/ship/shape.ts";
import { halfBreadthAt } from "../../../src/core/shapes.ts";
import { rags } from "./textures.ts";
import { clipOutline, reefSail, smoothOutline, swingForeAft, swingSquare, type P3 } from "./geometry.ts";
import { Kit, STUFF, binnacle, boatHull, boatSize, box, capstan, gun, hatch, lantern, post, rod, wheel, type Stuff } from "./fittings.ts";
import { levelsOf, mastAt, standingRigging, yardRigging, shroudsBy } from "./rigging.ts";
import { CLOTH_TILE, PLANK_TILE, grating, planks, sailcloth, sidePlanks } from "./textures.ts";
import { buildFlags, type Flags } from "./flags.ts";
import { buildHoists } from "./hoist.ts";
import type { HoistSeen } from "../../../src/present/captain-frame.ts";
import { INBOARD, slope } from "./fine/boatmen.ts";
import { peakOf, sparsOf } from "./fine/spars.ts";
import type { SailMaker } from "./fine/sails.ts";
import type { HullMaker } from "./fine/hull.ts";
import { HAMMOCKS, nettingAt, sheerAt } from "./rail.ts";
import { blocks, screens } from "./blocked.ts";
import { CLEAR_TO, WHOLE_FROM } from "./sail-fade.ts";
import { boatGunsKit } from "./boat-guns3d.ts";
import { oarPoses, splashOf, type Sides } from "./oars.ts";

/** How each sail stands, as the page knows it. */
export interface SailLook {
  shown: boolean;
  reef: number;
  /** Clewed up in its gear: a fold under its yard. */
  gear: boolean;
  flogging: boolean;
  /** Split: hanging from its yard in rags (geometry.ts, `sailLook`). */
  torn?: boolean;
}

export interface RigState {
  /** Brace angle by trim group (deg). */
  braces: Partial<Record<string, number>>;
  sails: Record<string, SailLook>;
  /** Sections carried away (ids as the class names them: "fore-top", "bowsprit"). */
  lost: string[];
  /** The wind over her deck: from (deg off the bow, + starboard); and its speed (m/s), for the flags. */
  windFrom: number;
  windSpeed?: number;
  /** Seconds, for the canvas's shaking and the flags. */
  time: number;
  /** The helm (deg, + turns her to starboard): the wheel turns with it. */
  rudder?: number;
  /** Her guns run out on each side. */
  gunsOut?: { larboard: boolean; starboard: boolean };
  /** Her guns standing at a chase port, by gun id, and whether each is run out there (T17). Absent: every gun at its broadside port. */
  chase?: Record<string, { port: "bow" | "stern"; out: boolean }>;
  /** Her boats that are off her deck, by id: not drawn on the booms (the user, 2026-12-31: all three towed, "and there's still a boat rendered on board"). */
  boatsOut?: string[];
  /** The colours she shows (a nation), or none; and the nation whose pennant she wears, if it is known. */
  colours?: string | null;
  pennant?: string | null;
  /** The signals she has flying (hoist.ts), and the side of her that is nearer the eye (+1 starboard), where they are hoisted. */
  hoists?: readonly HoistSeen[];
  near?: 1 | -1;
}

export interface ShipModel {
  root: THREE.Group;
  shape: ShipShape;
  update(state: RigState): void;
  /** Her ensign and pennant, to be hidden from her own captain's glass (main.ts). */
  flagsRoot: THREE.Group;
  /** Her gaff and boom (the new view's), hidden from her own captain's glass likewise: he would stoop under the boom. */
  sparsRoot: THREE.Group;
  /** The sails' own pale glow, as a share of the day's (night.ts, `sailGlow`). */
  glow(share: number): void;
  /** Fade toward the colour of the air: 1 plain, 0 gone (the frame's `air`). */
  fade(air: number, toward: THREE.Color): void;
  /** Leave off the fine work (ratlines, running rigging, small fittings) beyond a few cables (m from the eye). */
  detail(distance: number): void;
  /**
   * A boat's oars (T167, oars.ts): out and sweeping while she is pulled, out and still lying on her oars, in while she
   * sails; her mast is stepped only while she sails. Returns how many oars are drawn.
   */
  oars(going: "sail" | "oars" | "lying", count: number, time: number, sides?: Sides): number;
  /** The guns in a boat of ours (boat-guns3d.ts, T292): built when they are first there, and taken away with them. */
  boatGuns(guns: { carronade?: true; swivels?: number } | undefined): void;
  /** Shot holes in her side (holes.ts): each drawn outside and in, where it struck. */
  holes(list: readonly { x: number; side: 1 | -1; z: number; scar?: true }[]): void;
  /** Each gun that may go to a chase port, as drawn: at its broadside port or the chase port, in or out, and which way it points (body x, y). */
  chaseDrawn(): { gun: string; at: "broadside" | "bow" | "stern"; out: boolean; points: [number, number] }[];
  /**
   * Our sails drawn thin inside a circle of the picture (T119, sail-fade.ts): its middle and radius in the drawing
   * buffer's pixels and their opacity there; null for whole.
   */
  seeThrough(hole: { x: number; y: number; r: number; opacity: number; below?: number } | null, /** With `below`: which way is up to the camera, and the tangent of half its field. */ up?: THREE.Vector3, tan?: number): void;
  /** Whether a ray (in the scene) strikes one of her sails as drawn now (T119). */
  sailHit(ray: THREE.Raycaster): boolean;
  /** The sail the eye meets first on its way to each point (scene), by its id; null where none is in the way. */
  sailsTo(eye: THREE.Vector3, points: readonly THREE.Vector3[]): (string | null)[];
  /** Her sails' cloth, each with its id (the new view's shot holes in it, fine/harm.ts). */
  canvas(): { id: string; mesh: THREE.Mesh }[];
  dispose(): void;
}

const COLORS = {
  hull: 0x1c1b19, band: 0xc9a14a, copper: 0x7d5a3c, inside: 0x8c3b26, deck: 0xffffff, mast: 0x86653f, yard: 0x2e2419,
  sail: 0xffffff, standing: 0x1a140f, running: 0x75644a, furl: 0xe2dac6, port: 0x0b0a09,
};

interface SailMesh { shape: SailShape; meshes: THREE.Mesh[]; yard?: THREE.Mesh; furl?: THREE.Mesh; /** The new view's gaff, boom or lug yard (fine/spars.ts). */ spars: THREE.Mesh[] }

export interface BuildOptions {
  /** Our own ship: her sails and spars cast shadows on her deck. */
  own?: boolean;
  /** The new view's sails and flags (docs/design/the-naval-view.md); without it, the page's own. */
  sails?: SailMaker;
  /** The new view's hull, rail and guns; without it, the page's own. */
  hull?: HullMaker;
}

export function buildShip(shape: ShipShape, o: BuildOptions = {}): ShipModel {
  const root = new THREE.Group();
  root.rotation.order = "YXZ";
  const materials: { m: THREE.Material & { color: THREE.Color }; base: THREE.Color }[] = [];
  const keep = <M extends THREE.Material & { color: THREE.Color }>(m: M): M => { materials.push({ m, base: m.color.clone() }); return m; };
  const lambert = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) => keep(new THREE.MeshLambertMaterial({ color, fog: false, ...extra }));
  const stuffMats = new Map<Stuff, THREE.MeshLambertMaterial>();
  const stuffMat = (s: Stuff) => {
    let m = stuffMats.get(s);
    if (!m) {
      m = s === "grating" ? lambert(STUFF[s], { map: grating() })
        : s === "glass" ? lambert(STUFF[s], { emissive: 0x3a2a10 })
        : lambert(STUFF[s]);
      stuffMats.set(s, m);
    }
    return m;
  };
  const shadows = (mesh: THREE.Object3D, cast: boolean, receive: boolean) => {
    if (!o.own) return mesh;
    mesh.traverse((x) => { if (x instanceof THREE.Mesh) { x.castShadow = cast; x.receiveShadow = receive; } });
    return mesh;
  };
  const addKit = (kit: Kit, parent: THREE.Object3D = root, cast = true) => {
    const meshes: THREE.Mesh[] = [];
    for (const [stuff, g] of kit.merged()) {
      const mesh = new THREE.Mesh(g, stuffMat(stuff));
      shadows(mesh, cast, true);
      parent.add(mesh);
      meshes.push(mesh);
    }
    return meshes;
  };

  const h = shape.hull;
  const outline = smoothOutline(h.outline, 14);
  const fine = new THREE.Group(); // what is left off a far ship
  root.add(fine);

  const stowed: Stowed[] = [];
  if (h.open) buildBoat(shape, root, addKit, o.hull);
  else buildHull(shape, outline, root, fine, { lambert, addKit, shadows, maker: o.hull, own: o.own ?? false, stowed });

  // Masts in sections, so a section carried away can be taken out.
  const mastMat = lambert(COLORS.mast);
  const sections: { mast: string; level: number; mesh: THREE.Mesh }[] = [];
  // The caps, tops and crosstrees: one kit for a ship in sight, one a mast for our own, kept with its mast as one
  // part in the glass's way (blocked.ts, T117).
  const shared = new Kit();
  // In the new view, what stands on a mast's upper sections, apart, so that it goes with them (fine/wreck.ts).
  const aloft: { at: P3; meshes: THREE.Mesh[] }[] = [];
  for (const m of shape.masts) {
    const spars = o.own ? new Kit() : shared, upper = o.own && o.hull ? new Kit() : spars;
    let from = h.open ? 0.2 : h.deck - 0.2;
    const L = levelsOf(shape, m);
    m.tops.forEach((top, level) => {
      const r = m.radius * (1 - 0.28 * level);
      const len = top - from;
      const g = new THREE.CylinderGeometry(r * 0.78, r, len, o.hull ? 24 : 10);
      const mesh = new THREE.Mesh(g, mastMat);
      const mid = from + len / 2;
      mesh.position.set(mastAt(shape, m, mid), mid, 0);
      mesh.rotation.z = (m.rake * Math.PI) / 180; // raked aft: the head toward −x
      shadows(mesh, true, false);
      root.add(blocks(mesh, mastWord(shape, m.id)));
      sections.push({ mast: m.id, level, mesh });
      const bands = level === 0 && !h.open ? o.hull?.woolding(r, r * 0.78, len) : null;
      if (bands) mesh.add(shadows(new THREE.Mesh(bands, stuffMat("rope")), false, true));
      // The cap at the head of each section but the last.
      if (level < m.tops.length - 1) {
        const cap = new THREE.BoxGeometry(r * 4.2, 0.35, r * 2.4);
        (level > 0 ? upper : spars).add("darkWood", cap, mastAt(shape, m, top) - r * 0.9, 0, top - 0.2);
      }
      from = level === 0 ? (L.top ?? top - 0.12 * len) : (L.crosstrees ?? top - 0.1 * len);
    });
    if (L.top !== null) {
      // The top: a platform on its trestletrees, its rim rounded forward; and the crosstrees above.
      const tx = mastAt(shape, m, L.top);
      const plat = new THREE.CylinderGeometry(L.topHalf, L.topHalf, 0.14, 16, 1, false, 0, Math.PI);
      plat.rotateY(Math.PI / 2);
      plat.scale(0.75, 1, 1);
      spars.add("darkWood", plat, tx - 0.3 * L.topHalf, 0, L.top);
      box(spars, "darkWood", 0.55 * L.topHalf, 2 * L.topHalf, 0.14, tx - 0.55 * L.topHalf, 0, L.top - 0.07);
      const cx = mastAt(shape, m, L.crosstrees!);
      for (const dx of [-0.5, 0.35]) box(upper, "darkWood", 0.12, 2 * L.crossHalf, 0.12, cx + dx, 0, L.crosstrees!);
      for (const dy of [-0.3, 0.3]) box(upper, "darkWood", 1.4, 0.12, 0.14, cx - 0.1, dy, L.crosstrees!);
    }
    if (o.own) for (const mesh of addKit(spars)) blocks(mesh, mastWord(shape, m.id));
    if (upper !== spars && L.crosstrees !== null) { const meshes = addKit(upper); for (const mesh of meshes) blocks(mesh, mastWord(shape, m.id)); aloft.push({ at: [mastAt(shape, m, L.crosstrees), 0, L.crosstrees], meshes }); }
  }
  let bowsprit: THREE.Mesh | null = null;
  if (shape.bowsprit) {
    const { from, to } = shape.bowsprit;
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const g = new THREE.CylinderGeometry(0.12, Math.max(0.15, len / 60), len, o.hull ? 20 : 8);
    bowsprit = new THREE.Mesh(g, mastMat);
    bowsprit.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0);
    bowsprit.rotation.z = -Math.atan2(to[0] - from[0], to[1] - from[1]);
    // Its outer half is the jib-boom, to the captain looking for what is in his way (T117).
    const cap = (from[0] + to[0]) / 2;
    root.add(blocks(bowsprit, (at) => (at.x > cap ? "jib-boom" : "bowsprit")));
  }
  if (!o.own) addKit(shared);

  // The standing rigging, and the ratlines on a ship near enough to show them.
  const rig = standingRigging(shape);
  const standingMat = keep(new THREE.LineBasicMaterial({ color: COLORS.standing, fog: false, transparent: true, opacity: 0.9 }));
  const runningMat = keep(new THREE.LineBasicMaterial({ color: COLORS.running, fog: false, transparent: true, opacity: 0.85 }));
  const lines = (pts: P3[], mat: THREE.LineBasicMaterial) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap(([x, y, z]) => [x, z, y]), 3));
    const l = new THREE.LineSegments(g, mat);
    l.frustumCulled = false;
    return l;
  };
  const standing = rig.lines.length ? lines(rig.lines, standingMat) : null;
  if (standing) root.add(standing);
  const ratlines = rig.ratlines.length ? lines(rig.ratlines, standingMat) : null;
  if (ratlines) fine.add(ratlines);
  // In the new view the rigging of a mast shot away goes with it.
  let gone = "";
  const takeDown = (lost: readonly string[]) => {
    if (!o.hull || lost.join() === gone) return;
    gone = lost.join();
    for (const [l, all] of [[standing, rig.lines], [ratlines, rig.ratlines]] as const) {
      if (!l) continue;
      const at = l.geometry.getAttribute("position") as THREE.BufferAttribute, left = leftStanding(shape, all, lost);
      for (let i = 0; i < at.count; i++) { const p = left[i]; if (p) at.setXYZ(i, p[0], p[2], p[1]); else at.setXYZ(i, 0, -4 - 0.001 * (i % 2), 0); }
      at.needsUpdate = true;
    }
    for (const x of aloft) for (const m of x.meshes) m.visible = stands(shape, lost, x.at);
  };

  // Sails: each a grid of points, so it can belly; cloth on it.
  const cloth = sailcloth();
  const sailMat = keep(new THREE.MeshLambertMaterial({ color: COLORS.sail, map: cloth, side: THREE.DoubleSide, fog: false, emissive: 0x3a362c }));
  // A split sail: the same cloth torn into strips and holes.
  const tornMat = keep(new THREE.MeshLambertMaterial({ color: COLORS.sail, map: cloth, alphaMap: rags(), alphaTest: 0.5, side: THREE.DoubleSide, fog: false, emissive: 0x3a362c }));
  // The hole her own captain sees through (T119): x, y and radius in the drawing buffer's pixels, and the sails'
  // opacity inside it, the edge softened over the outer twelfth. Radius 0 draws them whole.
  const hole = { value: new THREE.Vector4(0, 0, 0, 1) };
  // For an eye aloft: up in the camera's axes and the tangent of half its field (0, none of this), and how opaque they are well below the horizon.
  const level = { value: new THREE.Vector4(0, 1, 0, 0) }, below = { value: 1 };
  for (const m of [sailMat, tornMat]) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHole = hole; sh.uniforms.uLevel = level; sh.uniforms.uBelow = below;
      sh.fragmentShader = `uniform vec4 uHole, uLevel; uniform float uBelow;\n${sh.fragmentShader}`.replace("#include <dithering_fragment>", `#include <dithering_fragment>
  float seen_ = uHole.w;
  if (uLevel.w > 0.0) { float e_ = dot(normalize(vec3((gl_FragCoord.xy - uHole.xy) / uHole.y * uLevel.w, -1.0)), uLevel.xyz); seen_ = mix(uBelow, uHole.w, smoothstep(${Math.sin((WHOLE_FROM * Math.PI) / 180).toFixed(3)}, ${Math.sin((CLEAR_TO * Math.PI) / 180).toFixed(3)}, e_)); }
  if (uHole.z > 0.0) gl_FragColor.a *= mix(1.0, seen_, 1.0 - smoothstep(uHole.z * 0.92, uHole.z, distance(gl_FragCoord.xy, uHole.xy)));`);
    };
  }
  // In the new view a sail with a hole hides what is beyond it all round the hole, whatever is drawn after it: other ships' ropes come first
  // and the smoke last, so once the sails are laid their depth is written, but for the hole.
  let veils: THREE.Mesh[] | null = null;
  const veil = (on: boolean): void => {
    if (on && !veils) {
      const m = new THREE.ShaderMaterial({ uniforms: { uHole: hole }, side: THREE.DoubleSide, colorWrite: false, transparent: true,
        vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform vec4 uHole; void main() { if (distance(gl_FragCoord.xy, uHole.xy) < uHole.z) discard; gl_FragColor = vec4(1.0); }" });
      veils = sails.flatMap((s) => s.meshes.map((mesh) => { const v = new THREE.Mesh(mesh.geometry, m); v.frustumCulled = false; v.renderOrder = 1.7; mesh.add(v); return v; }));
    }
    for (const v of veils ?? []) v.visible = on;
    for (const s of sails) for (const mesh of s.meshes) mesh.renderOrder = on ? 1.6 : 0;
  };
  const yardMat = lambert(COLORS.yard);
  const furlMat = lambert(COLORS.furl);
  const sparsRoot = new THREE.Group(); root.add(sparsRoot);
  const sails: SailMesh[] = shape.sails.map((s) => {
    const parts = s.kind === "studding" ? [s.points.slice(0, 4), s.points.slice(4)] : [s.points];
    const meshes = parts.map((pts) => {
      const g = o.sails ? o.sails.geometry(s.kind, s.id, pts) : sailGeometry(pts);
      if (o.sails && s.kind !== "studding") g.userData.bears = shroudsBy(shape, s.mast);
      const mesh = new THREE.Mesh(g, sailMat);
      shadows(mesh, true, false);
      root.add(mesh);
      return mesh;
    });
    let yard: THREE.Mesh | undefined, furl: THREE.Mesh | undefined;
    if (s.yard) {
      const r = Math.max(0.08, Math.min(0.24, s.yard.length / 90));
      yard = new THREE.Mesh(yardGeometry(s.yard.length, r, o.hull ? 18 : 8), yardMat);
      yard.position.set(s.pivot!, s.yard.z, 0);
      shadows(yard, true, false);
      root.add(yard);
      // The sail furled on its yard: a roll of canvas along its top.
      const fg = o.hull ? o.hull.furl(s.yard.length, r) : new THREE.CylinderGeometry(r * 2.2, r * 2.2, s.yard.length * 0.86, 8);
      if (!o.hull) { fg.rotateX(Math.PI / 2); fg.translate(0, r * 1.2, 0); }
      furl = new THREE.Mesh(fg, furlMat);
      yard.add(furl);
      blocks(yard, yardWord(shape, s));
    }
    // The new view gives a gaff sail its gaff and boom, and a lug its yard: a length of one, stretched to the sail's corners as it swings.
    const spars = o.sails && s.kind === "fore-aft" ? sparsOf(s.id, s.points).map((sp) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(sp.r * 0.7, sp.r, 1, 14), mastMat);
      shadows(mesh, true, false);
      sparsRoot.add(mesh);
      return mesh;
    }) : [];
    return { shape: s, meshes, yard, furl, spars };
  });

  // The running rigging: rewritten as the yards swing.
  const MAX_RUNNING = 2 * 16 * sails.length + 16;
  const runningGeo = new THREE.BufferGeometry();
  runningGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(MAX_RUNNING * 3), 3));
  runningGeo.setDrawRange(0, 0);
  const running = new THREE.LineSegments(runningGeo, runningMat);
  running.frustumCulled = false;
  fine.add(running);

  // The guns, run in and run out, on each side: shown as the frame says. While no gun stands at a chase
  // port (T17) each side is drawn whole; once one does, each side is drawn without its chase guns, and
  // each chase gun on its own, at its broadside port or at the chase port, in or out. So a ship with none
  // shifted draws no more than before.
  const gunGroups: Record<string, THREE.Group> = {};
  const chaseIds = new Set((shape.chase ?? []).map((c) => c.gun));
  const chaseGroups: Record<string, { broad: THREE.Group[]; port: THREE.Group[]; side: "larboard" | "starboard"; at: "bow" | "stern" }> = {};
  if (shape.guns.length) {
    for (const side of ["larboard", "starboard"] as const) for (const out of [false, true]) for (const whole of chaseIds.size ? [true, false] : [true]) {
      const kit = new Kit();
      for (const g of shape.guns.filter((x) => x.side === side && (whole || !chaseIds.has(x.id)))) (o.hull?.gun ?? gun)(kit, g, out);
      const grp = new THREE.Group();
      addKit(kit, grp);
      grp.visible = whole && !out;
      fine.add(grp);
      gunGroups[`${side}:${out}:${whole}`] = grp;
    }
    for (const c of shape.chase ?? []) {
      const g = shape.guns.find((x) => x.id === c.gun);
      if (!g) continue;
      const make = (atPort: boolean, out: boolean) => {
        const kit = new Kit();
        // At the chase port: built as a starboard gun at the origin, then turned to point fore or aft.
        (o.hull?.gun ?? gun)(kit, atPort ? { ...g, x: 0, y: 0 } : g, out);
        const grp = new THREE.Group();
        addKit(kit, grp);
        if (atPort) { grp.rotation.y = c.port === "bow" ? Math.PI / 2 : -Math.PI / 2; grp.position.set(c.x, 0, c.y); }
        grp.visible = false;
        fine.add(grp);
        return grp;
      };
      chaseGroups[c.gun] = { broad: [make(false, false), make(false, true)], port: [make(true, false), make(true, true)], side: g.side, at: c.port };
    }
  }

  // The wheel, turning with the helm.
  let wheels: THREE.Group | null = null;
  if (!h.open) {
    const at = wheelPlace(shape);
    const w = wheel(Math.min(0.85, 0.09 * h.beam + 0.1));
    const grp = new THREE.Group();
    addKit(w.fixed, grp);
    for (const x of w.wheels.children) if (x instanceof THREE.Group) for (const c of x.children) if (c instanceof THREE.Mesh) { const m = c.material as THREE.MeshLambertMaterial; materials.push({ m, base: m.color.clone() }); }
    for (const c of w.wheels.children) if (c instanceof THREE.Mesh) { const m = c.material as THREE.MeshLambertMaterial; materials.push({ m, base: m.color.clone() }); }
    grp.add(w.wheels);
    shadows(grp, true, true);
    grp.position.set(at.x, at.z, 0);
    fine.add(grp);
    wheels = w.wheels;
  }

  const flags: Flags = buildFlags(shape, keep, o.sails ? 4 : 1);
  root.add(flags.root);
  const hoists = buildHoists(shape, keep);
  flags.root.add(hoists.root);

  const levelOf = (section: string) => (section.endsWith("-topgallant") ? 2 : section.endsWith("-top") ? 1 : 0);
  const runningPts: P3[] = [];
  let boatGunsKey = "false:0";
  const boatGuns = new THREE.Group();
  // A boat's oars (T167): made when first out, each a loom and blade turned about its rowlock; and whether her mast is stepped.
  let oarGroup: THREE.Group | null = null, stepped = true;
  const oarLength = 0.62 * h.lwl, oarMat = lambert(COLORS.mast), splashMat = lambert(0xa9b6bb);
  const oarMesh = () => {
    const loom = new THREE.CylinderGeometry(0.028, 0.035, oarLength, 6);
    loom.rotateX(Math.PI / 2);
    const over = o.hull ? 0.5 - INBOARD : 0.2;
    loom.translate(0, 0, oarLength * over); // a fifth inboard of the rowlock, the rest outboard
    const blade = new THREE.BoxGeometry(0.02, 0.14, oarLength * 0.22);
    blade.translate(0, 0, oarLength * (over + 0.39));
    const g = new THREE.Group();
    // The water broken at the blade (T221): by night it is what shows first of a boat pulling.
    const splash = new THREE.SphereGeometry(1, 8, 6); splash.scale(0.24, 0.035, 0.2);
    const broken = new THREE.Mesh(splash, splashMat); broken.position.z = oarLength * (over + 0.45);
    g.add(new THREE.Mesh(loom, oarMat), new THREE.Mesh(blade, oarMat), broken);
    return g;
  };
  const drawOars = (going: "sail" | "oars" | "lying", count: number, time: number, sides?: Sides): number => {
    stepped = going === "sail";
    const poses = oarPoses(count, h.lwl, going, time, sides);
    if (!poses.length) { if (oarGroup) oarGroup.visible = false; return 0; }
    if (!oarGroup || oarGroup.children.length !== poses.length) {
      if (oarGroup) { root.remove(oarGroup); oarGroup.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }); }
      oarGroup = new THREE.Group();
      for (let i = 0; i < poses.length; i++) oarGroup.add(oarMesh());
      root.add(oarGroup);
    }
    oarGroup.visible = true;
    const fineOars = !!o.hull, out = oarLength * 0.8, z0 = new THREE.Vector3(0, 0, 1);
    poses.forEach((p, i) => {
      const o = oarGroup!.children[i]!, half = halfBreadthAt(h.outline, p.x), sw = (p.swing * Math.PI) / 180;
      // The blade at the water on the pull, lifted a little on the recovery.
      const drop = fineOars ? slope(h.rail, h.lwl, p.dip) : Math.min(0.95, (h.rail + 0.05 - 0.2 * Math.min(0, p.dip)) / out);
      const dir = new THREE.Vector3(-Math.sin(sw), -drop, p.side * Math.cos(sw)).normalize();
      o.position.set(p.x, h.rail, p.side * half);
      o.quaternion.setFromUnitVectors(z0, dir);
      const broken = o.children[2]!, much = splashOf(p); broken.visible = much > 0.05; broken.scale.setScalar(Math.max(0.05, much));
    });
    return poses.length;
  };
  const chaseDrawn = () => Object.entries(chaseGroups).map(([gun, cg]) => {
    const there = cg.port[0]!.visible || cg.port[1]!.visible;
    const out = there ? cg.port[1]!.visible : cg.broad[1]!.visible || gunGroups[`${cg.side}:true:true`]!.visible;
    const g = shape.guns.find((x) => x.id === gun)!;
    // At a chase port it is built as a starboard gun (its muzzle to body +y, the scene's +z) and its group turned.
    const v = new THREE.Vector3(0, 0, 1).applyQuaternion(cg.port[0]!.quaternion);
    const points: [number, number] = there ? [Math.round(v.x), Math.round(v.z)] : [0, g.side === "starboard" ? 1 : -1];
    return { gun, at: there ? cg.at : "broadside" as const, out, points };
  });
  // Shot holes (T17): one mesh of instances, two faces a hole, the outside and the inside of her side.
  const HOLES = 60;
  const holeMat = new THREE.MeshLambertMaterial({ map: o.hull ? holeCloth() : holeMap(), alphaTest: 0.5, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  materials.push({ m: holeMat, base: holeMat.color.clone() });
  const holeMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.42), holeMat, HOLES * 2);
  holeMesh.count = 0;
  holeMesh.visible = false;
  holeMesh.frustumCulled = false;
  root.add(holeMesh);
  // A ball that glanced off (T163): a pale scrape along her side, outside only.
  const scarMat = new THREE.MeshLambertMaterial({ map: scarMap(), alphaTest: 0.4, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  materials.push({ m: scarMat, base: scarMat.color.clone() });
  const scarMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 0.3), scarMat, HOLES);
  scarMesh.count = 0;
  scarMesh.visible = false;
  scarMesh.frustumCulled = false;
  root.add(scarMesh);
  let holesShown = -1;
  const form = hullForm(h);
  const holes = (list: readonly { x: number; side: 1 | -1; z: number; scar?: true }[]) => {
    if (list.length === holesShown) return;
    holesShown = list.length;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), tilt = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    let n = 0, scars = 0;
    for (const hole of list.slice(0, HOLES)) {
      const x = Math.max(-h.lwl / 2 + 0.5, Math.min(h.lwl / 2 - 0.5, hole.x));
      const z = Math.max(0.25, Math.min(form.top + form.sheer(x) - 0.2, hole.z));
      const half = halfBreadthAt(h.outline, x) * form.tumble(z);
      if (hole.scar) {
        q.setFromAxisAngle(up, hole.side > 0 ? 0 : Math.PI);
        m.compose(new THREE.Vector3(x + form.rake(x, z), z, hole.side * (half + 0.03)), q, one);
        scarMesh.setMatrixAt(scars++, m);
        continue;
      }
      for (const face of [1, -1] as const) {
        // The plane faces the scene's +z (her starboard): turned for the larboard side, and again for the inside.
        q.setFromAxisAngle(up, hole.side * face > 0 ? 0 : Math.PI);
        m.compose(new THREE.Vector3(x + form.rake(x, z), z, hole.side * (half + face * 0.03)), o.hull ? q.multiply(tilt.setFromAxisAngle(new THREE.Vector3(0, 0, 1), fitted(hole, face).tilt + Math.PI * fitted(hole, face).turn)) : q, o.hull ? new THREE.Vector3(fitted(hole, face).wide, fitted(hole, face).high, 1) : one);
        holeMesh.setMatrixAt(n++, m);
      }
    }
    holeMesh.count = n;
    holeMesh.visible = n > 0;
    holeMesh.instanceMatrix.needsUpdate = true;
    scarMesh.count = scars;
    scarMesh.visible = scars > 0;
    scarMesh.instanceMatrix.needsUpdate = true;
  };
  return {
    root,
    chaseDrawn,
    holes,
    canvas: () => sails.flatMap((s) => s.meshes.map((mesh, k) => ({ id: `${s.shape.id}${k || ""}`, mesh }))),
    flagsRoot: flags.root,
    sparsRoot,
    shape,
    update(state) {
      showStowed(stowed, state.boatsOut);
      const lost = new Set(state.lost);
      takeDown(state.lost);
      for (const sec of sections) {
        const gone = [...lost].some((id) => id.startsWith(`${sec.mast}-`) && levelOf(id) <= sec.level);
        sec.mesh.visible = !gone && stepped;
      }
      if (bowsprit) bowsprit.visible = !lost.has("bowsprit");
      runningPts.length = 0;
      let peak: P3 | null = null; // of the gaff, if one stands
      for (const sm of sails) {
        const s = sm.shape, look = state.sails[s.id] ?? { shown: false, reef: 0, gear: false, flogging: false };
        const brace = state.braces[s.group] ?? (s.kind === "fore-aft" ? 0 : 90);
        const mastGone = o.hull && s.yard ? s.yard.z > stumpOf(shape, s.mast, state.lost) : sections.some((sec) => sec.mast === s.mast && !sec.mesh.visible && sec.level <= 1);
        if (sm.yard) {
          sm.yard.visible = !mastGone;
          sm.yard.rotation.y = -((brace - 90) * Math.PI) / 180;
          sm.furl!.visible = !look.shown && !look.gear;
          if (!mastGone && s.yard) {
            const c = Math.cos((brace * Math.PI) / 180), sn = Math.sin((brace * Math.PI) / 180), half = s.yard.length / 2;
            const piv = s.pivot!;
            const arms: [P3, P3] = [[piv - half * c, -half * sn, s.yard.z], [piv + half * c, half * sn, s.yard.z]];
            const mast = shape.masts.find((m) => m.id === s.mast);
            const liftZ = mast ? Math.min(mast.tops.at(-1)!, s.yard.z + 2.5) : s.yard.z + 2.5;
            runningPts.push(...yardRigging(shape, s.mast, [piv, 0, s.yard.z], arms, [mast ? mastAt(shape, mast, liftZ) : piv, 0, liftZ]));
          }
        }
        const show = (look.shown || look.gear || !!look.torn) && !mastGone;
        if (s.kind === "fore-aft" && !mastGone) peak = peakOf(s.id, swingForeAft(s.points, brace)) ?? peak;
        if (sm.spars.length) sparsOf(s.id, swingForeAft(s.points, brace)).forEach((sp, i) => {
          // A lug's yard comes down with its sail; a gaff and boom stand.
          const mesh = sm.spars[i]!; mesh.visible = !mastGone && (show || sm.spars.length > 1);
          const a = new THREE.Vector3(sp.from[0], sp.from[2], sp.from[1]), b = new THREE.Vector3(sp.to[0], sp.to[2], sp.to[1]), d = b.clone().sub(a);
          mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.scale.set(1, d.length(), 1); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        });
        const sprit = shape.bowsprit, steeve = sprit && s.mast === "bowsprit" ? (sprit.to[1] - sprit.from[1]) / (sprit.to[0] - sprit.from[0]) : undefined;
        const parts = s.kind === "studding" ? [s.points.slice(0, 4), s.points.slice(4)] : [s.points];
        parts.forEach((pts, i) => {
          const mesh = sm.meshes[i]!;
          mesh.visible = show;
          if (!show) return;
          mesh.material = look.torn ? tornMat : sailMat;
          // Rags hang half the sail's height from the yard.
          let p: P3[] = o.sails && look.gear && !look.torn ? clewed(pts, s.kind, steeve) : reefSail(pts, look.torn ? 3 : look.gear ? 4.5 : look.reef);
          p = s.kind === "fore-aft" ? (o.sails && look.gear && pts.length < 4 ? p : swingForeAft(p, brace)) : swingSquare(p, s.pivot ?? p[0]![0], brace);
          if (o.sails) o.sails.write(mesh.geometry, p, state.windFrom, !!look.flogging, state.time, s.id.length);
          else writeSail(mesh.geometry, p, state.windFrom, look.flogging ? state.time : null, s.id.length);
          // A course's sheets to the side abaft its mast, when it is set.
          if (s.kind === "square" && look.shown && !look.gear && s.yard && s.yard.z < (levelsOf(shape, shape.masts.find((m) => m.id === s.mast)!).top ?? 0) && p.length >= 4) {
            for (const [k, side] of [[2, 1], [3, -1]] as const) {
              const clew = p[k]!, x = clew[0] - 5;
              runningPts.push(clew, [x, side * (halfBreadthAt(h.outline, x) + 0.1), (h.raised?.rail ?? h.rail)]);
            }
          }
        });
      }
      const n = Math.min(runningPts.length, MAX_RUNNING);
      const arr = runningGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < n; i++) { const p = runningPts[i]!; arr.setXYZ(i, p[0], p[2], p[1]); }
      arr.needsUpdate = true;
      runningGeo.setDrawRange(0, n - (n % 2));
      if (wheels) wheels.rotation.z = 0;
      if (wheels) wheels.children.forEach((c) => { if (c instanceof THREE.Group) c.rotation.z = ((state.rudder ?? 0) * 22 * Math.PI) / 180; });
      if (shape.guns.length) {
        const shifted = Object.entries(chaseGroups).some(([id, cg]) => state.chase?.[id]?.port === cg.at);
        for (const side of ["larboard", "starboard"] as const) {
          const out = !!state.gunsOut?.[side];
          for (const whole of chaseIds.size ? [true, false] : [true]) {
            const show = whole === !shifted;
            gunGroups[`${side}:true:${whole}`]!.visible = show && out;
            gunGroups[`${side}:false:${whole}`]!.visible = show && !out;
          }
        }
        for (const [id, cg] of Object.entries(chaseGroups)) {
          const at = state.chase?.[id];
          const there = !!at && at.port === cg.at;
          const out = there ? at!.out : !!state.gunsOut?.[cg.side];
          cg.broad[0]!.visible = shifted && !there && !out;
          cg.broad[1]!.visible = shifted && !there && out;
          cg.port[0]!.visible = there && !out;
          cg.port[1]!.visible = there && out;
        }
      }
      flags.update(state.colours ?? null, state.pennant ?? null, state.windFrom, state.windSpeed ?? 6, state.time, peak);
      hoists.update(state.hoists ?? [], state.braces, state.near ?? 1, state.windFrom, state.windSpeed ?? 6, state.time);
    },
    glow(share) {
      sailMat.emissiveIntensity = share;
      tornMat.emissiveIntensity = share;
    },
    fade(air, toward) {
      const a = Math.max(0, Math.min(1, air));
      for (const { m, base } of materials) m.color.copy(base).lerp(toward, 1 - a);
    },
    seeThrough(h, up, tan) {
      below.value = h?.below ?? 1; level.value.set(up?.x ?? 0, up?.y ?? 1, up?.z ?? 0, h?.below !== undefined && up ? tan ?? 0 : 0);
      const on = !!h && h.opacity < 1;
      if (o.sails) veil(on);
      hole.value.set(h?.x ?? 0, h?.y ?? 0, on ? h!.r : 0, h?.opacity ?? 1);
      for (const m of [sailMat, tornMat]) {
        if (m.transparent === on) continue;
        // Blended only while there is a hole, so whole sails draw as before; the change compiles the shader once.
        m.transparent = on;
        m.depthWrite = !on;
        m.needsUpdate = true;
      }
    },
    sailHit(ray) {
      const meshes = sails.flatMap((sm) => sm.meshes.filter((m) => m.visible));
      // The cloth moves every picture (writeSail), so each one's bounds are taken afresh.
      for (const m of meshes) m.geometry.computeBoundingSphere();
      return meshes.length > 0 && ray.intersectObjects(meshes, false).length > 0;
    },
    sailsTo(eye, points) {
      const of = new Map(sails.flatMap((sm) => sm.meshes.filter((m) => m.visible).map((m) => [m as THREE.Object3D, sm.shape.id] as const))), meshes = [...of.keys()];
      for (const m of meshes) (m as THREE.Mesh).geometry.computeBoundingSphere();
      const ray = new THREE.Raycaster();
      return points.map((p) => { const to = p.clone().sub(eye); ray.far = to.length(); ray.set(eye, to.normalize()); const hit = ray.intersectObjects(meshes, false)[0]; return hit ? of.get(hit.object)! : null; });
    },
    detail(distance) {
      fine.visible = distance < 1500;
      if (ratlines) ratlines.visible = distance < 500;
    },
    oars: drawOars,
    boatGuns(guns) {
      const key = `${!!guns?.carronade}:${guns?.swivels ?? 0}`;
      if (key === boatGunsKey) return;
      boatGunsKey = key;
      root.remove(boatGuns);
      boatGuns.traverse((x) => { if (x instanceof THREE.Mesh) x.geometry.dispose(); });
      boatGuns.clear();
      addKit(boatGunsKit(h, guns ?? {}), boatGuns);
      root.add(boatGuns);
    },
    dispose() {
      root.traverse((x) => { if (x instanceof THREE.Mesh || x instanceof THREE.LineSegments) x.geometry.dispose(); });
      for (const { m } of materials) m.dispose();
    },
  };
}

/** A boat on the booms, apart from the ship, to be taken off when she is hoisted out; `screens`, her plain shape that a mark on the land may be behind. */
export interface Stowed { id: string; group: THREE.Group; screens: THREE.Mesh[] }

/** The boats that are aboard, shown; and those that are `out`, neither drawn nor in the way of a mark on the land. */
export function showStowed(stowed: readonly Stowed[], out: readonly string[] = []): void {
  for (const b of stowed) {
    const aboard = b.group.visible = !out.includes(b.id);
    for (const mesh of b.screens) if (aboard) mesh.layers.enable(0); else mesh.layers.disable(0); // a ray passes what is in no layer
  }
}

interface HullKit {
  lambert: (color: number, extra?: THREE.MeshLambertMaterialParameters) => THREE.MeshLambertMaterial;
  addKit: (kit: Kit, parent?: THREE.Object3D, cast?: boolean) => THREE.Mesh[];
  shadows: (mesh: THREE.Object3D, cast: boolean, receive: boolean) => THREE.Object3D;
  maker?: HullMaker | undefined;
  own: boolean;
  /** Filled as they are built. */
  stowed: Stowed[];
}

/** Where the wheel stands: abaft the mizzen on the quarterdeck, or well aft in a ship with none. */
/** A mast in the captain's words: the foremast, the mainmast, the mizzenmast; a vessel with one, the mast. */
function mastWord(shape: ShipShape, id: string): string {
  return shape.masts.length === 1 ? "mast" : `${id}mast`;
}

/** A yard in his words: a course's is the fore or main yard, the rest by their sail (the fore topsail yard). */
function yardWord(shape: ShipShape, s: SailShape): string {
  return s.id.endsWith("-course") ? `${s.mast} yard` : `${s.id.replace(/-/g, " ")} yard`;
}

/** Where the capstan stands along her in the new view, or null if she has none: clear of the binnacle, which in a brig would share its place. */
export function capstanPlace(shape: ShipShape): number | null {
  const main = shape.masts.find((m) => m.id === "main"), mizzen = shape.masts.find((m) => m.id === "mizzen" && m.tops.length >= 3), L = shape.hull.lwl;
  return !main || shape.hull.open ? null : mizzen ? (main.x + mizzen.x) / 2 : Math.max(main.x - 0.12 * L, Math.min(wheelPlace(shape).x + 1.2 + 2.1, main.x - 1.5));
}

export function wheelPlace(shape: ShipShape): { x: number; z: number } {
  const h = shape.hull;
  const mizzen = shape.masts.find((m) => m.id === "mizzen" && m.tops.length >= 3);
  const x = mizzen ? mizzen.x - 2.6 : -0.36 * h.lwl;
  const z = h.raised && x < h.raised.aftOf ? h.raised.deck : h.deck;
  return { x, z };
}

/** The hull of a decked ship, and all on her decks. */
/** Her hull's form above the waterline's plan: the sheer of her rail, her tumblehome and the rake of her stem and counter. */
export function hullForm(h: ShipShape["hull"]) {
  const L = h.lwl;
  const sheer = (x: number) => sheerAt(h, x); // rail.ts: the captain's eye is kept above it (eyeOverRail)
  // Tumblehome: widest a little above the water, drawn in toward the rail.
  const top = h.raised?.rail ?? h.rail;
  const tumble = (z: number) => (z < 0 ? 1 - 0.25 * Math.min(1, -z / Math.max(0.5, h.draught)) ** 1.5 : 1.02 - (h.look?.tumblehome ?? 0.07) * Math.min(1, z / top));
  // Rake: the stem raked forward and the counter aft, as they rise.
  const rake = (x: number, z: number) => (x > 0.3 * L ? 0.22 * Math.max(0, z) * (x / L - 0.3) / 0.2 : x < -0.4 * L ? -0.12 * Math.max(0, z) * (-x / L - 0.4) / 0.1 : 0);
  return { sheer, top, tumble, rake };
}

/** Her paint above the copper: the yellow from `bandLo` to `bandHi` (m above the water), and the middle of the black wale below it. */
export function paintOf(shape: ShipShape): { bandLo: number; bandHi: number; wale: number } {
  // The band along the ports: where the upper deck's guns stand, or a little below the rail. Yellow sides run on down to the wale.
  const upper = shape.guns.filter((g) => g.deckId === "upper");
  const lo = upper.length ? Math.min(...upper.map((g) => g.z)) - 0.45 : shape.hull.deck - 0.3, bandHi = lo + 0.95;
  return shape.hull.look?.sides === "yellow" ? { bandLo: lo - 0.42, bandHi, wale: lo - 0.67 } : { bandLo: lo, bandHi, wale: lo - 0.62 };
}

/** Half her breadth `x` forward of midships at a height above the water (m), as her side is drawn. */
export function sideAt(shape: ShipShape, x: number, z: number): number { return halfBreadthAt(shape.hull.outline, Math.max(-shape.hull.lwl / 2 + 0.5, Math.min(shape.hull.lwl / 2 - 0.5, x))) * hullForm(shape.hull).tumble(z); }

/** A shot hole and its splinters: a ragged black hole in a ring of raw wood, clear beyond. */
let holeTexture: THREE.Texture | null = null;
/** A ball's scrape where it glanced off (T163): the paint and the outer plank torn away in a pale streak. */
let scarTexture: THREE.Texture | null = null;
function scarMap(): THREE.Texture {
  if (scarTexture) return scarTexture;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 32;
  const g = c.getContext("2d")!;
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.beginPath();
  for (let i = 0; i <= 20; i++) { const x = 4 + (i / 20) * 56; g.lineTo(x, 16 - (3 + 6 * Math.sin((i / 20) * Math.PI)) * (0.7 + 0.6 * r())); }
  for (let i = 20; i >= 0; i--) { const x = 4 + (i / 20) * 56; g.lineTo(x, 16 + (2 + 5 * Math.sin((i / 20) * Math.PI)) * (0.7 + 0.6 * r())); }
  g.closePath();
  g.fillStyle = "rgba(214,186,140,1)"; // the raw wood under the paint
  g.fill();
  g.strokeStyle = "rgba(150,118,80,1)"; g.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(10 + 10 * i, 14 + 2 * r()); g.lineTo(22 + 10 * i, 15 + 2 * r()); g.stroke(); }
  scarTexture = new THREE.CanvasTexture(c);
  return scarTexture;
}

function holeMap(): THREE.Texture {
  if (holeTexture) return holeTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ragged = (radius: number, jag: number, fill: string) => {
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2, rr = radius * (1 - jag + 2 * jag * r());
      if (i === 0) g.moveTo(32 + rr * Math.cos(a), 32 + rr * Math.sin(a)); else g.lineTo(32 + rr * Math.cos(a), 32 + rr * Math.sin(a));
    }
    g.fillStyle = fill;
    g.fill();
  };
  ragged(27, 0.35, "rgba(201,167,122,1)"); // splintered raw wood
  ragged(15, 0.2, "rgba(12,9,7,1)"); // the hole
  holeTexture = new THREE.CanvasTexture(c);
  return holeTexture;
}

function buildHull(shape: ShipShape, outline: [number, number][], root: THREE.Group, fine: THREE.Group, k: HullKit): void {
  const h = shape.hull, L = h.lwl;
  const { sheer, top, tumble, rake } = hullForm(h);
  const at = (p: [number, number], z: number): P3 => [p[0] + rake(p[0], z), p[1] * tumble(z), z];

  const upper = shape.guns.filter((g) => g.deckId === "upper"), { bandLo, bandHi, wale } = paintOf(shape);
  const bottom = -0.85 * h.draught;
  {
    const n = outline.length, pos: number[] = [], col: number[] = [], uv: number[] = [];
    const c = new THREE.Color();
    const shade = (z: number) => c.setHex(z < 0.15 ? COLORS.copper : z > bandLo && z < bandHi ? COLORS.band : COLORS.hull);
    let run = 0;
    for (let i = 0; i < n; i++) {
      const a = outline[i]!, b = outline[(i + 1) % n]!;
      const ta = top + sheer(a[0]), tb = top + sheer(b[0]);
      const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const levels = [bottom, -0.6, 0.15, bandLo, bandHi, (bandHi + top) / 2, Math.max(ta, tb)];
      for (let j = 0; j < levels.length - 1; j++) {
        const z0 = levels[j]!, z1 = Math.min(levels[j + 1]!, ta), z1b = Math.min(levels[j + 1]!, tb);
        if (z0 >= z1 && z0 >= z1b) continue;
        const quad: P3[] = [at(a, z0), at(b, z0), at(b, Math.max(z0, z1b)), at(a, Math.max(z0, z1))];
        const uvs: [number, number][] = [[run, z0], [run + seg, z0], [run + seg, Math.max(z0, z1b)], [run, Math.max(z0, z1)]];
        for (const idx of [0, 1, 2, 0, 2, 3]) {
          const [x, y, z] = quad[idx]!;
          pos.push(x, z, y);
          shade((z0 + Math.max(z1, z1b)) / 2);
          col.push(c.r, c.g, c.b);
          uv.push(uvs[idx]![0] / 8, uvs[idx]![1] / 8);
        }
      }
      run += seg;
    }
    const form = { sheer, top, tumble, rake, bandLo, bandHi, wale };
    const g = k.maker ? k.maker.side(shape, outline, form) : new THREE.BufferGeometry();
    if (!k.maker) {
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    }
    // The sides are wound with their front faces inward: the outside is drawn from their backs in
    // the hull's colours, the inside of the bulwarks in red ochre, as the navy painted them.
    const outside = k.lambert(0xffffff, { side: THREE.BackSide, vertexColors: true, map: sidePlanks() });
    const inside = k.lambert(COLORS.inside);
    k.maker?.tell(outside, shape, form, false);
    k.maker?.tell(inside, shape, form, true);
    // In the glass's way (T117): her bows forward, the bulwark elsewhere.
    const side = (at: THREE.Vector3) => (at.x > 0.4 * shape.hull.lwl ? "bow" : "bulwark");
    root.add(blocks(k.shadows(new THREE.Mesh(g, outside), false, true), side), blocks(k.shadows(new THREE.Mesh(g, inside), false, true), side));
  }
  // The ports of the upper deck, black in the band; their lids open when the guns are out (not shown).
  const fit = new Kit();
  if (k.maker) k.maker.fit(fit, shape, outline, { sheer, top, tumble, rake, bandLo, bandHi, wale }, k.own);
  else for (const g of upper) {
    const y = halfBreadthAt(h.outline, g.x) * tumble(g.z) + 0.04;
    const port = new THREE.PlaneGeometry(0.7, 0.62);
    port.rotateY(g.y > 0 ? 0 : Math.PI);
    fit.add("iron", port, g.x + rake(g.x, g.z), Math.sign(g.y) * y, g.z - 0.31 + 0.31);
  }
  // The decks: the waist, and a raised quarterdeck and forecastle where she has them.
  const deckMat = k.lambert(COLORS.deck, { map: planks() });
  const texture = deckMat.map!;
  texture.repeat.set(1 / PLANK_TILE, 1 / PLANK_TILE);
  const deck = (pts: [number, number][], z: number) => {
    if (pts.length < 3) return;
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2); // shape (x, −y) → local (x, 0, y)
    g.translate(0, z, 0);
    root.add(k.shadows(new THREE.Mesh(g, deckMat), false, true));
  };
  const plan = (z: number) => outline.map(([x, y]) => [x + rake(x, z), y * tumble(z) * 0.985 - Math.sign(y) * 0.12] as [number, number]);
  deck(plan(h.deck), h.deck);
  const r = h.raised;
  if (r) {
    deck(clipOutline(plan(r.deck), -Infinity, r.aftOf), r.deck);
    deck(clipOutline(plan(r.deck), r.foreOf, Infinity), r.deck);
    // The breaks of the quarterdeck and the forecastle: their bulkheads and breast rails.
    for (const [x, face] of [[r.aftOf, 1], [r.foreOf, -1]] as const) {
      const half = halfBreadthAt(h.outline, x) * tumble(r.deck) - 0.15;
      const g = new THREE.PlaneGeometry(2 * half, r.deck - h.deck);
      g.rotateY(face > 0 ? Math.PI / 2 : -Math.PI / 2);
      fit.add("ochre", g, x, 0, (r.deck + h.deck) / 2);
      box(fit, "darkWood", 0.14, 2 * half, 0.1, x, 0, r.deck + 0.95);
      for (let y = -half + 0.25; y <= half - 0.25; y += 0.45) post(fit, "paint", 0.04, x, y, r.deck, r.deck + 0.95, 6);
      // A ladder down to the waist on each side of the centre.
      for (const side of [-1, 1]) {
        const lx = x + face * 1.1, y = side * 1.4;
        rod(fit, "darkWood", 0.05, [x, y - 0.3, r.deck], [lx, y - 0.3, h.deck]);
        rod(fit, "darkWood", 0.05, [x, y + 0.3, r.deck], [lx, y + 0.3, h.deck]);
      }
    }
    // The gangways along the waist's sides, at the quarterdeck's height.
    for (const side of [-1, 1]) {
      const pts: [number, number][] = [];
      for (let x = r.aftOf; x <= r.foreOf + 1e-6; x += (r.foreOf - r.aftOf) / 6) {
        const half = halfBreadthAt(h.outline, x) * tumble(r.deck) - 0.12;
        pts.push([x, side * half]);
      }
      const inner = pts.map(([x, y]) => [x, y - side * 1.5] as [number, number]).reverse();
      deck([...pts, ...inner], r.deck);
    }
  }
  // The cap rail along the bulwarks, and the hammock nettings on it.
  const n = outline.length;
  for (let i = 0; i < n && !k.maker; i++) {
    const a = outline[i]!, b = outline[(i + 1) % n]!;
    if (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[0] + L / 2) < 0.5) {
      // The taffrail across the stern.
      const za = top + sheer(a[0]);
      rod(fit, "darkWood", 0.12, at(a, za), at(b, za));
      continue;
    }
    const za = top + sheer(a[0]), zb = top + sheer(b[0]);
    const pa = at(a, za), pb = at(b, zb);
    rod(fit, "darkWood", 0.11, pa, pb, 5);
    // Hammocks stowed in the nettings along the rail through the waist, from the after part of the
    // forecastle to the fore part of the quarterdeck. Beyond them, where the captain stands and her
    // sheer lifts the rail toward his eye, the rail is left bare so he sees the sea over it.
    const mid = (a[0] + b[0]) / 2;
    if (nettingAt(L, mid)) {
      const ha = pa.slice() as P3, hb = pb.slice() as P3;
      ha[2] += HAMMOCKS.rise; hb[2] += HAMMOCKS.rise;
      ha[1] -= Math.sign(ha[1]) * 0.05; hb[1] -= Math.sign(hb[1]) * 0.05;
      rod(fit, "canvas", 2 * HAMMOCKS.radius, ha, hb, 6);
    }
  }
  // The stern lantern and the ensign staff.
  const stern = -L / 2, sternZ = top + sheer(stern);
  (k.maker?.lantern ?? lantern)(fit, stern + rake(stern, sternZ) + 0.1, 0, sternZ + 0.1, Math.max(0.6, L / 45));
  // The wheel's binnacle; the capstan; the gratings and the boats in the waist.
  const w = wheelPlace(shape);
  (k.maker?.binnacle ?? binnacle)(fit, w.x + 1.2, 0, w.z);
  const main = shape.masts.find((m) => m.id === "main"), fore = shape.masts.find((m) => m.id === "fore");
  const mizzen = shape.masts.find((m) => m.id === "mizzen" && m.tops.length >= 3);
  if (main) {
    // In the new view it stands clear of the binnacle, which in a brig would share its place.
    const cx = k.maker ? capstanPlace(shape)! : mizzen ? (main.x + mizzen.x) / 2 : main.x - 0.12 * L;
    const cz = r && cx < r.aftOf ? r.deck : h.deck;
    capstan(fit, cx, 0, cz, Math.min(1, h.beam / 11));
  }
  if (fore && main) {
    const waistFore = r ? r.foreOf : fore.x - 1.5, waistAft = r ? r.aftOf : main.x + 1.5;
    const from = Math.min(waistFore, fore.x - 1.2), to = Math.max(waistAft, main.x + 1.2);
    const span = from - to;
    if (span > 4) {
      hatch(fit, to + span * 0.3, 0, h.deck, Math.min(2.6, span * 0.25), Math.min(2.2, h.beam * 0.2));
      hatch(fit, to + span * 0.72, 0, h.deck, Math.min(2.2, span * 0.2), Math.min(2.2, h.beam * 0.2));
      // The boats on the booms over the waist, the smaller nested in the larger.
      const boats = [...shape.boats].sort((a, b) => b.length - a.length).slice(0, 2);
      const boomZ = r ? r.deck + 0.1 : h.deck + 0.55;
      for (const side of [-0.9, 0.9]) rod(fit, "wood", 0.14, [to + 0.5, side, boomZ], [from - 0.5, side, boomZ]);
      boats.forEach((b, i) => {
        const len = Math.min(b.length, span + 2) * (i === 0 ? 1 : 0.82);
        if (k.maker && i > 0) return;
        const kit = new Kit(), stowed = new THREE.Group();
        if (k.maker) k.maker.boat(kit, len, to + span / 2, 0, boomZ + 0.30, boomZ + 0.10); else boatHull(kit, len, to + span / 2, 0, boomZ + 0.15 + i * 0.35, 0, "paint", "paleWood");
        k.addKit(kit, stowed); stowed.name = `boat on the booms: ${b.id}`; fine.add(stowed); k.stowed.push({ id: b.id, group: stowed, screens: [] });
      });
      // Their plain shape, not drawn: a mark on the land may be behind them (hidden.ts).
      if (k.own && boats[0]) {
        const shapeOfThem = new Kit();
        boatHull(shapeOfThem, Math.min(boats[0].length, span + 2), to + span / 2, 0, boomZ + (k.maker ? 0.30 : 0.15));
        for (const mesh of k.addKit(shapeOfThem, fine, false)) { mesh.visible = false; k.stowed[0]!.screens.push(screens(mesh, "boats on the booms")); }
      }
    }
  }
  // The fife rails round the foot of each mast.
  for (const m of shape.masts) {
    const z = r && m.x < r.aftOf ? r.deck : r && m.x > r.foreOf ? r.deck : h.deck;
    const s = m.radius * 3 + 0.4;
    for (const [dx, dy] of [[-s, -s], [-s, s], [s * 0.4, -s], [s * 0.4, s]] as [number, number][]) post(fit, "darkWood", 0.06, m.x + dx, dy, z, z + 0.9, 6);
    box(fit, "darkWood", 0.12, 2 * s + 0.12, 0.1, m.x - s, 0, z + 0.85);
  }
  const fittings = k.addKit(fit, fine);
  void fittings;
}

/** An open boat: her hull from the boatbuilder's sections, thwarts and gunwale. */
function buildBoat(shape: ShipShape, root: THREE.Group, addKit: HullKit["addKit"], maker?: HullMaker): void {
  const kit = new Kit();
  // Her hull's bottom below the water: the sections rise from her keel to the gunwale at the rail's height.
  const { depth } = boatSize(shape.hull.lwl);
  if (maker) maker.boat(kit, shape.hull.lwl, 0, 0, shape.hull.rail - depth - 0.15 * depth, null);
  else boatHull(kit, shape.hull.lwl, 0, 0, shape.hull.rail - depth - 0.15 * depth, 0, "paint", "paleWood");
  addKit(kit, root);
}

/** A yard, thickest in its slings and tapered to its arms, lying across the ship (local z). */
function yardGeometry(length: number, r: number, round = 8): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, length, round === 8 ? 7 : round, round === 8 ? 8 : 14);
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = (2 * p.getY(i)) / length, k = 1 - 0.55 * t * t;
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  g.rotateX(Math.PI / 2); // along local z: square across
  return g;
}

/** Grid points across each sail: so many along each side. */
const GRID = 8;

function sailGeometry(pts: readonly P3[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const n = (GRID + 1) * (GRID + 1);
  g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  // The cloth's texture by the sail's own size: its cloths the same width on every sail.
  const quad = pts.length >= 4 ? pts.slice(0, 4) : [pts[1]!, pts[1]!, pts[2]!, pts[0]!];
  const d = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const width = Math.max(d(quad[0]!, quad[1]!), d(quad[3]!, quad[2]!)), height = Math.max(d(quad[0]!, quad[3]!), d(quad[1]!, quad[2]!));
  const uv: number[] = [];
  for (let i = 0; i <= GRID; i++) for (let j = 0; j <= GRID; j++) uv.push((j / GRID) * (width / CLOTH_TILE), (1 - i / GRID) * (height / CLOTH_TILE));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const idx: number[] = [];
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
    const a = i * (GRID + 1) + j, b = a + 1, c = a + GRID + 1, e = c + 1;
    idx.push(a, c, b, b, c, e);
  }
  g.setIndex(idx);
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
