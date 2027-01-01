/**
 * What the god view writes and how it colours the night and the beach (night-and-boats.md, model 10; NB9): the
 * sky's band and its words, the tide's words, a boat's errand in words, and a lantern's look. Pure: tested in
 * test/viz.
 */
import type { Frame, LanternFrame, ShipFrame, SkyFrame } from "../../../src/inspect/frame.ts";

/** The band's colour across the top of the page, by the light. */
export const SKY_COLOR: Record<SkyFrame["band"], number> = { day: 0x8fc3e8, twilight: 0x5a5f9a, moonlit: 0x3b4a6b, dark: 0x0c1020 };

const round = (n: number) => Math.round(n);

/** The sky in one line: the band, the sun's height, and the moon up or down with how much of her is lit. */
export function skyText(sky: SkyFrame): string {
  const sun = sky.sun.altitude >= 0 ? `sun ${round(sky.sun.altitude)}° up` : `sun ${round(-sky.sun.altitude)}° below`;
  const lit = `${round(sky.moon.lit * 100)}% lit`;
  const moon = sky.moon.altitude > 0 ? `moon ${round(sky.moon.altitude)}° up, ${lit}` : `moon down, ${lit}`;
  return `${sky.band} · ${sun} · ${moon}`;
}

/** The tide in words: its height above chart datum and which way it is going. */
export function tideText(coast: NonNullable<Frame["coast"]>): string {
  return `tide ${coast.tide.height.toFixed(1)} m above datum, ${coast.tide.rising ? "rising" : "falling"}`;
}

const STAGE_WORDS: Record<string, string> = {
  embarking: "embarking", clearing: "clearing the side", pulling: "pulling", "lying-off": "lying off the surf",
  bailing: "bailing", beached: "on the beach", hauling: "hauling down to the water", "waiting-flood": "waiting for the flood",
  "shoving-off": "shoving off", "standing-out": "standing out from the shore",
};

const JOLLY_WORDS: Record<string, string> = { lowering: "being lowered", in: "pulling in", loading: "loading at the beach", out: "coming off", emptying: "alongside" };

const LEAVE_WORDS: Record<string, string> = { asks: "their officer waits for the captain's leave", again: "their officer waits for the captain's leave, refused once", refused: "refused, and their officer takes them back", given: "the captain's leave given" };

/** A boat's errand in words: "landing the passengers at the cove: pulling". */
export function errandText(e: NonNullable<ShipFrame["errand"]>): string {
  const what = e.how === "land" ? `landing ${e.party} at ${e.place}` : `taking off ${e.party} from ${e.place}`;
  const f = e.ferry, too = f ? ([["jolly boat", f.jolly], ["launch", f.launch]] as const).map(([n, b]) => (b ? `; the ${n} ${JOLLY_WORDS[b.stage] ?? b.stage}, ${b.load} in her` : "")).join("") : "";
  const sick = (k: "inBoat" | "aboard" | "beach") => (f?.hurt ? ` (${f.hurt[k]} hurt)` : "");
  return `${what}: ${STAGE_WORDS[e.stage] ?? e.stage}${f ? `; ${f.inBoat} in her${sick("inBoat")}, ${f.aboard} aboard us${sick("aboard")}, ${f.beach} on the beach${sick("beach")}${too}${f.leave ? `; ${LEAVE_WORDS[f.leave] ?? f.leave}` : ""}` : ""}`;
}

/** How a lantern is drawn: filled while it shows, a ring between flashes; green once answered. */
export function lanternLook(l: Pick<LanternFrame, "lit" | "answered">): { fill: boolean; color: number } {
  return { fill: l.lit, color: l.answered ? 0x9ec5a8 : 0xffd36a };
}

/** The signals of the last minute, a mark for each ship's: its call and its guns together, the place of the last of them, fading with its age (the-false-lights.md). */
export function signalMarks(flashes: NonNullable<Frame["nightSignals"]>["flashes"]): { x: number; y: number; words: string; color: number; alpha: number }[] {
  const by = new Map<string, typeof flashes>();
  for (const f of flashes) by.set(f.by, [...(by.get(f.by) ?? []), f]);
  return [...by].map(([name, all]) => {
    const last = all.reduce((a, b) => (b.age < a.age ? b : a)), guns = all.filter((f) => f.what === "gun").length, calls = all.filter((f) => f.what !== "gun").map((f) => f.what);
    const words = `${name}: ${[...calls, ...(guns ? [`${guns} gun${guns === 1 ? "" : "s"}`] : [])].join(", ")}`;
    return { x: last.x, y: last.y, words, color: calls.includes("blue light") ? 0x8fc4ff : 0xffb35a, alpha: Math.max(0.25, 1 - last.age / 70) };
  });
}
