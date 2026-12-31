/**
 * What the god view writes beside another vessel (T29): her name, the colours she flies, what she takes
 * us for, a prize's orders and her guns holding, as one block of lines, so that the blocks of ships in
 * close action can be laid out clear of each other (src/core/labels.ts). Pure: tested in test/viz.
 */
import { alertLine, byUrgency, type Alert } from "../../../src/present/alerts.ts";
import type { AnchorFrame, Frame, ShipFrame } from "../../../src/inspect/frame.ts";

type Words = Pick<ShipFrame, "name" | "tag" | "struck" | "colours" | "nation" | "convoy" | "prize" | "holding" | "going" | "patrol">;
const GOING: Record<NonNullable<ShipFrame["going"]>, string> = { sail: "under sail", oars: "under oars", lying: "lying on her oars", tow: "in tow" };

/**
 * The colours she flies, empty when she shows none. False when they are not her nation's, unless she is
 * a prize of ours: a taken ship wears her captor's colours over her own, and they are true.
 */
export function coloursText(f: Partial<Pick<ShipFrame, "colours" | "nation" | "prize">>): string {
  if (!f.colours) return "";
  const own = (f.nation ?? "british") === f.colours || (!!f.prize && f.colours === "british");
  return `${f.colours === "french" ? "French" : "British"} colours${own ? "" : " (false)"}`;
}

export const COLOURS_COLOR: Record<string, number> = { french: 0x7aa7ff, british: 0xff7a7a };
const NAME = 0xc9d6de, FRIEND = 0x9ec5a8, ENEMY = 0xe07a5f, HOLD = 0xe0b04f, STRUCK = 0xf2e8c9;

/** A struck vessel's own boat hailed for (T168): her name, where she is in her errand and how she goes. */
export function herBoatText(b: { name: string; stage: string; going: "oars" | "lying" | "sail" }): string {
  return `${b.name}: ${b.stage}, ${GOING[b.going]}`;
}

/** Her lines, each with its colour: her name first. */
export function vesselLines(f: Partial<Words> & { name: string }): { text: string; color: number }[] {
  // Her letter in our book first, while she is a stranger to us (T150).
  const lines = [{ text: f.tag ? `${f.tag} · ${f.name}` : f.name, color: NAME }];
  // Struck, our prize or ruled beaten, the truth, in its own colour (T154).
  if (f.struck) lines.push({ text: f.struck, color: STRUCK });
  // A boat: how she goes (T167).
  if (f.going) lines.push({ text: GOING[f.going], color: NAME });
  const flies = coloursText(f);
  if (flies) lines.push({ text: flies, color: COLOURS_COLOR[f.colours!] ?? NAME });
  // The first command: what she takes us for, and what she is doing.
  if (f.convoy) {
    const c = f.convoy;
    const sure = c.master && c.sure !== undefined ? ` (${c.master} master, ${Math.round(c.sure * 100)}% sure we're French)` : "";
    const doing = [c.doing ?? c.state, c.signal].filter(Boolean).join("; ");
    lines.push({ text: `takes us for ${c.believes === "friend" ? "a friend" : "an enemy"}${sure}${doing ? `; ${doing}` : ""}`, color: c.believes === "enemy" ? ENEMY : FRIEND });
  }
  // A prize of ours: her prize master's orders (signalling-prizes.md).
  if (f.prize) lines.push({ text: f.prize.doing, color: FRIEND });
  // The patrol lugger's commander (the-patrol-lugger.md).
  if (f.patrol) lines.push({ text: f.patrol, color: ENEMY });
  // Her guns holding for a friend in the line (the-convoy-and-the-summons.md, 7).
  if (f.holding) lines.push({ text: `guns holding: ${f.holding.name} in the line`, color: HOLD });
  return lines;
}

/**
 * The most characters a line of a vessel out of sight keeps before its ellipsis (T32; T59, the user's
 * own measure, "takes us for a fr…"): her block at the edge says who she is without covering the view.
 */
export const SHORT = 17;

