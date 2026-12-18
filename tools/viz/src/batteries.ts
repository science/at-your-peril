/**
 * What the god view draws of the batteries and the raid (batteries.md, model 11; BA9j): each battery's arc out to its
 * reach, coloured by its state, its words, and the raid against it in a line. Pure: tested in test/viz/batteries.test.ts;
 * the drawing is in render.ts.
 */
import type { BatteryFrame, RaidFrame } from "../../../src/inspect/frame.ts";

/** A battery's colour by its state: grey quiet, yellow alarmed, orange manned, red firing, violet driven off, slate silenced. */
export const BATTERY_COLOR: Record<BatteryFrame["state"], number> = {
  quiet: 0x9fb8c8, alarmed: 0xffd166, manned: 0xffa94d, firing: 0xff6b6b, slackened: 0xb197fc, silenced: 0x5c7c8a,
};

const STATE_WORDS: Record<BatteryFrame["state"], string> = {
  quiet: "quiet", alarmed: "alarmed", manned: "manned", firing: "firing", slackened: "driven from its guns", silenced: "silenced",
};

/** A battery in one line: its name, state, guns served, men down and its furnace. */
export function batteryText(b: BatteryFrame): string {
  const served = b.guns.filter((g) => g.state === "served").length;
  const parts = [`${b.name}: ${STATE_WORDS[b.state]}`, `${served} of ${b.guns.length} guns served`];
  const other = b.guns.filter((g) => g.state !== "served").map((g) => g.state);
  if (other.length) parts[1] += ` (${[...new Set(other)].map((s) => `${other.filter((x) => x === s).length} ${s}`).join(", ")})`;
  if (b.down) parts.push(`${b.down} of ${b.gunners} down`);
  if (b.furnace) parts.push(`furnace ${b.furnace}`);
  return parts.join(" · ");
}

/** The battery's arc out to its reach, as points in the world's frame: its middle, then the arc from left to right. */
export function arcPoints(b: Pick<BatteryFrame, "x" | "y" | "facing" | "arc" | "reach">, steps = 24): { x: number; y: number }[] {
  const pts = [{ x: b.x, y: b.y }];
  for (let i = 0; i <= steps; i++) {
    const brg = ((b.facing - b.arc + (2 * b.arc * i) / steps) * Math.PI) / 180;
    pts.push({ x: b.x + b.reach * Math.sin(brg), y: b.y + b.reach * Math.cos(brg) });
  }
  return pts;
}

const STAGE_WORDS: Record<RaidFrame["stage"], string> = {
  boats: "in the boats", climbing: "climbing", assault: "storming it", work: "at the guns", down: "coming down",
  beach: "on the beach", over: "over",
};

/** The raid in one line: where the party is, its men left, and the troops' clock. */
export function raidText(r: RaidFrame): string {
  const where = r.stage === "boats" || r.stage === "climbing" || r.stage === "beach" ? `${STAGE_WORDS[r.stage]} (${r.place})` : STAGE_WORDS[r.stage];
  const troops = r.troops === "up" ? "troops up" : r.troops === "marching" ? `troops up in ${Math.max(0, Math.ceil((r.troopsIn ?? 0) / 60))} min` : "troops quiet";
  return `raid to ${r.work}: ${where} · ${r.men - r.lost} of ${r.men} men${r.discovered ? " · discovered" : ""} · ${troops}`;
}
