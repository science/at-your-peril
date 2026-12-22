/** One shader drawn over the whole of a target: the sums the card does for the sky, the sea and the finishing of the picture. */
import * as THREE from "three";

const tri = new THREE.BufferGeometry();
tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export type Uniforms = Record<string, { value: unknown }>;

export class Pass {
  readonly material: THREE.RawShaderMaterial;
  private readonly scene = new THREE.Scene();
  constructor(fragment: string, readonly u: Uniforms, o: { outs?: number; blending?: THREE.Blending } = {}) {
    this.material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, blending: o.blending ?? THREE.NoBlending,
      vertexShader: "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DArray;\nin vec2 vUv;\n${Array.from({ length: o.outs ?? 1 }, (_, i) => `layout(location = ${i}) out vec4 out${i};`).join("\n")}\n${fragment}`,
    });
    const m = new THREE.Mesh(tri, this.material);
    m.frustumCulled = false;
    this.scene.add(m);
  }
  to(r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget | null, layer = 0): void {
    const auto = r.autoClear, shadows = r.shadowMap.autoUpdate;
    r.autoClear = false;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(target, layer);
    r.render(this.scene, eye);
    r.autoClear = auto;
    r.shadowMap.autoUpdate = shadows;
  }
}

export function target(w: number, h: number, o: THREE.RenderTargetOptions = {}): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o });
}