/**
 * Her lines cut short for a vessel out of sight (T32, T59): a line longer than SHORT is cut at SHORT
 * characters, mid-word if that is where it falls, and ends in an ellipsis. Colours are kept.
 */
export function shortLines(lines: readonly { text: string; color: number }[]): { text: string; color: number }[] {
  return lines.map((l) => (l.text.length <= SHORT ? { ...l } : { text: `${l.text.slice(0, SHORT).trimEnd()}…`, color: l.color }));
}

/** A part of the map covered by a panel over it (the HUD, the legend), in screen pixels from the map's top left. */
export interface Covered { x: number; y: number; w: number; h: number }

/**
 * Whether a place on the screen is out of sight (T32, T59): outside the view, or under a panel that
 * covers the map there. A vessel there gets the short block.
 */
export function offView(at: { x: number; y: number }, view: { width: number; height: number; covered?: readonly Covered[] }): boolean {
  if (at.x < 0 || at.y < 0 || at.x > view.width || at.y > view.height) return true;
  return (view.covered ?? []).some((r) => at.x >= r.x && at.x <= r.x + r.w && at.y >= r.y && at.y <= r.y + r.h);
}

const ARROWS = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];

/** An arrow from a label toward her place, to the nearest eighth, on the screen's axes (y down) (T32). */
export function towards(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const eighth = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 4));
  return ARROWS[((eighth % 8) + 8) % 8]!;
}

/** A fathom (m). */
const FATHOM_M = 1.8288;

/** How hard an anchor's cable is strained: its strain over what it will bear now, 0 when it bears none. */
export function anchorShare(a: Pick<AnchorFrame, "tension" | "strength">): number {
  return a.strength ? (a.tension ?? 0) / a.strength : 0;
}

/**
 * What the god view writes by an anchor (anchoring.md, A11): down, the cable veered in fathoms, its strain against
 * what it will bear (kN), and whether it holds, drags (and how far), or has not bitten yet; foul if so. Weighing,
 * being laid out, or slipped or cut with its buoy.
 */
/** Fathoms to the nearest half, as a leadsman would give them: "4½", "½". */
const halfFathoms = (m: number): string => { const h = Math.round((m / FATHOM_M) * 2) / 2, whole = Math.floor(h); return `${whole || h % 1 === 0 ? whole : ""}${h % 1 ? "½" : ""}`; };

/** The least water in her swinging circle at the next low water (anchoring.md, A11), and whether she would touch there. */
export function lowWaterText(low: NonNullable<AnchorFrame["low"]>): string {
  const said = low.least <= 0 ? "dries at low water" : `least ${halfFathoms(low.least)} fm at low water`;
  return low.touches ? `${said}: she would touch` : said;
}

/** The work at an anchor that is down, as the panel says it. */
const ANCHOR_WORK: Record<string, string> = { veer: "veering", heave: "heaving in", bend: "bending the cable", slip: "slipping", cat: "catting", recover: "recovering" };

/**
 * The panel's list of her ground tackle in use (anchoring.md, A11): each anchor as `anchorText` says it, with a spring
 * on it or being rigged, and the work in hand at one that is down.
 */
export function tackleLines(anchors: readonly AnchorFrame[] | undefined): string[] {
  return (anchors ?? []).map((a) => {
    const more = [
      ...(a.spring ? [a.spring.rigging ? "a spring being rigged" : "a spring on it"] : []),
      ...(a.where === "down" && a.work && ANCHOR_WORK[a.work] ? [ANCHOR_WORK[a.work]!] : []),
    ];
    return `${anchorText(a)}${more.length ? `; ${more.join(", ")}` : ""}`;
  });
}

export function anchorText(a: AnchorFrame): string {
  if (a.where === "weighing") return `${a.name}: weighing`;
  if (a.where === "laying-out") return `${a.name}: laying out`;
  if (a.where === "slipped" || a.where === "lost") return `${a.name}: ${a.where === "lost" ? "cut" : "slipped"}${a.buoy ? ", buoyed" : ""}`;
  const holds = !a.bitten ? "not bitten" : a.dragging ? `dragging${a.slid ? ` ${Math.round(a.slid)} m` : ""}` : "holding";
  return `${a.name}: ${Math.round((a.out ?? 0) / FATHOM_M)} fm, ${Math.round((a.tension ?? 0) / 1000)} of ${Math.round((a.strength ?? 0) / 1000)} kN, ${holds}${a.foul ? ", foul" : ""}`;
}

