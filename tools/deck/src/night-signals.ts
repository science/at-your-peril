/**
 * The false lights on the pages (docs/design/the-false-lights.md, "On the pages"): when each flash is shown and how it goes,
 * how the lamps are laid out, the midshipman's slate in a few lines, and the first lieutenant's shading on the chart. Pure:
 * tested in test/deck/night-signals.test.ts; drawn by night3d.ts, main.ts and chart-view.ts.
 */
import { clockWithSeconds } from "../../../src/core/clock.ts";
import type { Did, FlashSeen, NightChart, NightSeen, SignalLine } from "../../../src/present/night-seen.ts";

/** How long each is shown (s, by the captain's own clock): a rocket up, burst and out; the lanterns while they are held up; a gun's flash and its smoke lit; a blue light. */
export const SHOWN_FOR = { rocket: 9, lanterns: 9, gun: 1.3, blue: 14, light: 0.9 } as const;
/** Its words stand by it so long (s). */
export const NAMED_FOR = 12;
/** And no longer than this by the game's clock (s), which may be run on an hour in a moment ("next"). */
const LONG_PAST = 240;
/** One signal's parts shown so far apart (s) at the least, when the clock was run on past them. */
const AFTER_CALL = 2.6, AFTER_GUN = 1.1;
/** A lantern shown again: as far after the last time as it was, within these (s). */
const AFTER_LIGHT = [1.3, 3] as const;
const after = (last: FlashSeen, f: FlashSeen) => (last.what === "light" && f.what === "light" ? Math.min(AFTER_LIGHT[1], Math.max(AFTER_LIGHT[0], f.t - last.t)) : last.what === "gun" ? AFTER_GUN : AFTER_CALL);

/** Guns this near (s) after the part before are of one signal: they come every eight. */
const SAME_SIGNAL = 14;
const CALLED = { rocket: "rocket", lanterns: "two lanterns", gun: "", blue: "blue light", light: "a light" } as const;
/** The angle at our eye between two places (rad). */
const turn = (a: { dx: number; dy: number }, b: { dx: number; dy: number }) => { const d = Math.atan2(a.dx, a.dy) - Math.atan2(b.dx, b.dy); return Math.atan2(Math.sin(d), Math.cos(d)); };

/** A signal as the picture names it. */
export interface Signal { key: string; of: FlashSeen["of"]; heard: true | undefined; what: FlashSeen["what"]; dx: number; dy: number; words: string }

export interface Shown extends FlashSeen { key: string; /** When it began to be shown (s, wall). */ at: number }

/**
 * When each flash is shown. It is timed by the captain's own clock: with the game's run on ("next", or x20) a signal would be
 * over before he could look, so what came while it ran is shown to him in its order, one part after another.
 */
