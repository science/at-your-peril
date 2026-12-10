/**
 * "Match course with the hoy", played through the REPL as the user typed it in the hoy's trial
 * (docs/design/alongside-by-hand.md, A5; journal/2026-12-07T02-16-55-hoy.jsonl, where the line got
 * "Beg pardon, sir: keep station on her, or steer a course?"). The master steers her course and
 * says so; with "and speed" he matches her speed as well; a helm order of the captain's ends it.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 60) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("match course with the hoy, played through the REPL", () => {
  it("the master steers her course, names it, and matches her speed too when told", () => {
    const s = createSession(SCENARIOS.hoy!.create(1));
    const w = s.clock.world, ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    const log: string[] = [];
    const hoy = w.objects.find((o) => o.id === ex.boarding.vessel)!;
    const herCourse = () => (hoy.motion?.state === "under way" ? hoy.motion.course : NaN);

    // Over the start line: she slips and stands away. Three minutes for her to gather her way.
    say(s, "sail the course", log);
    until(s, "next 5", () => ex.progress.started, log);
    until(s, "next 2", () => has(log, /slipped|slips/i), log, 10);
    say(s, "yes", log); // the first lieutenant's question: beat to quarters

    // The order as the user typed it, with the hoy still coming round from her buoy: understood offline, acknowledged
    // in the master's words. He steers after her at once, and names her course only when she is steady on it.
    const from = log.length;
    expect(say(s, "match course with the hoy", log)).toEqual(["Master: Steer the hoy's course, aye aye, sir. She is making next to no way."]); // what the watch makes of her: she has only just slipped
    expect(say(s, "status", log).join("\n")).toMatch(/Orders: steer the hoy's course/);
    until(s, "next 1", () => has(log, /Steering the hoy's course, sir: /, from), log, 6);
    expect(log.slice(from).filter((l) => /Steering the hoy's course|I follow her/.test(l))).toEqual(["[08:06] Master: Steering the hoy's course, sir: W by N."]);
    say(s, "next 2", log);
    expect(Math.abs(norm180(ours(w).ship.heading - herCourse()))).toBeLessThan(6);
    expect(ours(w).order?.spec.kind).toBe("match-course"); // standing: never "Steady, sir"
    expect(has(log, /Steady, sir/, from)).toBe(false);

    // Her speed as well: the sail order beside the helm order, on the reckoning he already has.
    expect(say(s, "match course and speed with the hoy", log)[0]).toMatch(/^Master: Match the hoy's speed, aye aye, sir\. And steer the hoy's course\. I have the ship now, sir\. I make her [a-z ]+ knots, steering W by N\.$/);
    expect(say(s, "status", log).join("\n")).toMatch(/Orders: steer the hoy's course; match the hoy's speed/);
    expect(ours(w).crew.watch.on.hoy?.est.ready).toBe(true);

    // The captain takes the helm back: he leaves off steering her course, and still matches her speed.
    say(s, "steer 270", log);
    expect(ours(w).crew.herCourse).toBeNull();
    expect(say(s, "status", log).join("\n")).toMatch(/Orders: steer W; match the hoy's speed/);
  }, 120_000);
});
