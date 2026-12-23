/** The bench for the inn's harbour (T208): the harbour alone, in a black window, from chosen eyes. `window.shot(...)` draws one picture; see shoot.mts. */
import * as THREE from "three";
import { Pass } from "../../deck/src/fine/pass.ts";
import { Harbour, type HarbourWord } from "../src/harbour/harbour.ts";
import { WINDOW } from "../src/harbour/place.ts";

const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; document.body.append(r.domElement);
const show = new Pass(/* glsl */ `uniform sampler2D uIn; uniform mat4 uBack; uniform vec3 uEye; uniform bool uMask;
  void main() { vec3 c = texture(uIn, vUv).rgb; c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    vec4 p = uBack * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 d = p.xyz / p.w - uEye, q = uEye + d * ((${WINDOW.y.toFixed(2)} - uEye.y) / d.y); if (uMask && uEye.y < 2.0 && (d.y < 0.0 || q.x < ${WINDOW.x0.toFixed(2)} || q.x > ${WINDOW.x1.toFixed(2)} || q.z < ${WINDOW.z0.toFixed(2)} || q.z > ${WINDOW.z1.toFixed(2)})) c = vec3(0.02);
    out0 = vec4(c, 1.0); }`, { uIn: { value: null }, uBack: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uMask: { value: true } });
export interface Shot { word: HarbourWord; seconds: number; hour: number; eye: [number, number, number]; look: [number, number]; fov: number; w: number; h: number; mask?: boolean }
let harbour: Harbour; const camera = new THREE.PerspectiveCamera();
function shot(s: Shot, dt = 0.016): void {
  r.setPixelRatio(1); if (r.domElement.width !== s.w || r.domElement.height !== s.h) r.setSize(s.w, s.h);
  camera.fov = s.fov; camera.aspect = s.w / s.h; camera.near = 0.05; camera.far = 100; camera.up.set(0, 0, 1); camera.position.set(...s.eye); const a = (s.look[0] * Math.PI) / 180, e = (s.look[1] * Math.PI) / 180; camera.lookAt(s.eye[0] + Math.sin(a) * Math.cos(e), s.eye[1] + Math.cos(a) * Math.cos(e), s.eye[2] + Math.sin(e)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  harbour.set(s.word); const t = harbour.draw(camera, s.seconds, s.hour, dt, s.w, s.h); show.u.uIn!.value = t; (show.u.uBack!.value as THREE.Matrix4).multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); (show.u.uEye!.value as THREE.Vector3).copy(camera.position); show.u.uMask!.value = s.mask ?? true; show.to(r, null);
}
/** The card's time for the harbour's own picture (ms, the middle and the least of `n`; the middle suffers from whatever else the card is doing). */
async function timed(s: Shot, n = 60): Promise<{ card: number; least: number; page: number }> {
  const gl = r.getContext() as WebGL2RenderingContext, ext = gl.getExtension("EXT_disjoint_timer_query_webgl2") as { TIME_ELAPSED_EXT: number }, card: number[] = [], page: number[] = []; for (let i = 0; i < 12; i++) shot({ ...s, seconds: s.seconds + i / 60 });
  for (let i = 0; i < n; i++) { const q = gl.createQuery()!; gl.beginQuery(ext.TIME_ELAPSED_EXT, q); const b = performance.now(); shot({ ...s, seconds: s.seconds + (12 + i) / 60 }); page.push(performance.now() - b); gl.endQuery(ext.TIME_ELAPSED_EXT); while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) await new Promise((ok) => setTimeout(ok, 1)); card.push(gl.getQueryParameter(q, gl.QUERY_RESULT) as number / 1e6); }
  const mid = (l: number[]) => Math.round(l.sort((x, y) => x - y)[l.length >> 1]! * 100) / 100; return { card: mid(card), least: Math.round(Math.min(...card) * 100) / 100, page: mid(page) };
}
const from = performance.now(); harbour = await Harbour.load(r, "../harbour/"); Object.assign(window, { shot, timed, harbour, loaded: performance.now() - from, info: r.info });
