/**
 * One rendered picture as a place to look into. Blender gives a white-lit picture for each light, how far off everything
 * is, and where the camera stood; here the picture is stood up in three dimensions by its depth, so that a small movement of
 * the head moves near things across far ones, and the lights are tinted, flickered and added in the shader.
 */
import * as THREE from "three";
import { UNFILM } from "./film.ts";

export const LIGHTS = ["candle", "lantern0", "lantern1", "lantern2", "stove", "sky", "hole", "coals", "sun", "fire"] as const;
export type Light = (typeof LIGHTS)[number];

/** The great cabin's (blender/shots/flagship.py): its table lamp, and the light thrown up from the water. */
export const STANDS: Record<string, Light> = { lamp: "candle", water: "hole" };

export interface Layout {
  size: [number, number];
  camera: { matrix: number[][]; lens: number; sensor: number; pano?: [number, number, number, number] };
  papers: Record<string, { nx: number; ny: number; points: [number, number, number][]; rows?: [number, number] }>;
  ids: Record<string, number>;
  places: Record<string, [number, number, number]>;
}
interface Meta { size: [number, number]; scale: Partial<Record<Light, number>>; half: Light[]; open?: boolean; near: number; far: number }

/** What every picture shares: how strong each light is just now, and where the lantern is in its swing (-1 to 1). */
export const lamps = {
  uTint: { value: LIGHTS.map(() => new THREE.Vector3()) },
  uSwing: { value: 0 },
};
/** A finished picture of the same view, made by other means, to be looked at in place of this one's own surfaces (look.ts). */
export interface Mixed { texture: THREE.Texture; /** Where it was taken from, as a view and projection. */ see: THREE.Matrix4; /** The strength of each light when it was made. */ ref: THREE.Vector3[] }

const VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vAt;
void main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;

/** Where on the picture a place in the room is seen: the camera's own arithmetic, for a sphere or a lens. */
const PLACE = /* glsl */ `
uniform mat4 uInv; uniform vec4 uPano; uniform vec2 uLens; uniform bool uIsPano;
vec2 placeOn(vec3 at) {
  vec3 d = (uInv * vec4(at, 1.0)).xyz;
  if (uIsPano) {
    float lon = atan(d.x, -d.z), lat = atan(d.y, length(d.xz));
    return vec2((lon - uPano.x) / (uPano.y - uPano.x), (uPano.w - lat) / (uPano.w - uPano.z));
  }
  return vec2(0.5 + d.x / -d.z * uLens.x, 0.5 - d.y / -d.z * uLens.y);
}`;

const clone = (u: Record<string, THREE.IUniform>) => ({ ...u });

async function image(url: string, width = 0): Promise<ImageBitmap> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none", ...(width ? { resizeWidth: width, resizeQuality: "medium" as const } : {}) });
}
function texture(b: ImageBitmap | null, smooth = true): THREE.Texture {
  if (!b) { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; }
  const t = new THREE.Texture(b as unknown as HTMLImageElement);
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = smooth;
  t.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.anisotropy = smooth ? 8 : 1;
  t.needsUpdate = true;
  return t;
}

export class Plate {
  readonly scene = new THREE.Scene();
  readonly eye: THREE.Vector3;
  /** Which way the picture faces, for the gaze to rest on. */
  readonly ahead: THREE.Vector3;
  /** Upright field of view of a lens's picture (degrees). */
  readonly fov: number;
  readonly fade = { value: 1 };
  /** How far its border is melted into what lies under it: 0 not at all, 1 a sixth of the picture. */
  readonly melt = { value: 0 };
  /** How far in from its edges a finished picture comes up out of this one's own, in parts of it: a little, or, where he looks past its edge, a good deal. */
  readonly rim = { value: 0 };
  /** The uniforms that find a place on the picture, for ink that must know what lies over the paper. */
  readonly finds: Record<string, THREE.IUniform>;