/** The urgent alerts for the heads-up, top left, before the ship's own state (T145): marked, one line each. */
export function hudAlertLines(alerts: readonly Alert[]): string[] {
  return alerts.filter((a) => a.urgent).map((a) => `⚑ ${alertLine(a)}`);
}

/** The log's Alerts list (T145): every open alert as a line with its answers, the urgent first and marked. */
export function alertItems(alerts: readonly Alert[]): { text: string; answers: string[]; urgent: boolean }[] {
  return byUrgency(alerts).map((a) => ({ text: `${a.urgent ? "⚑ " : ""}${alertLine(a)}`, answers: [...a.answers], urgent: a.urgent }));
}

// ---- Ships that touch and what holds them (boarding-while-fighting.md, B4) ----

type Close = NonNullable<Frame["close"]>;
const HOLD_NAMES: Record<Close["holds"][number]["kind"], string> = { grapnel: "grapnel", lashing: "lashing", bowsprit: "bowsprit in the shrouds", anchor: "anchor hooked", yards: "yards locked" };
const kn = (n: number) => Math.round(n / 1000);

/** How hard a hold is strained: easy, past half its strength, past four fifths; or pressing only, and holding nothing. */
export function holdState(h: Close["holds"][number]): "easy" | "hard" | "parting" | "pressing" {
  if (!h.strength) return "pressing";
  const share = h.strain / h.strength;
  return share > 0.8 ? "parting" : share > 0.5 ? "hard" : "easy";
}

/** "lashing: 40 of 209 kN, most 120"; "bowsprit in the shrouds (main): pressing 18 kN, 1.4 m aside". */
export function holdText(h: Close["holds"][number]): string {
  const name = `${HOLD_NAMES[h.kind]}${h.mast ? ` (${h.mast})` : ""}`;
  if (h.aside) return `${name}: pressing ${kn(h.strain)} kN, ${h.aside.toFixed(1)} m aside${h.strength ? ", hooked" : ""}`;
  return h.strength ? `${name}: ${kn(h.strain)} of ${kn(h.strength)} kN, most ${kn(h.peak)}` : `${name}: clear of them`;
}

/** The panel: each two that touch, each bowsprit across, each hold, the men at the ropes, and the harm. */
export function closeLines(close: Close | undefined, t: number, name: (id: string) => string): string[] {
  if (!close) return [];
  const doing = { grapnels: "throwing grapnels at", lash: "passing a lashing to", cut: "cutting clear of" } as const;
  return [
    ...close.touching.map((x) => `${name(x.a)} and ${name(x.b)} touch, ${Math.round(t - x.since)} s`),
    ...close.bowsprits.map((b) => `${name(b.of)}'s ${b.bridge ? "bowsprit" : "jib-boom"} over ${name(b.over)}'s ${b.place}, ${b.above.toFixed(1)} m above the rail${b.against ? `, in the ${b.against} shrouds` : ""}${b.bridge ? "; men can cross" : ""}`),
    ...close.holds.map((h) => `${name(h.by)} to ${name(h.other)}: ${holdText(h)}`),
    ...close.work.map((w) => `${name(w.by)}: ${doing[w.what]} ${name(w.other)}, ${Math.ceil(w.left)} s`),
    ...close.hurt.map((h) => `${name(h.ship)}: ${[...(h.bulwarks ? [`bulwark stove in ${h.bulwarks} place${h.bulwarks > 1 ? "s" : ""}`] : []), ...h.chains.map((c) => `${c} chains gone`), ...Object.entries(h.shrouds).map(([k, n]) => `${n} ${k.replace(":", " ")} shrouds parted`)].join(", ")}`),
  ];
}
