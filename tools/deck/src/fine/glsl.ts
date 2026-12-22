/** What the new view's shaders share (docs/design/the-naval-view.md). Everything here is GLSL ES 3.0. */

/**
 * Noise by arithmetic. The four hashes, h11, h21, h22 and h33, are David Hoskins's "Hash without Sine" (www.shadertoy.com/view/4djSRW), renamed:
 *
 * MIT License. Copyright (c) 2014 David Hoskins.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
 * CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
 * SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
export const NOISE = /* glsl */ `
  float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 h22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  vec3 h33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float n2(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float f2(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
  float f2s(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s * 1.14; }
`;

/** Where a direction lies in the panorama of the sky, and back: finer toward the horizon, where most of the looking is done. */
export const PANORAMA = /* glsl */ `
  vec2 panoOf(vec3 d) { return vec2(atan(d.x, -d.z) * 0.15915494 + 0.5, sqrt(max(asin(clamp(d.y, -1.0, 1.0)), 0.0) * 0.63661977)); }
  vec3 panoDir(vec2 uv) { float a = (uv.x - 0.5) * 6.2831853, e = uv.y * uv.y * 1.5707963; return vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); }
`;

/** The air: Rayleigh, haze and ozone, after Hillaire (2020), "A Scalable and Production Ready Sky and Atmosphere Rendering Technique". Kilometres.
 * The figures for the air and the step
 * that adds up each slice of it are his; the code was written from the method, but is close to his own sample (github.com/sebh/UnrealEngineSkyAtmosphere, MIT licence, copyright 2020 Epic Games, Inc.). */
export const AIR = /* glsl */ `
  const float RG = 6360.0, RT = 6460.0, PI = 3.14159265;
  const vec3 RAY = vec3(5.802, 13.558, 33.1) * 1e-3, OZ = vec3(0.650, 1.881, 0.085) * 1e-3;
  uniform float uHaze;
  void airAt(float h, out vec3 sr, out float sm, out vec3 ext) {
    float r = exp(-h / 8.0), m = exp(-h / 1.2) * uHaze;
    sr = RAY * r; sm = 3.996e-3 * m;
    ext = sr + vec3(sm + 0.44e-3 * m) + OZ * max(0.0, 1.0 - abs(h - 25.0) / 15.0);
  }
  float toShell(vec3 p, vec3 d, float R) {
    float b = dot(p, d), c = dot(p, p) - R * R, q = b * b - c;
    if (q < 0.0) return -1.0;
    q = sqrt(q);
    float a = -b - q;
    return a > 0.0 ? a : (-b + q > 0.0 ? -b + q : -1.0);
  }
  bool meetsEarth(vec3 p, vec3 d) { float b = dot(p, d), q = b * b - (dot(p, p) - RG * RG); return b < 0.0 && q > 0.0; }
  vec2 tranUv(float r, float mu) { return vec2(0.5 + 0.5 * sign(mu) * sqrt(abs(mu)), sqrt(clamp((r - RG) / (RT - RG), 0.0, 1.0))); }
`;
