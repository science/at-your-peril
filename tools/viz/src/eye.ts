/**
 * The captain's-eye setting and the one-frame mode (the-opposing-captain.md, P6). Pure, so it can be
 * unit tested.
 *
 * - **The captain's eye** leaves out everything a player could not know: the opposing captain's mind
 *   (the panel, the chart layer, the inspector's copy of it), the prediction ghost, and the batteries' states and
 *   the raid ashore (BA9j). With it, a
 *   picture is fair to play from; without it, the same picture is for review.
 * - **The one-frame mode:** the page opened with `?recording=<url>&t=<seconds>&eye=1` loads that
 *   god-view recording, shows the frame at that game time, and needs no game running. The play
 *   harness captures it as a PNG with each move.
 */
import type { ShipFrame } from "../../../src/inspect/frame.ts";
import type { Layers } from "./render.ts";

/** The layers that show what only the god view knows of the enemy. */
export const ENEMY_LAYERS = ["mind", "ghost", "batteries"] as const satisfies readonly (keyof Layers)[];

/** The layers drawn: as set, less the enemy's under the captain's eye. */
export function shownLayers(layers: Layers, captainsEye: boolean): Layers {
  if (!captainsEye) return layers;
  const out: Layers = { ...layers };
  for (const k of ENEMY_LAYERS) out[k] = false;
  return out;
}

/** The panels for the enemy's mind are shown only outside the captain's eye. */
export function mindPanelShown(captainsEye: boolean): boolean {
  return !captainsEye;
}

/** A ship as the inspector shows it: without her captain's mind under the captain's eye. */
export function shownShip(ship: ShipFrame, captainsEye: boolean): ShipFrame {
  if (!captainsEye || !ship.mind) return ship;
  const { mind: _mind, ...rest } = ship;
  return rest;
}

export interface PageParams {
  /** A god-view recording to open at once (the one-frame mode). */
  recording: string | null;
  /** The game time to show (s); the recording's last frame if absent. */
  t: number | null;
  captainsEye: boolean;
  /** Hide the side panels and the timeline: the map alone, for a picture. */
  bare: boolean;
}

/** The page's query string read. */
export function pageParams(search: string): PageParams {
  const q = new URLSearchParams(search);
  const t = q.get("t");
  const flag = (k: string) => q.has(k) && q.get(k) !== "0" && q.get(k) !== "false";
  return { recording: q.get("recording"), t: t !== null && Number.isFinite(Number(t)) ? Number(t) : null, captainsEye: flag("eye"), bare: flag("bare") };
}
