/** The harbour as it is seen from the place of a staged still (../shots.json), for its window panes: drawn by the page's own harbour, read back for ../panes.ts. */
import * as THREE from "three";

interface Draws { draw(camera: THREE.PerspectiveCamera, seconds: number, hour: number, dt: number, w: number, h: number): THREE.Texture }
export interface Place { eye: [number, number, number]; at: [number, number, number]; fov: number }

/** The picture's rows from the bottom, eight bits to a colour, each the square root of its light; in base64. */
export function photograph(r: THREE.WebGLRenderer, port: Draws, v: Place, hour: number, seconds: number, w = 1920, h = 1080): string {
  const c = new THREE.PerspectiveCamera(v.fov, w / h, 0.05, 100); c.up.set(0, 0, 1); c.position.set(...v.eye); c.lookAt(...v.at); c.updateMatrixWorld();
  // Drawn some times over: its sky and its light come a piece at a time.
  let t = port.draw(c, seconds, hour, 0, w, h); for (let i = 1; i < 24; i++) t = port.draw(c, seconds + i * 0.04, hour, 0.04, w, h);
  const into = new THREE.WebGLRenderTarget(w, h), was = r.getRenderTarget(), scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: t } }, vertexShader: "varying vec2 p; void main() { p = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying vec2 p; uniform sampler2D t; void main() { gl_FragColor = vec4(sqrt(clamp(texture2D(t, p).rgb, 0.0, 1.0)), 1.0); }" })));
  scene.children[0]!.frustumCulled = false; r.setRenderTarget(into); r.render(scene, new THREE.Camera());
  const b = new Uint8Array(w * h * 4); r.readRenderTargetPixels(into, 0, 0, w, h, b); r.setRenderTarget(was); into.dispose();
  let s = ""; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(s);
}