export function createShow() {
  let held: Shown[] = [];
  return {
    note(flashes: readonly FlashSeen[], wall: number, fresh = false, t = -Infinity): Shown[] {
      held = fresh ? [] : held.filter((h) => t - h.t < LONG_PAST);
      const added: Shown[] = [];
      for (const f of [...flashes].sort((a, b) => a.t - b.t)) {
        const key = `${f.what}:${f.t}:${f.of ?? ""}:${f.heard ? "heard" : Math.round(Math.atan2(f.dx, f.dy) * 10)}`;
        if (held.some((h) => h.t === f.t && h.what === f.what && h.of === f.of && Math.hypot(h.dx - f.dx, h.dy - f.dy) < 900)) continue;
        const last = held.filter((h) => h.of === f.of && (f.of || Math.abs(turn(h, f)) < 0.35)).at(-1), at = last ? Math.max(wall, last.at + after(last, f)) : wall;
        const s = { ...f, key, at };
        held.push(s); added.push(s);
      }
      // Forgotten once the frame has let go of it and it has been shown.
      held = held.filter((h) => wall - h.at < 90);
      return added;
    },
    all: () => held,
    at: (wall: number) => held.filter((h) => wall >= h.at && wall - h.at < SHOWN_FOR[h.what]).map((h) => ({ ...h, age: wall - h.at })),
    /** The signals whose words still stand: each once, by its call and the guns that have been shown, where the last of it was. */
    named(wall: number): Signal[] {
      const out: (Signal & { last: number; guns: number; call: string })[] = [];
      for (const h of held) {
        if (wall < h.at) continue;
        const again = h.what === "light" ? out.filter((s) => s.what === "light" && s.call === (h.said ?? CALLED.light) && h.at - s.last < SAME_SIGNAL && Math.abs(turn(h, s)) < 0.35).at(-1) : undefined;
        if (again) { again.last = h.at; continue; }
        const one = h.what === "gun" ? out.filter((s) => s.of === h.of && !!s.heard === !!h.heard && h.at - s.last < SAME_SIGNAL && s.what !== "blue" && s.what !== "light" && Math.abs(turn(h, s)) < 0.35).at(-1) : undefined;
        if (one) { one.guns++; Object.assign(one, { dx: h.dx, dy: h.dy, last: h.at }); continue; }
        out.push({ key: h.key, of: h.of, heard: h.heard, what: h.what, dx: h.dx, dy: h.dy, last: h.at, guns: h.what === "gun" ? 1 : 0, call: h.said ?? CALLED[h.what], words: "" });
      }
      return out.filter((s) => wall - s.last < NAMED_FOR).map(({ last: _l, guns, call, ...s }) => {
        const g = guns ? (guns === 1 ? "gun" : `${guns} guns`) : "", said = [call, g].filter(Boolean).join(", ");
        return { ...s, words: `${said[0]!.toUpperCase()}${said.slice(1)}${s.heard ? ", heard" : ""}${s.of === "ours" ? " (ours)" : ""}` };
      });
    },
  };
}

/** A rocket burst so high (m) after so long (s): the height the signals are seen by (src/orders/night-fleet.ts). */
const BURST = 2.2, HIGH = 90;
/** A rocket `age` s old: how high it is (m), how bright (0 to 1), and its stars once it has burst, about the burst (m across, m up). */
export function rocketAt(age: number): { height: number; light: number; stars: { across: number; up: number }[] } {
  if (age < BURST) { const k = age / BURST; return { height: HIGH * (1 - (1 - k) ** 2), light: 0.45, stars: [] }; }
  const s = age - BURST, light = Math.max(0, 1 - (s / (SHOWN_FOR.rocket - BURST)) ** 1.6), out = 26 * (1 - Math.exp(-2.2 * s)), fall = 1.1 * s * s;
  return { height: HIGH, light, stars: Array.from({ length: 11 }, (_, i) => { const a = (i * 2 * Math.PI) / 11 + 0.3 * (i % 3), r = out * (0.55 + 0.45 * ((i * 7) % 5) / 4); return { across: r * Math.cos(a), up: 0.7 * r * Math.sin(a) - fall }; }) };
}

/**
 * A ship's lamps, in points of the picture from where her light is (across, up). They are set as far apart as they must be to
 * be counted, at any distance at which the frame says that they can be told apart.
 */
