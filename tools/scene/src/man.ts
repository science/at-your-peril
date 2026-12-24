/**
 * A man in his chair (Sir Edmund aboard the flagship; Mr Ashby at the inn, on trial): one picture for each way he looks and each light in the room
 * (../unreal/sitting.py, sat.py), all made from the captain's own eye, stood up at the distance of his chair and lit here as the room is. He breathes, and goes
 * from one look to the next.
 */
import * as THREE from "three";

export interface Sheet { size: [number, number]; /** The lights he was pictured by, and how strong the strongest of each. */ scale: Record<string, number>; fov: number; eye: [number, number, number]; at: [number, number, number]; far: number }
type Pictures = Record<string, THREE.Texture>;

async function picture(url: string): Promise<THREE.Texture> {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const t = new THREE.Texture((await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" })) as unknown as HTMLImageElement);
  t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export class Man {
  readonly scene = new THREE.Scene();
  /** What each light gives him just now, as the room's own are tinted. */
  readonly tint: { value: THREE.Vector3[] };
  readonly mesh: THREE.Mesh;
  readonly lights: string[];
  private readonly kept = new Map<string, Promise<Pictures>>();
  private readonly u: Record<string, THREE.IUniform>;
  private since = 9; private wanted = "";
  private constructor(private readonly url: string, readonly sheet: Sheet, first: string, p: Pictures) {
    const names = [...Object.keys(sheet.scale), "alpha"], both = (t: Pictures) => names.map((n) => t[n]!), n = names.length - 1;
    this.lights = names.slice(0, -1); this.tint = { value: this.lights.map(() => new THREE.Vector3()) };
    this.u = { tNow: { value: both(p) }, tNext: { value: both(p) }, uOver: { value: 1 }, uTint: this.tint, uScale: { value: this.lights.map((l) => sheet.scale[l]!) }, uBreath: { value: 0 }, uFade: { value: 1 } };
    this.wanted = first;
    const c = Man.from(sheet);
    const g = new THREE.BufferGeometry(), at: number[] = [], e = new THREE.Vector3(), ahead = new THREE.Vector3(0, 0, -1).transformDirection(c.matrixWorld);
    for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) { e.set(x, y, 0.5).unproject(c).sub(c.position).normalize(); e.multiplyScalar(sheet.far / e.dot(ahead)).add(c.position); at.push(e.x, e.y, e.z); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
    const sum = (t: string) => `vec4(${this.lights.map((_, i) => `lit(${t}[${i}], p, uScale[${i}]) * uTint[${i}]`).join(" + ")}, texture2D(${t}[${n}], p).r)`;
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        precision highp float; varying vec2 vUv; uniform sampler2D tNow[${n + 1}], tNext[${n + 1}]; uniform vec3 uTint[${n}]; uniform float uScale[${n}], uOver, uBreath, uFade;
        vec3 lit(sampler2D t, vec2 p, float s) { return pow(texture2D(t, p).rgb, vec3(2.2)) * s; }
        void main() {
          // His chest and head rise by a point or two as he breathes; his hands lie still on the table.
          vec2 p = vUv + vec2(0.0, uBreath * smoothstep(0.80, 0.50, vUv.y));
          vec4 a = ${sum("tNow")};
          if (uOver < 1.0) a = mix(a, ${sum("tNext")}, uOver);
          // Where the light comes through his hair and along his lace it is many times what the window gives: brought down, or it burns out.
          float most = max(a.r, max(a.g, a.b)), over = max(0.0, most - 0.30); if (over > 0.0) a.rgb *= (0.30 + over / (1.0 + over / 0.32)) / most;
          gl_FragColor = a * uFade;
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 1; this.scene.add(m);
  }

  /** The eye he was pictured by. */
  static from(s: Sheet): THREE.PerspectiveCamera {
    const c = new THREE.PerspectiveCamera(s.fov, s.size[0] / s.size[1], 0.1, 50); c.up.set(0, 0, 1); c.position.set(...s.eye); c.lookAt(...s.at); c.updateMatrixWorld(); c.updateProjectionMatrix(); return c;
  }
  static async load(url: string, first: string): Promise<Man> {
    const sheet = (await (await fetch(`${url}/sheet.json`)).json()) as Sheet, p = await Man.pictures(url, first, sheet), m = new Man(url, sheet, first, p);
    m.kept.set(first, Promise.resolve(p)); return m;
  }
  private static async pictures(url: string, look: string, s: Sheet): Promise<Pictures> {
    return Object.fromEntries(await Promise.all([...Object.keys(s.scale), "alpha"].map(async (l) => [l, await picture(`${url}/${look}.${l}.webp`)] as const)));
  }
  /** He again, in another picture of the same room, there as far as that picture is: one room fades into the next with him in both. */
  goingWith(fade: { value: number }): THREE.Mesh {
    const own = this.mesh.clone();
    own.onBeforeRender = () => { this.u.uFade!.value = fade.value; (own.material as THREE.ShaderMaterial).uniformsNeedUpdate = true; };
    return own;
  }
  /** Lit by so much of each light, by its name. */
  lit(by: (light: string) => THREE.Vector3): void { this.lights.forEach((l, i) => this.tint.value[i]!.copy(by(l))); }
  /** One of his pictures, to know his outline by. */
  async outline(look: string): Promise<THREE.Texture> { return (await this.ready(look)).alpha!; }
  /** Fetched before it is wanted. */
  ready(look: string): Promise<Pictures> { let p = this.kept.get(look); if (!p) this.kept.set(look, (p = Man.pictures(this.url, look, this.sheet))); return p; }

  async wear(look: string): Promise<void> {
    if (look === this.wanted) return;
    this.wanted = look; const p = await this.ready(look).catch(() => null);
    if (!p || this.wanted !== look) return;
    // If he is still coming to one look, it is taken as come to.
    if (this.since < TURN) this.u.tNow!.value = this.u.tNext!.value;
    this.u.tNext!.value = [...this.lights, "alpha"].map((n) => p[n]!); this.u.uOver!.value = 0; this.since = 0;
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
