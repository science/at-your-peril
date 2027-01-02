/**
 * Studying a ship through the glass, the page's half (the-captains-view.md, "Studying a ship through the glass";
 * the user's UAT of the first command, 2026-12-17). The page watches what is held in the middle of the raised
 * glass, in real time, and asks the game to study her: `study <id>` after `HOLD_S`, `study <id> harm` after
 * `HARM_S` a mile off, sooner close aboard and later far off (`holdTimes`). The game decides what is made out; the
 * page shows it on her label for `SHOW_S` of real time. Pure, so
 * tested in test/deck/study.test.ts.
 */
import { compassPoint } from "./words.ts";
import { GLASS_CLEAR } from "./edges.ts";

/** Held this long (s of real time) in the middle of the glass a mile off, she is studied; this long, her harm too. */
export const HOLD_S = 2;
export const HARM_S = 5;
/**
 * How long the hold takes by her range (m): her range, the hold, the hold for her harm (T129, the user's UAT: "at close
 * range those things should be easier to obtain ... maybe the further away the longer it should take"). Near at once
 * within two cables, 2 s and 5 s at a mile as before, longer beyond. ESTIMATE: no source gives how long a captain's eye
 * took; the curve is the coordinator's points and ce's guess beyond a mile. Between two rows, a straight line.
 */
export const HOLD_BY_RANGE: readonly (readonly [number, number, number])[] = [
  [370, 0.5, 1],
  [1852, HOLD_S, HARM_S],
  [3704, 3, 8],
  [7408, 4, 10],
];

/** The hold's times at `range` m, from `HOLD_BY_RANGE`. */
export function holdTimes(range: number): { hold: number; harm: number } {
  const rows = HOLD_BY_RANGE;
  if (range <= rows[0]![0]) return { hold: rows[0]![1], harm: rows[0]![2] };
  for (let i = 1; i < rows.length; i++) {
    const [r1, h1, x1] = rows[i]!;
    if (range > r1) continue;
    const [r0, h0, x0] = rows[i - 1]!, k = (range - r0) / (r1 - r0);
    return { hold: h0 + k * (h1 - h0), harm: x0 + k * (x1 - x0) };
  }
  const last = rows[rows.length - 1]!;
  return { hold: last[1], harm: last[2] };
}

/** She may sway out of the middle this long (real s) without the hold beginning again: the glass rolls with the ship. */
export const GRACE_S = 0.75;
/** The middle of the glass: within half its clear radius of its centre (the user: "held in the view port"). */
export const CENTRE = 0.5;
/** The study is shown on her label this long (real s) after it first comes, fading over the last `FADE_S`. */
export const SHOW_S = 30;
export const FADE_S = 5;

/** Two vessels both this near the glass's centre (a fraction of the middle's radius) both cover it: the nearer us, in front, is held. */
export const COVER = 0.25;

/** The vessel held: her id, and which of her points (indices) lie in the middle of the glass, nearest its centre first. */
export interface Held { id: string; inside: number[] }

/**
 * The vessel held in the middle of the glass, from the points of her in the picture (px): any part of her, her hull or
 * her masts (T129: at a cable she is ten times the middle's width, and the glass on her bow held nothing when only
 * her middle point counted). Of several, the one with a part nearest its centre; two both covering it, the nearer us.
 */
export function centred(things: readonly { id: string; pts: readonly { x: number; y: number }[]; range: number }[], w: number, h: number): Held | null {
  const r = CENTRE * GLASS_CLEAR * h, cover = COVER * r;
  let best: Held | null = null, bestD = Infinity, bestRange = Infinity;
  for (const t of things) {
    const ds = t.pts.map((p) => Math.hypot(p.x - w / 2, p.y - h / 2));
    const inside = ds.map((d, i) => i).filter((i) => ds[i]! <= r).sort((a, b) => ds[a]! - ds[b]!);
    if (!inside.length) continue;
    const d = ds[inside[0]!]!;
    const better = best === null || (d <= cover && bestD <= cover ? t.range < bestRange : d < bestD);
    if (better) { best = { id: t.id, inside }; bestD = d; bestRange = t.range; }
  }
  return best;
}

/** A mark rests in the middle of the glass this long (real s) before its bearing is offered, so that a glass swept along the shore offers nothing. */
export const MARK_S = 0.4;

/**
 * A mark on the land in the middle of the glass. One that he has not found yet is found by holding the glass upon it, as long as a ship is held to be studied, and then has its name
 * (the user, 2026-12-31: "a really nice feature to have to hunt on shore for landmarks with the glass and have them pop up when found"). One that he knows is offered to be measured, and
 * measured only when he asks (Alt+B; 2026-12-30: measured of itself, the master's talk of it "pollutes the dialog box").
 */
export class MarkInGlass {
  private id: string | null = null;
  private held = 0;
  private away = 0;
  private known = false;
  private asked = false;
  /** Fed each frame with the mark in the middle, if any, and whether he has found it: the one that he finds now, once a hold; else null. */
  update(dt: number, middle: { id: string; found: boolean } | null): string | null {
    if (middle === null) { if (this.id !== null && (this.away += dt) > GRACE_S) this.id = null; return null; }
    this.away = 0; if (middle.id !== this.id) { this.id = middle.id; this.held = 0; this.asked = false; this.known = middle.found; }
    if (this.known && !middle.found) { this.held = 0; this.asked = false; } // there is more of it to be made out now
    this.held += dt; this.known = middle.found;
    if (this.known || this.asked || this.held < HOLD_S) return null;
    this.asked = true; return this.id;
  }
  /** The one whose bearing is offered now; null, with none there that he knows. */
  get offered(): string | null { return this.id !== null && this.known && this.held >= MARK_S ? this.id : null; }
}

