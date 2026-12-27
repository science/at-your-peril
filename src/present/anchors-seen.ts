/**
 * Her anchors as the captain knows them (anchoring.md, A11; the coordinator, 2026-12-17: the user plays from the deck
 * and the chart). The slate's lines (which anchors she rides to, the scope, and "riding hard" or "driving" once the
 * master has said so), and what the deck draws: each cable as it leads from her (its bearing, seen; how much is out
 * and the depth, by the master's tally and the lead), a slipped cable's buoy, and the spot an anchor is being laid
 * out to (as ordered). Nothing here is truth the captain could not have: where an anchor lies on the bottom is the
 * chart's business, by the master's reckoning (chart-anchors.ts).
 */
import { bearingTo } from "../core/relative.ts";
import { numberWords } from "../core/words.ts";
import { depthAt } from "../coast/coast.ts";
import { comingUp, holdingOf, tackleOf, type AnchorState } from "../orders/anchors.ts";
import { endOf } from "../orders/tow.ts";
import type { Vessel, World } from "../orders/world.ts";
import { anchorName, FATHOM } from "../ship/ground-tackle.ts";

/** One anchor's cable or buoy, for the deck to draw. Offsets from our ship (m east, m north). */
export interface AnchorSeen {
  name: string;
  state: "riding" | "laid-out" | "laying-out" | "slipped";
  /** Down: where its cable comes in (the hawse, or a stern port), the bearing it leads away on (deg true), the
   * length out and the depth by the lead (m). */
  lead?: "bow" | "stern";
  bearing?: number;
  out?: number;
  depth?: number;
  /** How taut it stands (0 slack to 1 straining), as the master on deck judges the strain against what it holds. */
  taut?: number;
  /** Being laid out: the boat carrying it (her id, as in the frame's things). */
  boat?: string;
  /** Slipped: its buoy; being laid out: the spot ordered. */
  dx?: number;
  dy?: number;
}

export interface AnchorsSeen {
  /** The slate's lines, in order: riding, slipped, laid out. */
  slate: string[];
  gear: AnchorSeen[];
}

/** Her anchors in use as the captain knows them; undefined with none in use. */
export function anchorsSeen(world: World, v: Vessel): AnchorsSeen | undefined {
  if (!v.cls.groundTackle) return undefined;
  const tackle = tackleOf(v);
  const riding = tackle.filter((a) => a.where === "down" && !a.lead && a.at);
  const slipped = tackle.filter((a) => a.where === "slipped" && a.buoy);
  const laid = tackle.filter((a) => (a.where === "down" && a.lead && a.at) || a.where === "laying-out");
  const up = comingUp(world, v), free = up && up.stage !== "hove in" ? [`${capital(anchorName(up.id))} weighing: ${up.stage === "a-weigh" ? "off the bottom" : "up at the bow, being secured"}`] : [];
  if (!riding.length && !slipped.length && !laid.length && !free.length) return undefined;
  const s = v.ship;
  const slate = [
    ...riding.map((a) => `Riding to ${anchorName(a.id)}: ${fathoms(a.out)} veered, ${scopeWords(world, a)}${reported(world, a)}${up?.stage === "hove in" && up.id === a.id ? "; weighing" : ""}`),
    ...free,
    ...slipped.map((a) => `${capital(anchorName(a.id))} slipped and buoyed`),
    ...laid.map((a) => a.where === "laying-out"
      ? `${capital(anchorName(a.id))} being laid out ${aheadOrAstern(a)}`
      : `${capital(anchorName(a.id))} laid out ${a.lead === "stern" ? "astern" : "ahead"}: ${fathoms(a.out)} out`),
  ];
  const cable = (a: AnchorState, state: AnchorSeen["state"]): AnchorSeen => {
    const lead = a.lead === "stern" ? "stern" : "bow", from = endOf(v, lead);
    const taut = a.bitten ? Math.round(Math.min(1, (a.watch ?? 0) / Math.max(1, holdingOf(world, v, a))) * 20) / 20 : 0;
    return { name: anchorName(a.id), state, lead, bearing: bearingTo(from, a.at!), out: a.out, depth: Math.max(0, depthAt(world, a.at!)), taut };
  };
  const gear: AnchorSeen[] = [
    ...riding.map((a) => cable(a, "riding")),
    ...slipped.map((a) => ({ name: anchorName(a.id), state: "slipped" as const, dx: a.buoy!.x - s.x, dy: a.buoy!.y - s.y })),
    ...laid.map((a) => {
      if (a.where !== "laying-out") return cable(a, "laid-out");
      const w = a.work?.kind === "lay-out" ? a.work : undefined;
      return {
        name: anchorName(a.id), state: "laying-out" as const, ...(w ? { lead: w.lead === "stern" ? "stern" as const : "bow" as const, dx: w.to.x - s.x, dy: w.to.y - s.y } : {}),
        ...(w?.boat ? { boat: w.boat } : {}),
      };
    }),
  ];
  return { slate, gear };
}

const fathoms = (m: number): string => { const n = Math.max(1, Math.round(m / FATHOM)); return `${numberWords(n)} fathom${n === 1 ? "" : "s"}`; };

/** The scope as so many times the depth, by the lead at the anchor. */
function scopeWords(world: World, a: AnchorState): string {
  const d = depthAt(world, a.at!);
  if (d <= 0.5) return "in no water to speak of";
  return `${numberWords(Math.max(1, Math.round(a.out / d)))} times the depth`;
}

/** What the master has reported of her riding to it: driving (told), or riding hard (his finding raised). */
function reported(world: World, a: AnchorState): string {
  if (a.toldDrag && a.dragging) return "; dragging";
  const hard = world.officers.findings.some((f) => f.kind === "riding-hard" && f.dueAt <= world.t && (f.matter === a.id || f.matter?.endsWith(`|${a.id}`)));
  return hard ? "; riding hard" : "";
}

function aheadOrAstern(a: AnchorState): string {
  return a.work?.kind === "lay-out" ? (a.work.lead === "stern" ? "astern" : "ahead") : "";
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