  private readonly mixing = { tMix: { value: texture(null) }, uSee: { value: new THREE.Matrix4() }, uRef: { value: LIGHTS.map(() => new THREE.Vector3()) }, uMixed: { value: 0 }, uGrade: { value: new THREE.Vector3(1, 1, 1) } };
  /** Its own colours brought to those of finished pictures that it is seen beside. */
  grade(r: number, g: number, b: number): void { this.mixing.uGrade.value.set(r, g, b); }
  mix(m: Mixed | null): void { const u = this.mixing; u.uMixed.value = m ? 1 : 0; if (m) { u.tMix.value = m.texture; u.uSee.value.copy(m.see); u.uRef.value = m.ref; } }

  private constructor(readonly layout: Layout, meta: Meta, tex: Partial<Record<Light, THREE.Texture>>, alpha: THREE.Texture | null, private readonly depth: ImageData, private readonly ids: ImageData | null, flat: number | null) {
    const m = layout.camera.matrix, M = new THREE.Matrix4().set(...(m.flat() as Parameters<THREE.Matrix4["set"]>));
    this.eye = new THREE.Vector3().setFromMatrixPosition(M);
    this.ahead = new THREE.Vector3(0, 0, -1).transformDirection(M);
    const [w, h] = layout.size, f = layout.camera.lens / layout.camera.sensor;
    this.fov = THREE.MathUtils.radToDeg(2 * Math.atan((0.5 * h) / w / f));
    const pano = layout.camera.pano, rad = THREE.MathUtils.degToRad;
    const idTex = ids ? new THREE.DataTexture(new Uint8Array(ids.data.buffer), ids.width, ids.height) : texture(null);
    idTex.needsUpdate = true;
    this.finds = {
      uInv: { value: M.clone().invert() }, uIsPano: { value: !!pano }, uLens: { value: new THREE.Vector2(f, (f * w) / h) },
      uPano: { value: pano ? new THREE.Vector4(rad(pano[0]), rad(pano[1]), rad(pano[2]), rad(pano[3])) : new THREE.Vector4() },
      uIds: { value: idTex }, uIdSize: { value: new THREE.Vector2(ids?.width ?? 1, ids?.height ?? 1) },
    };
    const whole = (g: Light) => (meta.half.includes(g) ? 0 : 1);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, transparent: true, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        ...clone(this.finds), uTint: lamps.uTint, uSwing: lamps.uSwing, uFade: this.fade, uMelt: this.melt, uRim: this.rim,
        ...Object.fromEntries(LIGHTS.map((g, i) => [`t${i}`, { value: tex[g] ?? texture(null) }])),
        uScale: { value: LIGHTS.map((g) => meta.scale[g] ?? 0) }, uAlpha: { value: alpha ?? texture(null) }, uOpen: { value: !!alpha },
        uSwung: { value: whole("lantern0") ? 0 : 1 }, ...this.mixing,
      },
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vUv; varying vec3 vAt;
        uniform sampler2D ${LIGHTS.map((_, i) => `t${i}`).join(", ")}, uAlpha;
        uniform vec3 uTint[${LIGHTS.length}]; uniform float uScale[${LIGHTS.length}], uSwing, uFade, uMelt, uRim, uSwung, uMixed; uniform vec3 uGrade; uniform bool uOpen;
        uniform sampler2D tMix; uniform mat4 uSee; uniform vec3 uRef[${LIGHTS.length}];
        ${PLACE}${UNFILM}
        // Where near stands against far the place looked up jumps from one point of the screen to the next, and the card would take a very small copy of the
        // picture there: a thin line of some other colour beside every bar of a window. So the step is held to three points of the picture.
        vec2 gx, gy;
        void step_(vec2 p) { vec2 n = vec2(textureSize(t0, 0)), x = dFdx(p) * n, y = dFdy(p) * n; gx = x * min(1.0, 3.0 / max(length(x), 1e-4)) / n; gy = y * min(1.0, 3.0 / max(length(y), 1e-4)) / n; }
        vec4 fine_(sampler2D t, vec2 p) { return textureGrad(t, p, gx, gy); }
        vec3 lit(sampler2D t, vec2 p, float s) { return pow(fine_(t, p).rgb, vec3(2.2)) * s; }
        vec3 soft(sampler2D t, vec2 p, float s) { return pow(textureLod(t, p, (uOpen ? 6.2 : 5.0) + log2(float(textureSize(t, 0).x) / 5616.0)).rgb, vec3(2.2)) * s; }
        void main() {
          // The mesh is coarse; the picture is looked up by the exact ray, blended back to the mesh as the eye leaves its place.
          vec2 p = vUv;
          step_(p);
          vec3 c = lit(t0, p, uScale[0]) * uTint[0];
          // The lantern between two places of its swing, by how the nearer one differs from the middle one: the fine grain is the
          // middle picture's, the light and shadow are the swung one's.
          vec3 mid = lit(t2, p, uScale[2]);
          vec3 side = uSwing < 0.0 ? lit(t1, p, uScale[1]) : lit(t3, p, uScale[3]);
          float k = abs(uSwing);
          if (uSwung > 0.5) {
            vec3 low = pow(textureLod(t2, p, 1.0).rgb, vec3(2.2)) * uScale[2], e = vec3(2e-4) * uScale[2];
            mid *= mix(vec3(1.0), clamp((side + e) / (low + e), 0.0, 5.0), k);
          } else mid = mix(mid, side, k);
          c += mid * uTint[2];
          c += lit(t4, p, uScale[4]) * uTint[4] + lit(t5, p, uScale[5]) * uTint[5] + lit(t6, p, uScale[6]) * uTint[6] + lit(t7, p, uScale[7]) * uTint[7];
          c += lit(t8, p, uScale[8]) * uTint[8] + lit(t9, p, uScale[9]) * uTint[9];
          c *= uGrade;
          float a = 1.0;
          // The mask was pressed small, and is not quite clear beside an edge: its last few parts in a hundred are taken off.
          if (uOpen) { float was = fine_(uAlpha, p).r; a = clamp((was - 0.06) / 0.90, 0.0, 1.0); c *= a / max(was, 0.06); }
          if (uMixed > 0.5) {
            // The other picture, by how this one's light has changed at this place since that one was made: a smooth thing, so that it need not lie exactly.
            vec4 q = uSee * vec4(vAt, 1.0); vec2 m = q.xy / q.w * 0.5 + 0.5;
            // From small copies of the pictures, so that no edge of this one is seen in that.
            vec3 cl = vec3(0.0), r = vec3(0.0), v;
            ${[0, 4, 5, 6, 7, 8, 9].map((i) => `v = soft(t${i}, p, uScale[${i}]); cl += v * uTint[${i}]; r += v * uRef[${i}];`).join("\n            ")}
            v = soft(t2, p, uScale[2]); r += v * uRef[2]; cl += mix(v, uSwing < 0.0 ? soft(t1, p, uScale[1]) : soft(t3, p, uScale[3]), k) * uTint[2];
            const vec3 LEAST = vec3(0.004, 0.0018, 0.0006); vec3 k2 = clamp((cl + LEAST) / (r + LEAST), 0.0, 8.0);
            // Its last points are carried a little way out over its edge, so that the eye may come to the edge and not see it.
            vec2 e = smoothstep(vec2(-0.022), vec2(-0.006 + uRim), min(m, 1.0 - m)); m = clamp(m, 0.001, 0.999);
            float on = q.w > 0.0 ? e.x * e.y : 0.0; vec4 made = texture2D(tMix, vec2(m.x, 1.0 - m.y));
            // Where it is open, as a window is, what lies beyond is seen through it.
            vec3 w = unfilm(pow(made.rgb, vec3(2.2))) * k2;
            // Many times brighter than it was made, it has little colour of its own to go by, and takes that of the light on this place.
            const vec3 Y = vec3(0.2126, 0.7152, 0.0722); float far = smoothstep(1.6, 5.0, dot(k2, Y));
            w = mix(w, cl * dot(w, Y) / max(dot(cl, Y), 1e-5), 0.85 * far); w.g = min(w.g, mix(w.g, max(w.r, w.b), smoothstep(1.2, 2.0, dot(k2, Y))));
            c = mix(c, w * made.a, on); a = mix(a, made.a, on);
          }
          vec2 b = min(p, 1.0 - p);
          float f = uFade * mix(1.0, smoothstep(0.0, 0.16, b.x) * smoothstep(0.0, 0.16, b.y), uMelt);
          gl_FragColor = vec4(c * f, a * f);
        }`,
    });
    this.scene.add(new THREE.Mesh(this.solid(meta, M, flat), mat));
  }

  /** `width`: its lights brought down to so many points across, where only their soft light is wanted under a finished picture. */
  static async load(url: string, flat: number | null = null, width = 0): Promise<Plate> {
    const [layout, meta] = (await Promise.all([`${url}/layout.json`, `${url}/meta.json`].map(async (u) => (await fetch(u)).json()))) as [Layout, Meta];
    // Another room's lights, by the one of these that stands for each: the card has no more places for pictures than there are lights already.
    for (const [own, as] of Object.entries(STANDS)) if (meta.scale[own as Light] !== undefined) meta.scale[as] = meta.scale[own as Light]!;
    const file = (g: Light) => Object.keys(STANDS).find((own) => STANDS[own] === g && meta.scale[own as Light] !== undefined) ?? g;
    const lights = LIGHTS.filter((g) => meta.scale[g]);
    const pixels = async (u: string) => {
      const b = await image(u), c = new OffscreenCanvas(b.width, b.height), x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(b, 0, 0);
      return x.getImageData(0, 0, b.width, b.height);
    };
    const [tex, alpha, depth, ids] = await Promise.all([
      Promise.all(lights.map(async (g) => [g, texture(await image(`${url}/${file(g)}.webp`, width))] as const)),
      meta.open ? image(`${url}/alpha.webp`).then((b) => texture(b)) : null,
      pixels(`${url}/depth.png`), pixels(`${url}/ids.png`).catch(() => null),
    ]);
    return new Plate(layout, meta, Object.fromEntries(tex), alpha, depth, ids, flat);
  }

  /** The picture's points stood at their distances; or all at one, for a picture of things too thin to stand up. */
  private solid(meta: Meta, M: THREE.Matrix4, flat: number | null): THREE.BufferGeometry {
    const { width: W, height: H, data } = this.depth, { near, far } = meta, c = this.layout.camera, f = c.lens / c.sensor, [w, h] = this.layout.size;
    const nx = flat ? 8 : W - 1, ny = flat ? 8 : H - 1;
    const inverse = (i: number, j: number) => { const q = (Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))) * 4; return (data[q]! << 8) | data[q + 1]!; };
    const pos = new Float32Array((nx + 1) * (ny + 1) * 3), uv = new Float32Array((nx + 1) * (ny + 1) * 2), idx = new Uint32Array(nx * ny * 6), d = new THREE.Vector3();
    for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k++) {
      const u = i / nx, v = j / ny, a = Math.floor(u * W), b = Math.floor(v * H);
      // The nearest of a cell and its neighbours, so that where an edge comes out serrated it is what lies behind that is stretched.
      const inv = Math.max(inverse(a, b), inverse(a - 1, b), inverse(a + 1, b), inverse(a, b - 1), inverse(a, b + 1), inverse(a - 1, b - 1), inverse(a + 1, b + 1), inverse(a - 1, b + 1), inverse(a + 1, b - 1)) / 65535, z = flat ?? 1 / (1 / far + inv * (1 / near - 1 / far));
      if (c.pano) {
        const [lo0, lo1, la0, la1] = c.pano.map(THREE.MathUtils.degToRad) as [number, number, number, number], lon = lo0 + (lo1 - lo0) * u, lat = la1 - (la1 - la0) * v;
        d.set(Math.sin(lon) * Math.cos(lat), Math.sin(lat), -Math.cos(lon) * Math.cos(lat)).multiplyScalar(z);
      } else d.set(((u - 0.5) / f) * z, (((0.5 - v) / f) * h * z) / w, -z);
      d.applyMatrix4(M).toArray(pos, k * 3);
      uv[k * 2] = u; uv[k * 2 + 1] = v;
    }
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }

  /** What is seen along a way of looking, by the name the shot gave it. */
  at(way: THREE.Vector3): string | null {
    if (!this.ids) return null;
    const d = way.clone().transformDirection(this.finds.uInv!.value as THREE.Matrix4), p = this.finds.uPano!.value as THREE.Vector4, l = this.finds.uLens!.value as THREE.Vector2;
    let u: number, v: number;
    if (this.finds.uIsPano!.value) { u = (Math.atan2(d.x, -d.z) - p.x) / (p.y - p.x); v = (p.w - Math.atan2(d.y, Math.hypot(d.x, d.z))) / (p.w - p.z); }
    else { u = 0.5 + (d.x / -d.z) * l.x; v = 0.5 - (d.y / -d.z) * l.y; }
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return null;
    const n = this.ids.data[(Math.floor(v * this.ids.height) * this.ids.width + Math.floor(u * this.ids.width)) * 4]!;
    return Object.entries(this.layout.ids).find(([, k]) => k === n)?.[0] ?? null;
  }

  /** Which way a thing in the picture lies from where it was taken: the middle of it. */
  towards(name: string): THREE.Vector3 | null {
    const k = this.layout.ids[name], q = this.ids;
    if (!k || !q) return null;
    let x = 0, y = 0, n = 0;
    for (let j = 0; j < q.height; j += 3) for (let i = 0; i < q.width; i += 3) if (q.data[(j * q.width + i) * 4] === k) { x += i; y += j; n++; }
    if (!n) return null;
    const p = this.finds.uPano!.value as THREE.Vector4, l = this.finds.uLens!.value as THREE.Vector2, u = x / n / q.width, v = y / n / q.height, d = new THREE.Vector3();
    if (this.finds.uIsPano!.value) { const lon = p.x + (p.y - p.x) * u, lat = p.w - (p.w - p.z) * v; d.set(Math.sin(lon) * Math.cos(lat), Math.sin(lat), -Math.cos(lon) * Math.cos(lat)); } else d.set((u - 0.5) / l.x, (0.5 - v) / l.y, -1);
    return d.transformDirection((this.finds.uInv!.value as THREE.Matrix4).clone().invert());
  }

  /** A sheet of the picture's, ready to be written on: the ink multiplies what is already there, where nothing lies over it. */
  sheet(name: string, ink: THREE.Texture): THREE.Mesh | null {
    const p = this.layout.papers[name];
    if (!p) return null;
    // A folded sheet has only some of its rows showing.
    const [r0, r1] = p.rows ?? [0, 1];
    const g = new THREE.BufferGeometry(), uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= p.ny; j++) for (let i = 0; i <= p.nx; i++) uv.push(i / p.nx, 1 - (r0 + ((r1 - r0) * j) / p.ny));
    for (let j = 0; j < p.ny; j++) for (let i = 0; i < p.nx; i++) { const a = j * (p.nx + 1) + i; idx.push(a, a + 1, a + p.nx + 2, a, a + p.nx + 2, a + p.nx + 1); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p.points.flat(), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: VERT, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { ...clone(this.finds), uInk: { value: ink }, uFade: this.fade, uMelt: this.melt, uId: { value: this.layout.ids[name] ?? 0 },
        // The cover lies on its own folds, which come through it here and there and are the same paper; and the writing stops short of a fold.
        uOr: { value: name === "cover" ? 0 : this.layout.ids[name] ?? 0 }, uFold: { value: r0 > 0 ? 1 - r0 - 0.035 : 2 } },
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vUv; varying vec3 vAt;
        uniform sampler2D uInk, uIds; uniform float uFade, uId, uOr, uFold; uniform vec2 uIdSize;
        ${PLACE}
        float mine(vec2 q) { float n = texture2D(uIds, (floor(q) + 0.5) / uIdSize).r * 255.0; return max(step(abs(n - uId), 0.5), step(abs(n - uOr), 0.5)); }
        void main() {
          vec2 q = placeOn(vAt) * uIdSize - 0.5, f = fract(q);
          float over = mix(mix(mine(q), mine(q + vec2(1, 0)), f.x), mix(mine(q + vec2(0, 1)), mine(q + 1.0), f.x), f.y);
          // Ink on wove paper: the sheet shows through where it is thin, and it is never quite black.
          vec4 k = texture2D(uInk, vUv);
          gl_FragColor = vec4(mix(vec3(1.0), k.rgb, k.a * over * step(vUv.y, uFold) * uFade), 1.0);
        }`,
    }));
    m.renderOrder = 2;
    this.scene.add(m);
    return m;
  }

  dispose(): void {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      const mat = o.material as THREE.ShaderMaterial;
      for (const u of Object.values(mat.uniforms)) if (u.value instanceof THREE.Texture) u.value.dispose();
      mat.dispose();
    });
  }
}
