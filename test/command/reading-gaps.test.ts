/**
 * T27 (the pre-UAT playtest's reading gaps): lines for orders that exist, read offline by the lexicon.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import type { World } from "../../src/orders/world.ts";

function game(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 3, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  execute(r.session, "wait 1");
  return r.session;
}
const intentOf = (w: World, line: string) => {
  const r = interpretOffline(line, contextFor(w)).reply;
  return r.kind === "directive" ? r.directive.intent : r;
};

describe("the playtest's reading gaps", () => {
  it("keep the Furet on our starboard beam: station on her larboard beam, keeping her course", () => {
    const w = game().clock.world;
    expect(intentOf(w, "keep the Furet on our starboard beam")).toEqual({ kind: "keep-station", target: "furet", mode: "station", position: { part: "beam", side: "larboard" } });
    expect(intentOf(w, "keep the Furet on our port beam")).toEqual({ kind: "keep-station", target: "furet", mode: "station", position: { part: "beam", side: "starboard" } });
    expect(intentOf(w, "keep the Furet on our beam")).toEqual({ kind: "keep-station", target: "furet", mode: "station", position: { part: "beam" } });
  });

  it("port your helm: her head a point to starboard, as the helm orders went in 1796; starboard your helm, to port", () => {
    const w = game().clock.world;
    for (const line of ["port your helm", "port the helm", "port helm"]) expect(intentOf(w, line), line).toEqual({ kind: "steer", course: { kind: "relative", deg: 11.25 } });
    for (const line of ["starboard your helm", "starboard the helm"]) expect(intentOf(w, line), line).toEqual({ kind: "steer", course: { kind: "relative", deg: -11.25 } });
  });

  it("what sail is she carrying? The master says what she is under", () => {
    const s = game(), w = s.clock.world;
    expect(intentOf(w, "what sail is the Vigilante carrying?")).toEqual({ kind: "make-of", vessel: "vigilante", sail: true });
    expect(intentOf(w, "what sail has the Vigilante set?")).toEqual({ kind: "make-of", vessel: "vigilante", sail: true });
    execute(s, "keep station on the Vigilante");
    expect(intentOf(w, "what sail is she carrying?")).toEqual({ kind: "make-of", vessel: "vigilante", sail: true });
    expect(execute(s, "what sail is the Vigilante carrying?").join("\n")).toMatch(/^Mr Penhallow \(Master\): Vigilante bears .* She is under topsails, sir\.$/);
  });

  it("Vigilante, as the answer to 'Which vessel, sir?': the order asked about, on her", () => {
    const s = game();
    expect(execute(s, "keep station on her").join("\n")).toMatch(/Which vessel, sir/);
    const said = execute(s, "Vigilante").join("\n");
    expect(said).not.toMatch(/I don't understand/);
    expect(s.clock.world.ships[0]!.crew.station?.vessel).toBe("vigilante");
  });
});