/**
 * The hold on one vessel: fed each frame with the real seconds since the last, whether the glass is up, which
 * vessel is in its middle, whether the left button holds it steady, and whether her entry in the frame carries a
 * study. Returns the line to send, if any: each is sent once a hold, and she must leave the middle (or the glass come
 * down) to be studied again; but held on, with her study gone from the frame (the game drops one when she alters
 * course, speed or sail: T126, the user's Furet, never studied as she manoeuvred), it is asked again, at most once
 * once every hold's time (`holdTimes`).
 */
export class GlassHold {
  private id: string | null = null;
  private held = 0;
  private sent = 0;
  private steady = true;
  private away = 0;
  /** The hold's seconds at the last line sent. */
  private lastSent = 0;

  /** The hold's times for the vessel last held, by her range. */
  private times = holdTimes(1852);

  /** `range`: hers, in m, for how long the hold takes (holdTimes); a mile if not given. */
  update(dt: number, glass: boolean, middle: string | null, steady: boolean, studied?: boolean, range = 1852): string | null {
    if (!glass) { this.id = null; this.held = 0; this.sent = 0; return null; }
    if (middle === null && this.id !== null) {
      // Swayed out of the middle: held still, unless she is gone longer than the grace.
      this.away += dt;
      if (this.away > GRACE_S) { this.id = null; this.held = 0; this.sent = 0; }
      return null;
    }
    if (middle === null) return null;
    this.away = 0;
    if (middle !== this.id) { this.id = middle; this.held = 0; this.sent = 0; this.steady = true; }
    this.held += dt;
    this.times = holdTimes(range);
    const { hold, harm } = this.times;
    this.steady &&= steady;
    const how = this.steady ? " steady" : "";
    if (this.sent < 1 && this.held >= hold) { this.sent = 1; this.lastSent = this.held; return `study ${middle}${how}`; }
    if (this.sent < 2 && this.held >= harm) { this.sent = 2; this.lastSent = this.held; return `study ${middle} harm${how}`; }
    if (this.sent >= 1 && studied === false && this.held - this.lastSent >= hold) {
      this.lastSent = this.held;
      return `study ${middle}${this.sent >= 2 ? " harm" : ""}${how}`;
    }
    return null;
  }

  /** How far the hold has gone, 0 to 1 toward the first study, for a mark in the glass; null when nothing is held. */
  progress(): number | null {
    return this.id === null ? null : Math.min(1, this.held / this.times.hold);
  }
}

/** A study as the frame carries it. */
export interface StudySeen { course: number; speedKn: number; sails: string | null; harm?: string; looks?: string; fired?: string; t: number }

/** "3½ kn": to the half knot. */
export function halfKnots(kn: number): string {
  const h = Math.round(kn * 2) / 2, whole = Math.floor(h);
  return `${h === whole ? whole : `${whole === 0 ? "" : whole}½`} kn`;
}

/** The lines under her name: "steering NEbE, 3½ kn", her sails, her harm. */
export function studyLines(s: StudySeen): string[] {
  const lines = [s.speedKn < 0.25 ? "lying still" : `steering ${compassPoint(s.course)}, ${halfKnots(s.speedKn)}`];
  lines.push(s.sails ?? "too far to make out her sails");
  // What the captain makes of a strange sail (T133): a supposition.
  if (s.looks) lines.push(s.looks);
  if (s.harm !== undefined) lines.push(s.harm);
  // What she last fired (T161): "chain, high, 40 s ago".
  if (s.fired) lines.push(s.fired);
  return lines;
}

/** How plain the lines are, by the real seconds since the study first came: 1, fading to 0 at `SHOW_S`. */
export function studyAlpha(age: number): number {
  if (age >= SHOW_S) return 0;
  return Math.min(1, (SHOW_S - age) / FADE_S);
}

/**
 * When the study on each vessel was first shown (ms of the page's clock), for its lines and the study's plot to fade
 * by. A new study (a different key: its game time and harm) is shown afresh. A hold completed on her (`asked`) shows
 * the same study afresh too, so a study faded and held for again with the clock stopped, at the same game time, comes
 * back (the coordinator, 2026-12-19: "he sees what he made out"). Each showing is numbered, for what is drawn from it.
 */
export class StudyShown {
  private seen = new Map<string, { key: string; since: number; n: number }>();

  /** When the study `key` on vessel `id` was first shown, or null if she has none now (and she is forgotten). */
  since(id: string, key: string | null, now: number): number | null {
    if (key === null) { this.seen.delete(id); return null; }
    let s = this.seen.get(id);
    if (!s || s.key !== key) this.seen.set(id, s = { key, since: now, n: 0 });
    return s.since;
  }

  /** A hold on her completed: what was made out is shown afresh from `now`. */
  asked(id: string, now: number): void {
    const s = this.seen.get(id);
    if (s) { s.since = now; s.n++; }
  }

  /** Which showing of her study this is ("30:#1"), or null. */
  showing(id: string): string | null {
    const s = this.seen.get(id);
    return s ? `${s.key}#${s.n}` : null;
  }
}
