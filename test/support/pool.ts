/**
 * The pilot's channel at anchor in the pool, her head the way out, the four passengers aboard and the soldiers in the wood; and our boats put into each state they can be in there
 * (docs/design/the-pilots-channel.md; test/orders/one-errand.test.ts).
 */
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { boatInPlace, boatVessel } from "../../src/orders/boats.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { AS_YOU_SEND, leaveWanted } from "../../src/orders/kergoat-leave.ts";
import { cloneWorld, ours, type World } from "../../src/orders/world.ts";

/** The channel's clock runs from eight in the morning. */
export const at = (h: number, m = 0): number => (h - 8) * 3600 + m * 60;
export const say = (s: Session, line: string): string => execute(s, line).join("\n");
export const sessionOf = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
export const four = (w: World) => w.shoreParties!.find((p) => p.kind === "passengers")!;
export const cutter = (w: World) => boatVessel(w, "first-cutter");
export const jolly = (w: World) => boatVessel(w, "jolly-boat");

/** On till it is so. M. de Kergoat, asking the captain's leave on the way (kergoat-leave.ts), has `answer`; null, he is left to wait. */
export function until(s: Session, done: () => boolean, minutes: number, answer: string | null = AS_YOU_SEND): string {
  let said = "";
  for (let i = 0; i < minutes * 2 && !done(); i++) {
    said += `\n${say(s, "wait 0.5")}`;
    if (answer !== null && leaveWanted(s.clock.world)) said += `\n${say(s, answer)}`;
  }
  if (!done()) throw new Error(`not reached in ${minutes} minutes:${said}`);
  return said;
}

/** M. de Kergoat has his leave, if he waits for it: for a test that is about the boats and not about him. */
export const leave = (s: Session): string => (leaveWanted(s.clock.world) ? `\n${say(s, AS_YOU_SEND)}` : "");
/** A minute more, M. de Kergoat being answered if he asks. */
export const minute = (s: Session): string => `${say(s, "wait 1")}${leave(s)}`;
/** So many minutes, or till it is so; he is answered on the way. That it came to be so is for the test to look at. */
export const untilOr = (s: Session, done: (w: World) => boolean, minutes: number): string => { let said = ""; for (let i = 0; i < minutes && !done(s.clock.world); i++) said += `\n${minute(s)}`; return said; };

/** At anchor in the pool at `t`, both boats at the davits. */
export function inPool(t = at(16, 15)): { s: Session; w: World } {
  const w = pilotsLevel(1), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = t; delete w.reckoned; delete w.channel!.planning;
  w.officers.silenced.push("turn-her-out", "sweeps-tiring", "lights-showing", "boats-ready", "seats-offered", "jolly-offered", "launch-offered");
  const s = sessionOf(w);
  say(s, "let go the anchor");
  return { s, w };
}

/** As in the user's game: the jolly boat in tow, and the cutter manned alongside. */
export function bothOut(t?: number): { s: Session; w: World } {
  const { s, w } = inPool(t);
  say(s, "tow the jolly boat"); say(s, "wait 4"); say(s, "put the cutter in the water");
  until(s, () => boatInPlace(w) === "first-cutter" && !ours(w).boats.work, 8);
  return { s, w };
}

/** The light seen and answered, for what is ordered of the boats to be about the boats. */
export function lightAnswered(w: World): void {
  const l = w.lanterns![0]!;
  l.answered = w.t; l.watch = { group: 0, seen: 3, lit: false, told: true, reported: 3, bearing: 180, at: w.t };
}
export const copy = (w: World): { s: Session; w: World } => { const c = cloneWorld(w); return { w: c, s: sessionOf(c) }; };
export const soldiers = (w: World) => soldiersOf(w)!;
