/** A captain who knows nothing at all, and does what the book says: its very words, or waits when it has none. */
import { startLevel } from "../../src/cli/game.ts";
import { pageOf } from "../../src/cli/learning.ts";
import { execute, tick, type Session } from "../../src/cli/session.ts";
import { lessonLevel } from "../../src/learn/lessons.ts";

export function lesson(id: string, seed = 1): Session { return level(lessonLevel(id), seed); }
export function level(name: string, seed = 1): Session {
  const st = startLevel(name, { seed, autoPause: "normal", station: null, save: null, players: true, par: false });
  if ("error" in st) throw new Error(st.error);
  return st.session;
}
export interface Sailed { over: boolean; lines: string[]; said: string[]; gameS: number; wallS: number; unread: string[]; amiss: string[] }

/** Sails on by the book until the lesson is done or he has had enough of it. `log`: every turn, printed. */
export function byTheBook(s: Session, { turns = 60, log = false, pace = 10, done = () => !!s.learn?.over }: { turns?: number; log?: boolean; pace?: number; done?: () => boolean } = {}): Sailed {
  const out: Sailed = { over: false, lines: [], said: [], gameS: 0, wallS: 0, unread: [], amiss: [] }, t0 = s.clock.world.t;
  const hear = (x: string[]) => { out.said.push(...x); if (log && x.length) console.log(`      ${x.join("\n      ")}`); };
  for (let i = 0; i < turns && !done(); i++) {
    const p = pageOf(s.learn!, s.clock), line = p.line ?? p.key?.line;
    if (p.amiss) out.amiss.push(p.amiss);
    if (log) console.log(`[${Math.round(s.clock.world.t - t0)} s] ${p.amiss ? `AMISS ${p.amiss} ` : ""}${p.say}${line ? `  << ${line} >>` : ""}`);
    if (line) {
      out.lines.push(line);
      hear(execute(s, line));
      if (s.learn!.heard.length && !s.learn!.heard.at(-1)!.read) out.unread.push(line);
    }
    // So many seconds of his (`pace`), reading and looking about; less if somebody wants him.
    for (let k = 0; k < pace && !done(); k++) { hear(tick(s, 1)); out.wallS++; if (s.clock.paused) break; }
  }
  out.over = done();
  out.gameS = s.clock.world.t - t0;
  return out;
}
