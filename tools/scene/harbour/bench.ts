/** The bench for the inn's harbour (T208): the harbour alone, in a black window, from chosen eyes. `window.shot(...)` draws one picture; see shoot.mts. */
import * as THREE from "three";
import { Pass } from "../../deck/src/fine/pass.ts";
import { CARD } from "../src/harbour/near.ts";
import { Harbour, type HarbourWord } from "../src/harbour/harbour.ts";
import { placed, WINDOW } from "../src/harbour/place.ts";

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
/**
 * The near roofs alone, evenly lit from a grey sky with no sun, on green: what a painter is given to paint the card at the window from (harbour/near.ts).
 * The eye is level, and the picture taken low by shifting the lens, so that what is upright stays so. `off` is as far out as is drawn (m).
 */
function near(w: number, h: number, off: number, across: number, top: number): string {
  const H = harbour as unknown as { scene: THREE.Scene; day(hour: number, dt: number): void; sky: { u: { uSunE: { value: THREE.Vector3 } } }; lit: { u: Record<string, THREE.IUniform> }; look: { show: Pass }; lamp: THREE.DirectionalLight };
  const town = H.scene.children.find((o) => o.renderOrder === -30)!, mesh = town.children[0] as THREE.Mesh, g = mesh.geometry, all = g.index!, P = g.getAttribute("position"), out = placed(0, 1), kept: number[] = [];
  const d = (i: number) => P.getX(i) * out.x + P.getZ(i) * out.z;
  for (let i = 0; i < all.count; i += 3) { const t = [all.getX(i), all.getX(i + 1), all.getX(i + 2)]; if (t.every((k) => d(k) < off)) kept.push(...t); }
  const shown = H.scene.children.map((o) => o.visible), day = H.day; H.scene.children.forEach((o) => { o.visible = o === town || o === H.lamp || o === H.lamp.target; });
  g.setIndex(kept); mesh.castShadow = false; const glare = H.look.show.u.uGlareK!.value;
  H.day = function (hour, dt) { day.call(this, hour, dt); H.sky.u.uSunE.value.set(0, 0, 0); H.look.show.u.uGlareK!.value = 0; (H.look.show.u.uShown!.value as number) *= 5.5; (H.look.show.u.uBalance!.value as THREE.Vector3).set(1.16, 1, 0.86); H.look.show.u.uGrey!.value = 0; };
  r.setPixelRatio(1); r.setSize(w, h); camera.near = 0.05; camera.far = 100; camera.up.set(0, 0, 1); camera.position.set(...CARD.eye); camera.lookAt(CARD.eye[0], 9, CARD.eye[2]); camera.updateMatrixWorld();
  const tall = (2 * across * h) / w, n = 0.05; camera.projectionMatrix.makePerspective(-across * n, across * n, top * n, (top - tall) * n, n, 100); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  // The harbour takes the eye's lens by its measures and not by its matrix: a wider upright picture, of which this is the lower part.
  camera.fov = (2 * Math.atan(tall / 2) * 180) / Math.PI; camera.aspect = w / h; camera.setViewOffset(w, h, 0, ((tall / 2 - top) / tall) * h, w, h);
  const was = r.setClearColor.bind(r), clear = (c: number): Uint8Array => { r.setClearColor = ((_: number, a: number) => was(c, a)) as never; harbour.set("quiet"); let t!: THREE.Texture; for (let i = 0; i < 8; i++) t = harbour.draw(camera, 20 + i * 0.03, 13, 0.016, w, h); show.u.uIn!.value = t; show.u.uMask!.value = false; show.to(r, null); const b = new Uint8Array(w * h * 4), gl = r.getContext(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
  const dark = clear(0x000000), light = clear(0xffffff); r.setClearColor = was as never;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!, im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((h - 1 - j) * w + i) * 4, o = (j * w + i) * 4, hole = light[a + 1]! - dark[a + 1]! > 60; im.data[o] = hole ? 0 : dark[a]!; im.data[o + 1] = hole ? 255 : dark[a + 1]!; im.data[o + 2] = hole ? 0 : dark[a + 2]!; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); g.setIndex(all); mesh.castShadow = true; H.scene.children.forEach((o, i) => { o.visible = shown[i]!; }); H.day = day; H.look.show.u.uGlareK!.value = glare; camera.clearViewOffset();
  return c.toDataURL("image/png");
}
const from = performance.now(); harbour = await Harbour.load(r, "../harbour/", new URLSearchParams(location.search).get("roofs") ?? undefined); Object.assign(window, { near, shot, timed, harbour, loaded: performance.now() - from, info: r.info });
