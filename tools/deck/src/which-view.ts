/**
 * Which view of the deck opens (T201; the user, 2026-12-22: the new one, and keep the old). The new one (docs/design/the-naval-view.md) opens at
 * the plain address, and the old at `?view=old`. Where the new one cannot be drawn the old one opens by itself and says why. Pure but for `cardOf`.
 */
import { wordsFor } from "./site.ts";

export interface Card { webgl2: boolean; /** Those of `NEEDS` it has. */ extensions: readonly string[]; /** What it calls itself; null if the browser will not tell. */ name: string | null }
export interface Choice { view: "new" | "old" | "none"; /** What to tell the player, when it is not what the address asked for. */ why?: string }

/** What the new view cannot do without, and the old can: pictures that hold light of any strength, and the reading of such a picture smoothly between its points. */
export const NEEDS = ["EXT_color_buffer_float", "OES_texture_float_linear"] as const;
/** Names of what draws when there is no graphics card: the computer's own processor. */
export const PROCESSOR = /swiftshader|llvmpipe|softpipe|software|basic render/i;

const OLDER = "This is the older view of the deck.";
const FAILED = {
  error: `${OLDER} The new one stopped as it was starting on this computer.`,
  shader: `${OLDER} This computer's graphics driver would not take part of the new one.`,
  lost: `${OLDER} The new one was more than this computer's graphics card could hold.`,
} as const;
export type Failure = keyof typeof FAILED;
export const because = (f: Failure): string => FAILED[f];

export function chooseView(search: string, card: Card): Choice {
  const q = new URLSearchParams(search), asked = q.get("view");
  if (!card.webgl2) return { view: "none", why: `The deck cannot be drawn: this browser has no WebGL 2, or it is switched off.${wordsFor(" The game goes on in the terminal, and in the god view at the address without /deck/.", " Another browser may do, or this one with its hardware acceleration switched on.")}` };
  if (asked === "old") { const f = q.get("because"); return f !== null && Object.hasOwn(FAILED, f) ? { view: "old", why: FAILED[f as Failure] } : { view: "old" }; }
  const lacks = NEEDS.filter((n) => !card.extensions.includes(n));
  if (lacks.length) return { view: "old", why: `${OLDER} This computer's graphics cannot draw the new one (it lacks ${lacks.join(" and ")}).` };
  // Drawn by the processor the new view takes seconds, or tens of them, for one picture. Asked for by name it is given all the same.
  if (asked !== "new" && !q.has("quality") && card.name && PROCESSOR.test(card.name)) return { view: "old", why: `${OLDER} The browser found no graphics card, and without one the new view is too slow to play. To see it all the same, add ?view=new to the address${wordsFor("", " of this page")}.` };
  return { view: "new" };
}

/** The address to go to when the new view has failed as it started: the same, but for the old view, and why. */
export function instead(search: string, f: Failure): string {
  const q = new URLSearchParams(search); q.delete("view"); q.delete("because"); q.set("view", "old"); q.set("because", f); return `?${q}`;
}

/** What this browser can draw with, asked of a canvas of its own that is then let go. */
export function cardOf(): Card {
  const gl = document.createElement("canvas").getContext("webgl2"); if (!gl) return { webgl2: false, extensions: [], name: null };
  const told = gl.getExtension("WEBGL_debug_renderer_info"), card = { webgl2: true, extensions: NEEDS.filter((n) => gl.getExtension(n)), name: String(gl.getParameter(told ? told.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "") || null };
  gl.getExtension("WEBGL_lose_context")?.loseContext(); return card;
}