export function lampPlaces(as: "three" | "two" | undefined, second: boolean): [number, number][] {
  const own: [number, number][] = as === "three" ? [[-10, 0], [0, 10], [10, 0]] : as === "two" ? [[0, 0], [0, 12]] : [[0, 0]];
  return second ? [...own, [as === "three" ? 22 : 12, 0]] : own;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n === 0 ? "no" : n} ${n === 1 ? one : many}`;
/** What a number of guns says, as short as it can be put. */
export const MEANS_SHORT = { hold: "keep your course, show a light", starboard: "turn to starboard", larboard: "turn to larboard", "bring-to": "bring to" } as const;

/** Where our own signal is drawn from us (m east, m north): out over the lee side, where a rocket is sent clear of the sails and can be seen from the deck. */
export function ourSignalAt(f: { own: { heading: number }; wind: { apparentAngle: number } }): { dx: number; dy: number } {
  const b = ((f.own.heading + (f.wind.apparentAngle >= 0 ? -70 : 70)) * Math.PI) / 180;
  return { dx: 240 * Math.sin(b), dy: 240 * Math.cos(b) };
}

/** What a ship did after the last signal, for beside her name. */
export function didWords(d: Did): string {
  return { starboard: "altered to starboard", larboard: "altered to larboard", hove: "brought to", light: "answered", asks: "asks" }[d];
}

function signalWords(s: SignalLine): string {
  const call = s.call === "rocket" ? "rocket, " : s.call === "lanterns" ? "two lanterns, " : "";
  const guns = s.guns ? `${plural(s.guns, "gun")}${s.added ? ` (${s.added === 1 ? "one" : s.added} ours)` : ""}` : "no guns yet";
  const did = [s.starboard && `${s.starboard} to starboard`, s.larboard && `${s.larboard} to larboard`, s.hove && `${s.hove} brought to`, s.lights && `${s.lights} answered`, s.asked && `${s.asked} ${s.asked === 1 ? "asks" : "ask"}`].filter(Boolean).join(", ");
  return `${s.by === "ours" ? "Ours" : "His"}, ${clockWithSeconds(s.t).slice(0, 5)}: ${call}${guns}. ${did || (!s.done ? "Watching" : s.guns && s.on ? `${s.on} held on` : "Not seen what they made of it")}`;
}

/** The slate in a few lines: the numbers, his last signal and ours, and what is left; opened, every signal of the night, the newest first. */
export function slateOf(s: NonNullable<NightSeen["slate"]>, _t: number, open: boolean): string[] {
  const last = (by: "admiral" | "ours") => s.signals.filter((x) => x.by === by).at(-1);
  const shown = open ? [...s.signals].reverse() : [last("admiral"), last("ours")].filter((x): x is SignalLine => !!x).sort((a, b) => a.t - b.t);
  return [
    ...(s.numbers.length ? s.numbers.map((n) => `${plural(n.guns, "gun")}: ${n.means ? MEANS_SHORT[n.means] : "not known yet"}`) : ["Nothing yet: watch what they do after a signal"]),
    ...shown.map(signalWords),
    `${plural(s.rockets, "rocket")}, ${plural(s.casks, "cask")}${s.minutes === null ? "" : `; moon in ${plural(s.minutes, "minute")}`}`,
  ];
}

type Mile = { x: number; y: number };
type Rule = Omit<NightChart, "place">;
const bearing = (a: Mile, b: Mile) => ((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI + 360) % 360;
const far = (a: Mile, b: Mile) => Math.hypot(a.x - b.x, a.y - b.y);
const NM = 1852;

/** The ships on the chart that could be taken in, each with the wedge about her line to her admiral, and on past him, in which a light would pass for his (nm, deg). */
export function believedAt(n: Rule, at: Record<string, Mile | undefined>): { id: string; bearing: number; half: number; from: number; to: number }[] {
  const a = at[n.admiral];
  if (!a) return [];
  return n.ships.flatMap((id) => {
    const p = at[id], d = p ? far(p, a) : 0;
    return p && d > n.tells ? [{ id, bearing: bearing(p, a), half: n.allows, from: n.near / NM, to: n.reach }] : [];
  });
}

/** Which of them would take a light at `p` for his. */
export function inLineOf(n: Rule, at: Record<string, Mile | undefined>, p: Mile): string[] {
  return believedAt(n, at).filter((w) => { const s = at[w.id]!, d = far(s, p), off = Math.abs(((bearing(s, p) - w.bearing + 540) % 360) - 180); return d > w.from && d < n.reach && off <= w.half; }).map((w) => w.id);
}

/** Pencil marks this far apart (s) are not of one moment. */
const TOGETHER = 5 * 60;
/** The last mark of each ship, of those pencilled at about the time of her admiral's; none without his. */
export function marksTogether<M extends { kind: string; of: string; t: number }>(pencil: readonly M[], admiral: string): Extract<M, { kind: "vessel" }>[] {
  type V = Extract<M, { kind: "vessel" }>;
  const last = new Map<string, V>(), vessel = (m: M): m is V => m.kind === "vessel";
  for (const m of pencil) if (vessel(m) && m.t >= (last.get(m.of)?.t ?? -Infinity)) last.set(m.of, m);
  const him = last.get(admiral);
  return him ? [...last.values()].filter((m) => Math.abs(m.t - him.t) <= TOGETHER) : [];
}
