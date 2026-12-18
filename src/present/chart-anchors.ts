/**
 * Her anchors on the chart (anchoring.md, A11; the coordinator, 2026-12-17): each pencilled where the master reckoned
 * it went down (`AnchorState.pencilled`: his reckoning of her, and the anchor's bearing and distance from her as seen),
 * and for one she rides to, the swinging circle drawn round it and the least water within it at the coming low water,
 * by the chart's soundings and the tide tables (`swingRoom` about the pencilled point, not the anchor's true place).
 * An anchor being laid out is pencilled at the spot ordered. What the god view's Ground tackle panel shows from the
 * truth, the chart shows from what the master knows.
 */
import { toLatLon } from "../core/geo.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { swingRoom, tackleOf } from "../orders/anchors.ts";
import { ours, type World } from "../orders/world.ts";
import { anchorName, FATHOM } from "../ship/ground-tackle.ts";
import { clockTime } from "./text.ts";

export interface ChartAnchor {
  name: string;
  state: "riding" | "laid-out" | "laying-out" | "slipped";
  lat: number;
  lon: number;
  /** Riding: the swinging circle's radius (m), the least water within it at the coming low water (fathoms), where
   * that is, and the time of that low water. */
  radius?: number;
  least?: number;
  shoal?: { lat: number; lon: number };
  lowWhen?: string;
}

const deg = (x: number) => Math.round(x * 1e6) / 1e6;

/** Our anchors in use as the chart shows them; undefined with none. */
export function chartAnchors(world: World): ChartAnchor[] | undefined {
  const v = ours(world);
  if (!v.cls.groundTackle) return undefined;
  const ll = (p: { x: number; y: number }) => { const g = toLatLon(world.origin, p); return { lat: deg(g.lat), lon: deg(g.lon) }; };
  const out: ChartAnchor[] = [];
  for (const a of tackleOf(v)) {
    const name = anchorName(a.id);
    if (a.where === "down" && a.pencilled) {
      if (a.lead) { out.push({ name, state: "laid-out", ...ll(a.pencilled) }); continue; }
      const room = swingRoom(world, v, a, a.pencilled);
      out.push({
        name, state: "riding", ...ll(a.pencilled), radius: Math.round(room.radius),
        least: Math.round((room.least / FATHOM) * 4) / 4, shoal: ll(room.at), lowWhen: clockTime(room.lowAt),
      });
    } else if (a.where === "slipped" && a.pencilled) {
      out.push({ name, state: "slipped", ...ll(a.pencilled) });
    } else if (a.where === "laying-out" && a.work?.kind === "lay-out") {
      // The spot ordered: her reckoned place and the bearing and distance the captain gave.
      const r = reckonedOf(world), s = v.ship, to = a.work.to;
      out.push({ name, state: "laying-out", ...ll({ x: r.x + to.x - s.x, y: r.y + to.y - s.y }) });
    }
  }
  return out.length ? out : undefined;
}
