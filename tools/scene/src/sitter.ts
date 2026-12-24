/**
 * A trial (`&ashby=1`, look.ts): Mr Ashby in his chair, seen from behind and to one side against the window, his face to the harbour. He is
 * one finished picture made from the talk's own eye, evenly lit and cut out, stood up at the distance of his chair, and lit here by the hour: the
 * window behind him gives him an edge and little else, the fire warms his back, and the candle, when it is lit, his near arm. He never moves.
 */
import * as THREE from "three";
import { UNFILM } from "./film.ts";

/** What each of the lamps gives him just now. */
export const onHim = { uSky: { value: new THREE.Vector3() }, uFire: { value: new THREE.Vector3() }, uCandle: { value: new THREE.Vector3() } };

/** Whether he is what is seen along a way of looking from the talk's own eye: by a small copy of his outline. */
export function outline(picture: THREE.Texture, from: THREE.PerspectiveCamera, /** Which of its four parts holds it. */ part = 3): (way: THREE.Vector3) => boolean {
  const w = 192, h = 108, c = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!, at = new THREE.Vector3();
  c.drawImage(picture.image as CanvasImageSource, 0, 0, w, h); const { data } = c.getImageData(0, 0, w, h);
  return (way) => {
    at.copy(way).add(from.position).project(from);
    const x = Math.floor(((at.x + 1) / 2) * w), y = Math.floor(((1 - at.y) / 2) * h);
    return at.z < 1 && x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + part]! > 100;
  };
}

/** `from`: where his picture was made from; `far`: how far off his chair stands; `fade`: that of the room he sits in. */
export function sitter(picture: THREE.Texture, from: THREE.PerspectiveCamera, far: number, fade: { value: number }): THREE.Mesh {
  const g = new THREE.BufferGeometry(), at: number[] = [], e = new THREE.Vector3();
  from.updateMatrixWorld(); const eye = from.position, ahead = new THREE.Vector3(0, 0, -1).transformDirection(from.matrixWorld);
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) { e.set(x, y, 0.5).unproject(from).sub(eye).normalize(); e.multiplyScalar(far / e.dot(ahead)).add(eye); at.push(e.x, e.y, e.z); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tHim: { value: picture }, uFade: fade, ...onHim },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      precision highp float; varying vec2 vUv; uniform sampler2D tHim; uniform float uFade; uniform vec3 uSky, uFire, uCandle;
      ${UNFILM}
      void main() {
        vec4 him = texture2D(tHim, vUv); if (him.a < 0.004) discard;
        vec3 c = unfilm(pow(him.rgb, vec3(2.2)));
        // Near his outline he turns away from us toward the window: more of the sky comes round him there, and most where he is highest.
        float in_ = 0.5 * textureLod(tHim, vUv, 4.0).a + 0.5 * textureLod(tHim, vUv, 5.5).a, edge = pow(clamp(1.0 - in_, 0.0, 1.0), 1.4) * smoothstep(0.86, 0.45, vUv.y);
        // The sky comes from the left of him, by the way he looks; the fire is behind our right shoulder.
        float left = textureLod(tHim, vUv + vec2(0.012, 0.0), 4.0).a - textureLod(tHim, vUv - vec2(0.012, 0.0), 4.0).a;
        vec3 l = uSky * (0.035 + edge * (0.75 + 1.6 * max(0.0, left))) + uFire * (0.55 + 0.9 * max(0.0, -left)) + uCandle * (0.35 + 1.2 * max(0.0, left)) * smoothstep(0.30, 0.85, vUv.y);
        gl_FragColor = vec4(c * l * him.a, him.a) * uFade;
      }`,
  }));
  m.renderOrder = 1; m.frustumCulled = false;
  return m;
}
