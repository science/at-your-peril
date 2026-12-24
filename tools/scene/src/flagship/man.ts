/**
 * Sir Edmund in his chair: one picture for each way he looks and each light in the room (../../unreal/sitting.py, sat.py), all made from the captain's own eye,
 * stood up at the distance of his chair and lit here as the room is. He breathes, and goes from one look to the next.
 */
import * as THREE from "three";

export interface Sheet { size: [number, number]; scale: Record<string, number>; fov: number; eye: [number, number, number]; at: [number, number, number]; far: number }
const LIGHTS = ["sky", "sun", "lamp"] as const;
type Pictures = Record<(typeof LIGHTS)[number] | "alpha", THREE.Texture>;

async function picture(url: string): Promise<THREE.Texture> {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const t = new THREE.Texture((await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" })) as unknown as HTMLImageElement);
  t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export class Man {
  readonly scene = new THREE.Scene();
  /** What each light gives him just now, as the room's own are tinted. */
  readonly tint = { value: LIGHTS.map(() => new THREE.Vector3()) };
  private readonly kept = new Map<string, Promise<Pictures>>();
  private readonly u: Record<string, THREE.IUniform>;
  private since = 9; private wanted = "";
  private constructor(private readonly url: string, sheet: Sheet, private readonly first: string, p: Pictures) {
    const names = [...LIGHTS, "alpha"] as const, both = (t: Pictures) => names.map((n) => t[n]);
    this.u = { tNow: { value: both(p) }, tNext: { value: both(p) }, uOver: { value: 1 }, uTint: this.tint, uScale: { value: LIGHTS.map((l) => sheet.scale[l] ?? 0) }, uBreath: { value: 0 } };
    this.wanted = first;
    const c = new THREE.PerspectiveCamera(sheet.fov, sheet.size[0] / sheet.size[1], 0.1, 50); c.up.set(0, 0, 1); c.position.set(...sheet.eye); c.lookAt(...sheet.at); c.updateMatrixWorld();
    const g = new THREE.BufferGeometry(), at: number[] = [], e = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, -1).transformDirection(c.matrixWorld);
    for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) { e.set(x, y, 0.5).unproject(c).sub(c.position).normalize(); e.multiplyScalar(sheet.far / e.dot(ahead)).add(c.position); at.push(e.x, e.y, e.z); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        precision highp float; varying vec2 vUv; uniform sampler2D tNow[4], tNext[4]; uniform vec3 uTint[3]; uniform float uScale[3], uOver, uBreath;
        vec3 lit(sampler2D t, vec2 p, int i, float s) { return pow(texture2D(t, p).rgb, vec3(2.2)) * s; }
        void main() {
          // His chest and head rise by a point or two as he breathes; his hands lie still on the table.
          vec2 p = vUv + vec2(0.0, uBreath * smoothstep(0.80, 0.50, vUv.y));
          vec4 a = vec4(lit(tNow[0], p, 0, uScale[0]) * uTint[0] + lit(tNow[1], p, 1, uScale[1]) * uTint[1] + lit(tNow[2], p, 2, uScale[2]) * uTint[2], texture2D(tNow[3], p).r);
          if (uOver < 1.0) { vec4 b = vec4(lit(tNext[0], p, 0, uScale[0]) * uTint[0] + lit(tNext[1], p, 1, uScale[1]) * uTint[1] + lit(tNext[2], p, 2, uScale[2]) * uTint[2], texture2D(tNext[3], p).r); a = mix(a, b, uOver); }
          // Where the light comes through his hair and along his lace it is many times what the window gives: brought down, or it burns out.
          float most = max(a.r, max(a.g, a.b)), over = max(0.0, most - 0.30); if (over > 0.0) a.rgb *= (0.30 + over / (1.0 + over / 0.32)) / most;
          gl_FragColor = a;
        }`,
    }));
    m.frustumCulled = false; this.scene.add(m);
  }

  static async load(url: string, first: string): Promise<Man> {
    const sheet = (await (await fetch(`${url}/sheet.json`)).json()) as Sheet, p = await Man.pictures(url, first), m = new Man(url, sheet, first, p);
    m.kept.set(first, Promise.resolve(p)); return m;
  }
  private static async pictures(url: string, look: string): Promise<Pictures> {
    return Object.fromEntries(await Promise.all([...LIGHTS, "alpha"].map(async (l) => [l, await picture(`${url}/${look}.${l}.webp`)]))) as Pictures;
  }
  /** Fetched before it is wanted. */
  ready(look: string): Promise<Pictures> { let p = this.kept.get(look); if (!p) this.kept.set(look, (p = Man.pictures(this.url, look))); return p; }

  async wear(look: string): Promise<void> {
    if (look === this.wanted) return;
    this.wanted = look; const p = await this.ready(look).catch(() => null);
    if (!p || this.wanted !== look) return;
    // If he is still coming to one look, it is taken as come to.
    if (this.since < TURN) this.u.tNow!.value = this.u.tNext!.value;
    this.u.tNext!.value = [...LIGHTS, "alpha"].map((n) => p[n as keyof Pictures]); this.u.uOver!.value = 0; this.since = 0;
  }
  tick(t: number, dt: number): void {
    this.u.uBreath!.value = 0.0011 * (Math.sin(t * 1.35) + 0.25 * Math.sin(t * 2.7 + 0.6));
    if (this.since >= TURN) return;
    this.since += dt; const k = Math.min(1, this.since / TURN);
    if (k >= 1) { this.u.tNow!.value = this.u.tNext!.value; this.u.uOver!.value = 1; } else this.u.uOver!.value = k * k * (3 - 2 * k);
  }
}
/** Seconds from one look to another: about as long as a face takes. */
const TURN = 0.42;
