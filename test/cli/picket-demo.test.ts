/** The level `picket` played as a player types it (docs/design/level-3-the-fight.md): what the officers advise is said in orders that are read, and the day has an end on paper. */
import { describe, expect, it } from "vitest";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import { picketAdvice } from "../../src/present/picket-words.ts";
import { clockWithSeconds } from "../../src/core/clock.ts";
import { picketLevel } from "../../src/cli/picket-level.ts";

const fresh = (seed = 1) => createSession(picketLevel(seed, { wind: { from: 0, kn: 14 } }), { scenario: "picket", seed, autoPause: "normal" });
const say = (s: Session, l: string) => execute(s, l).join("\n");
const NOT_READ = /don't (follow|understand)|didn't (catch|follow)|I see no|Which|not sure|no such|in sight, sir\?/i;
const flat = (x: string) => x.replace(/\s+/g, " ");
/** The orders in brackets that an officer names. */
const offered = (said: string): string[] => [...flat(said).matchAll(/\(([^()]*)\)/g)].flatMap((m) => m[1]!.split("; or ")).map((x) => x.trim()).filter((x) => /^(beat|intercept|hold|chase|signal|steer|send|board|make all|haul)/.test(x));

describe("the corvette at daybreak, played", () => {
  it("his orders, what the daylight shows, her signal, and the officers' advice, every order of which is read", () => {
    const s = fresh(), read: string[] = [say(s, "orders"), say(s, "what would you advise?")];
    expect(flat(read[0]!)).toMatch(/Colpoys/); expect(read[0]).toMatch(/Plymouth/);
    for (let i = 0; i < 12 && !/signalling to somebody/.test(flat(read.join(" "))); i++) read.push(say(s, "next"));
    const all = flat(read.join(" "));
    expect(all).toMatch(/straight for us/); expect(all).toMatch(/signalling to somebody, sir, to the southward/);
    // By the page's own clock it is not yet eight, and nobody has read her name.
    expect(clockWithSeconds(s.clock.world.t)).toMatch(/^07:2/); expect(flat(say(s, "status"))).toMatch(/Stop the (strange sail|brig), or let her by/);
    const orders = [...new Set([...offered(all), ...offered(say(s, "what would you advise?"))])];
    expect(orders.length).toBeGreaterThanOrEqual(3);
    for (const o of orders) { const t = fresh(); for (let i = 0; i < 12 && !t.clock.world.picket!.watch?.told.signal; i++) say(t, "next"); const r = flat(say(t, o)); expect(NOT_READ.test(r) ? `${o}: ${r}` : "").toBe(""); }
  });
  it("jogging under short sail for daylight, the master does not ask to make sail before anybody is seen", () => {
    for (const seed of [2, 4]) {
      const s = createSession(picketLevel(seed), { scenario: "picket", seed, autoPause: "normal" }); let all = "";
      for (let i = 0; i < 12 && !/A sail, sir|Sail ho/.test(all); i++) all += flat(say(s, "next"));
      expect(all).toMatch(/A sail, sir|Sail ho/); expect(all).not.toMatch(/Shall I make sail/);
    }
  });
  it("she running by within long gunshot, he advises the chase guns at her rigging, in orders that are read", () => {
    const s = fresh(), w = s.clock.world; for (let i = 0; i < 12 && !w.picket!.watch?.told.signal; i++) say(s, "next");
    const me = w.ships[0]!.ship, her = w.ships[1]!.ship, a = ((me.heading - 10) * Math.PI) / 180;
    Object.assign(her, { x: me.x + 1150 * Math.sin(a), y: me.y + 1150 * Math.cos(a) });
    const said = picketAdvice(w)!; expect(said).toMatch(/long sixes/);
    const inside = said.match(/\((shift[^()]*)\)/)![1]!; const r = flat(say(s, inside));
    expect(NOT_READ.test(r) ? r : "").toBe(""); expect(w.ships[0]!.guns!.aim).toBe("rigging");
  });
  it("her hoist is nobody's to read: it is never answered, and no number is given for it", () => {
    const s = fresh(); let all = say(s, "intercept the strange sail");
    for (let i = 0; i < 20 && s.clock.world.t < 86_520; i++) all += say(s, "next");
    expect(flat(all)).toMatch(/made a signal/); expect(flat(all)).not.toMatch(/number undefined|cannot make it out/);
    expect(hoistsOf(s.clock.world.ships[0]!)).toHaveLength(0);
  });
  it("let by, the day ends on paper, with what she was not known", () => {
    const s = fresh(); let all = "";
    for (let i = 0; i < 40 && !s.dayEnded; i++) { const a = alertsOf(s).flatMap((x) => x.answers).find((x) => /^(no|hold)/.test(x)); all += say(s, a ?? "next"); }
    expect(s.dayEnded).toBe(true); expect(flat(all)).toMatch(/to the westward of Ushant/);
    // What came of it, told and not scolded for; and the morning offered again.
    expect(flat(all)).toMatch(/land M\. de Kergoat and his men at Plymouth/); expect(flat(all)).toMatch(/Bantry Bay/);
    expect(s.readings.at(-1)!.buttons!.map((b) => b.line)).toEqual(["again", "quit"]);
    say(s, "again"); expect(s.quit).toBe(true); expect(s.goOn).toBe("picket");
  });
});
