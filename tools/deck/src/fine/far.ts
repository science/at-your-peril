/**
 * A sail not made out (docs/design/the-naval-view.md). The frame says only that there is a sail, how tall she shows and how she heads; the
 * page must tell no more. So she is one soft patch, tapering upward, with a hint of a hull under it: always seen flat, a little narrower
 * when she is end on. No masts, no yards, no edges to count.
 */
import * as THREE from "three";
import { DAYLIGHT, type Light } from "./light.ts";

/** The patch is made this tall (m), and the model it stands in is scaled to what is seen of her. */
export function farSail(tall: number, light: Light, air: { value: number }): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -0.03, 0, 1, -0.03, 0, 1, 1.03, 0, -1, 1.03, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...light.u, uAirOf: air, uTall: { value: tall } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTall; varying vec2 vOn; varying vec3 vAt;
      void main() {
        vec3 o = modelMatrix[3].xyz, d = cameraPosition - o, r = normalize(vec3(d.z, 0.0, -d.x)), fore = normalize(modelMatrix[0].xyz);
        float s = uTall * length(modelMatrix[1].xyz), wide = s * mix(0.40, 0.56, abs(dot(fore, r)));
        vOn = position.xy; vAt = o + r * position.x * wide + vec3(0.0, position.y * s, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      #define NO_SHADE
      #include <common>
      ${DAYLIGHT}
      varying vec2 vOn; varying vec3 vAt;
      void main() {
        vec2 px = fwidth(vOn); float y = vOn.y, up = clamp(y, 0.0, 1.0), soft = 0.07 + px.x;
        // Both edges alike, a little full, and the head narrow: a slope to one side would seem to say which way she heads.
        float half_ = 0.60 - 0.50 * pow(up, 1.45);
        float sail = (1.0 - smoothstep(half_ - soft, half_ + soft, abs(vOn.x))) * (1.0 - smoothstep(0.90 - px.y, 1.0 + px.y, y)) * smoothstep(0.02, 0.09, y);
        float hull = (1.0 - smoothstep(0.78 - soft, 0.78 + soft, abs(vOn.x))) * (1.0 - smoothstep(0.05, 0.075 + px.y, y));
        vec3 c = mix(vec3(0.62, 0.56, 0.45), vec3(0.10, 0.09, 0.07), hull) * (skyIrr(vec3(0.0, 0.5, 0.0)) + 0.25 * uSunE) / PI;
        gl_FragColor = vec4(airBetween(c, vAt), max(0.95 * sail, 0.75 * hull));
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = "far sail";
  return mesh;
}
