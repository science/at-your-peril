/**
 * The sweeps' demo script (docs/design/sweeps.md, S8; the user's choice: the first command made calm, on a test world, no
 * new level). The Pelican lies becalmed a mile and a quarter from the Vigilante. The master offers the sweeps; the captain
 * beats to quarters and orders them out, and the first lieutenant names the guns it costs; she sweeps after the brig, who
 * sweeps too and holds her range (the god view shows both); a breeze comes, the master offers to lay them in, and both
 * sides do.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { CABLE, knots, toKnots } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { sweepsOut } from "../../src/orders/sweeps.ts";
import { flatCalm, scheduleWindChange } from "../../src/weather/wind.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** What was said, without who said it (the first command names its officers). */
const words = (lines: string[]) => lines.map((l) => l.replace(/^(\[\d\d:\d\d\] )?[^:]*: /, ""));

describe("the sweeps' demo: the first command made calm", () => {
  it("becalmed, the master offers the sweeps; at quarters they cost the after guns; both sides sweep; a breeze, and they are laid in", () => {
    const w: World = createFirstCommand(1);
    // The level's rising breeze put off (as --calm does): a flat calm until the test brings one.
    flatCalm(w);
    const s = createSession(w, { autoPause: "normal" });
    const us = ours(w), vig = w.ships.find((v) => v.id === "vigilante")!;
    const range = () => Math.hypot(vig.ship.x - us.ship.x, vig.ship.y - us.ship.y);
    // The French squadron brought within a mile and a quarter of her, as it lay.
    const k = 1 - (12 * CABLE) / range(), dx = (vig.ship.x - us.ship.x) * k, dy = (vig.ship.y - us.ship.y) * k;
    for (const v of w.ships) if (v !== us && v.officer?.kind !== "boat") { v.ship.x -= dx; v.ship.y -= dy; }
    // Waits a minute at a time until `text` is said, for `minutes` of game time (T141: in the fight the reports stop each
    // wait short), at most twenty waits a minute. Asked to alter course from a rake, the captain stands on: the officers
    // ask one question at a time, and an open one holds back the next.
    const until = (text: string, minutes: number) => {
      let said = "";
      for (let i = 0, end = w.t + minutes * 60; i < minutes * 20 && w.t < end && !said.includes(text); i++) {
        const now = words(execute(s, "wait 1")).join("\n");
        said += now + "\n";
        if (!said.includes(text) && /Shall we alter course|turn away from the fire, just say so/.test(now)) said += words(execute(s, "no")).join("\n") + "\n";
      }
      return said;
    };

    execute(s, "beat to quarters");
    expect(until("spare topsails", 5)).toContain("Shall I have them got up into the tops");
    execute(s, "no");
    // Her way gone, the master speaks.
    expect(until("Shall I get the sweeps out?", 20)).toContain("She'll not answer her helm in this, sir. Shall I get the sweeps out?");
    const out = words(execute(s, "out sweeps"));
    expect(out).toContain("Out sweeps, aye aye, sir. They'll be out in four minutes.");
    expect(out.join(" ")).toMatch(/The after guns' crews are at the sweeps, sir\.(?: Their places at the guns are taken by the idlers(?: and the hands to spare)?(?: as far as they go)?\.)? That leaves the \w+ aftermost pairs of guns without crews\./);
    expect(words(execute(s, "close the Vigilante")).join(" ")).toContain("Close Vigilante to a cable, aye aye, sir.");
    expect(until("Sweeps out and manned, sir.", 6)).toContain("Sweeps out and manned, sir.");

    // The brig sweeps too: the god view shows both.
    const frame = () => Object.fromEntries(snapshot(w).ships.map((x) => [x.id, x.sweeps?.state]));
    expect(frame()[us.id]).toBe("pulling");
    expect(frame().vigilante).toBe("pulling");

    // Closing her under the sweeps: way gathered. The brig sweeps too, by her captain's routine, and holds the range her
    // long guns like (the Lougen's way with the Seagull): the range is reported, not required to fall.
    for (let i = 0; i < 30; i++) execute(s, "wait 1");
    expect(toKnots(us.ship.u)).toBeGreaterThan(1.2);
    expect(range()).toBeGreaterThan(CABLE);

    // A breeze: the sails draw, the master offers to lay the sweeps in, and the brig lays hers in by her captain's rule.
    scheduleWindChange(w.wind, { at: w.t, over: 120, toSpeed: knots(12) });
    // With the French crews drawn and the careful captain (T98, T105, 2026-12-18) the brig comes to rake us as the breeze
    // fills, and the first lieutenant asks to alter course: answered yes, she bears away for the minute and closes her
    // again. The fight's reports stop each "wait 1" short, so the master is given twenty minutes of game time, not
    // twenty waits.
    let said = "";
    for (const end = w.t + 20 * 60; w.t < end && !said.includes("Shall I lay in the sweeps?");) {
      const lines = words(execute(s, "wait 1"));
      said += lines.join("\n") + "\n";
      if (lines.some((l) => /Shall we alter course|turn away from the fire, just say so/.test(l)) && !said.includes("Shall I lay in the sweeps?")) said += words(execute(s, "yes")).join("\n") + "\n";
    }
    expect(said).toContain("The sails are doing the work now, sir. Shall I lay in the sweeps?");
    execute(s, "yes");
    expect(until("Sweeps laid in, sir.", 5)).toContain("Sweeps laid in, sir.");
    expect(sweepsOut(us)).toBe(false);
    until("never said", 5);
    expect(sweepsOut(vig)).toBe(false);
  });
});
