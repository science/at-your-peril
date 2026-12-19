/**
 * Studying a ship through the glass, the page's half (the-captains-view.md, "Studying a ship through the glass";
 * the user's UAT of the first command, 2026-12-17). The page watches what is held in the middle of the raised
 * glass, in real time, and asks the game to study her: `study <id>` after `HOLD_S`, `study <id> harm` after
 * `HARM_S`. The game decides what is made out; the page shows it on her label for `SHOW_S` of real time. Pure, so
 * tested in test/deck/study.test.ts.
 */
import { compassPoint } from "./words.ts";
import { GLASS_CLEAR } from "./edges.ts";

/** Held this long (s of real time) in the middle of the glass, she is studied; this long, her harm too. */
export const HOLD_S = 2;
export const HARM_S = 5;
/** She may sway out of the middle this long (real s) without the hold beginning again: the glass rolls with the ship. */
export const GRACE_S = 0.75;
/** The middle of the glass: within half its clear radius of its centre (the user: "held in the view port"). */
export const CENTRE = 0.5;
/** The study is shown on her label this long (real s) after it first comes, fading over the last `FADE_S`. */
export const SHOW_S = 30;
export const FADE_S = 5;

/** The vessel nearest the glass's centre and within its middle, from her picture's point (px), or null. */
export function centred(things: readonly { id: string; x: number; y: number }[], w: number, h: number): string | null {
  const r = CENTRE * GLASS_CLEAR * h;
  let best: string | null = null, bestD = Infinity;
  for (const t of things) {
    const d = Math.hypot(t.x - w / 2, t.y - h / 2);
    if (d <= r && d < bestD) { best = t.id; bestD = d; }
  }
  return best;
}

/**
 * The hold on one vessel: fed each frame with the real seconds since the last, whether the glass is up, which
 * vessel is in its middle, whether the left button holds it steady, and whether her entry in the frame carries a
 * study. Returns the line to send, if any: each is sent once a hold, and she must leave the middle (or the glass come
 * down) to be studied again; but held on, with her study gone from the frame (the game drops one when she alters
 * course, speed or sail: T126, the user's Furet, never studied as she manoeuvred), it is asked again, at most once
 * every `HOLD_S`.
 */
export class GlassHold {
  private id: string | null = null;
  private held = 0;
  private sent = 0;
  private steady = true;
  private away = 0;
  /** The hold's seconds at the last line sent. */
  private lastSent = 0;

  update(dt: number, glass: boolean, middle: string | null, steady: boolean, studied?: boolean): string | null {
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
    this.steady &&= steady;
    const how = this.steady ? " steady" : "";
    if (this.sent < 1 && this.held >= HOLD_S) { this.sent = 1; this.lastSent = this.held; return `study ${middle}${how}`; }
    if (this.sent < 2 && this.held >= HARM_S) { this.sent = 2; this.lastSent = this.held; return `study ${middle} harm${how}`; }
    if (this.sent >= 1 && studied === false && this.held - this.lastSent >= HOLD_S) {
      this.lastSent = this.held;
      return `study ${middle}${this.sent >= 2 ? " harm" : ""}${how}`;
    }
    return null;
  }

  /** How far the hold has gone, 0 to 1 toward the first study, for a mark in the glass; null when nothing is held. */
  progress(): number | null {
    return this.id === null ? null : Math.min(1, this.held / HOLD_S);
  }
}

/** A study as the frame carries it. */
export interface StudySeen { course: number; speedKn: number; sails: string | null; harm?: string; t: number }

/** "3½ kn": to the half knot. */
export function halfKnots(kn: number): string {
  const h = Math.round(kn * 2) / 2, whole = Math.floor(h);
  return `${h === whole ? whole : `${whole === 0 ? "" : whole}½`} kn`;
}

/** The lines under her name: "steering NEbE, 3½ kn", her sails, her harm. */
export function studyLines(s: StudySeen): string[] {
  const lines = [s.speedKn < 0.25 ? "lying still" : `steering ${compassPoint(s.course)}, ${halfKnots(s.speedKn)}`];
  lines.push(s.sails ?? "too far to make out her sails");
  if (s.harm !== undefined) lines.push(s.harm);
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
