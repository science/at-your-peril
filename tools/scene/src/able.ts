/**
 * What the machine can draw (docs/design/the-public-site.md, "A machine with no graphics card"). The inn's room has a harbour alive behind it, and drawn by the computer's own
 * processor its first picture took 24 s, in which the page answered nothing. There the talk is told in its paintings alone, which want nothing of the room, and they are
 * drawn smaller, and at the last held still, where even they are too much. The rules are pure; `trial` asks the machine itself.
 */
import { PROCESSOR } from "../../deck/src/which-view.ts";

/** The trial's picture takes a card from under one to some four milliseconds, and a processor from 14 (twenty cores) to over 30 (two). */
export const TOO_LONG_MS = 9;

/** The paintings alone, and nothing of the room? `took`: how long the trial's picture was in drawing (ms); not asked for where the name tells. `?whole` has the room whatever it costs. */
export function alone(query: URLSearchParams, name: string | null, took: () => number): boolean {
  return !query.has("whole") && ((name !== null && PROCESSOR.test(name)) || took() > TOO_LONG_MS);
}

/** What draws, by its own name; null if the browser will not tell. */
export function nameOf(gl: WebGL2RenderingContext): string | null {
  const told = gl.getExtension("WEBGL_debug_renderer_info"); return String(gl.getParameter(told ? told.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "") || null;
}

const CORNERS = "#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }";
const WORK = "#version 300 es\nprecision highp float; uniform float k; out vec4 o; void main() { vec3 q = vec3(gl_FragCoord.xy * 0.01, k); float a = 0.0; for (int i = 0; i < 48; i++) { q = fract(q * 1.31 + 0.17) * 2.0 - 0.7; a += sin(q.x * q.y + q.z) * 0.02; } o = vec4(a, q.xy, 1.0); }";
/** A small picture that is all reckoning, drawn five times on a canvas of its own, and the quickest taken: what else the machine is at just then only makes one longer. Nought, if it cannot be tried. */
export function trial(): number {
  const c = document.createElement("canvas"); c.width = 640; c.height = 360;
  const gl = c.getContext("webgl2"); if (!gl) return 0;
  const p = gl.createProgram(), pixel = new Uint8Array(4); let best = Infinity;
  for (const [kind, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, WORK]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return 0;
  gl.useProgram(p);
  const k = gl.getUniformLocation(p, "k");
  // A pixel read back is what waits for the picture to be done.
  for (let i = 0; i < 5; i++) { const t = performance.now(); gl.uniform1f(k, i); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); best = Math.min(best, performance.now() - t); }
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return best;
}

/** How a painting is drawn on a machine that cannot keep up with it: smaller by steps, and then without its slow move. */
export class Easel {
  scale = 1;
  still = false;
  private late = 0;
  /** Told of each picture while it is moving, and how long since the last (s): true when it is to be drawn another way from now on. */
  drew(dt: number): boolean {
    if (this.still) return false;
    // A second of nothing but slow ones: a single one, long because a picture was being fetched, counts for a quarter of that.
    this.late = dt > 1 / 12 ? this.late + Math.min(dt, 0.25) : 0;
    if (this.late < 1) return false;
    this.late = 0;
    if (this.scale > 0.5) this.scale *= 0.7; else this.still = true;
    return true;
  }
}
