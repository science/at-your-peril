/**
 * Working up, played as the captain types it (docs/design/working-up.md, demo script): two days in
 * one game, each exercise sailed by the master on the captain's orders, the Port Admiral's letters
 * at the close of each day, and the Admiralty's when every exercise has been performed.
 *
 * The passages between stations are skipped by putting her at each start, as --station does;
 * par is left out (createBoard's par: false), so the time allowed is set by hand where it matters.
 */
import { describe, expect, it } from "vitest";
import { keepProgress, memoryStore } from "../../src/cli/saves.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { createBoard, placeAtStation } from "../../src/exercise/board.ts";

const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Let the test worker breathe between long runs of simulation, so vitest's own messages are answered. */
const breathe = () => new Promise((r) => setImmediate(r));

/** Put her at a station's start, begin it, and have the master sail it until it has a result. */
async function sail(s: Session, id: string, name: string, order = "sail the course"): Promise<string> {
  const n = results(s).length;
  placeAtStation(s.clock.world, id);
  const out = [say(s, `begin ${name}`), say(s, "make sail plain sail"), say(s, order)];
  for (let i = 0; i < 20 && results(s).length === n; i++) {
    if (s.clock.world.officers.inquiry) out.push(say(s, "no")); // the officers' questions about sail: carry on as ordered
    const said = say(s, "next");
    out.push(said);
    await breathe();
    // Brought to, the order is done but the station is not: run on until something turns up.
    if (said.includes("Run on until something turns up")) out.push(say(s, "yes"));
  }
  return out.join("\n");
}
const results = (s: Session) => s.clock.world.board!.results;

describe("working up, the demo script", () => {
  it("two days: an exercise done, one failed, the letter; the rest the next day, then the Admiralty", async () => {
    const s = createSession(createBoard(1, { par: false }), { scenario: "working-up", seed: 1 });
    const store = memoryStore();
    keepProgress(s, store);
    expect(say(s, "board")).toMatch(/\[ \] Windward and leeward/);

    // Day one: the windward and leeward, accomplished.
    expect(await sail(s, "windward-leeward", "windward and leeward")).toMatch(/Finished/);
    expect(results(s).at(-1)).toMatchObject({ trial: "windward-leeward", accomplished: true });

    // The out and back, outside a time allowed set too short to make.
    s.clock.world.board!.stations.find((x) => x.id === "out-and-back")!.exercise.limit = 600;
    await sail(s, "out-and-back", "out and back");
    expect(results(s).at(-1)).toMatchObject({ trial: "out-and-back", accomplished: false, reason: "outside the time" });

    // "That will do for today": the Port Admiral commends one, notes the other, names what wants.
    const close = say(s, "That will do for today.");
    expect(close).toMatch(/The windward and leeward was performed in/);
    expect(close).toMatch(/The out and back took [^.]*outside the 10 minutes allowed/);
    expect(close).toMatch(/You will exercise your ship's company further at the out and back, the triangle, the narrows and bringing to by the mark boat/);
    expect(store.saved.at(-1)).toMatchObject({ day: 1, complete: false });
    expect(store.saved.at(-1)!.letters).toHaveLength(1);

    // Day two, in the same game: the board remembers the windward and leeward.
    expect(say(s, "tomorrow")).toMatch(/The second day of working up/);
    expect(say(s, "board")).toMatch(/\[x\] Windward and leeward[^\n]*best: satisfactory/);
    for (const [id, name, order] of [
      ["out-and-back", "out and back", "sail the course"],
      ["triangle", "triangle", "sail the course"],
      ["narrows", "narrows", "sail the course"],
      ["bring-to", "bring to", "bring to by the mark boat"],
    ] as const) {
      await sail(s, id, name, order);
      expect(results(s).at(-1), id).toMatchObject({ trial: id, accomplished: true });
    }

    // The first lieutenant: every exercise done; shall we stand in for the rendezvous?
    let asked = "";
    for (let i = 0; i < 10 && !asked.includes("every exercise the Port Admiral set us"); i++) {
      if (s.clock.world.officers.inquiry && s.clock.world.officers.inquiry.kind !== "board-done") say(s, "no");
      asked = say(s, "wait 2");
    }
    expect(asked).toMatch(/First lieutenant: That is every exercise the Port Admiral set us, sir\. Shall we stand in for the rendezvous, sir\?/);
    expect(say(s, "yes")).toMatch(/Make for the rendezvous/);

    // She arrives; the Port Admiral reports her ready, and the Admiralty sends her to the fleet.
    let arrived = "";
    for (let i = 0; i < 10 && !s.clock.world.board!.ended; i++) {
      if (s.clock.world.officers.inquiry) say(s, "no");
      arrived += say(s, "next") + "\n";
    await breathe();
    }
    expect(arrived).toMatch(/A letter from the Port Admiral/);
    expect(arrived).toMatch(/ready for sea/);
    expect(arrived).toMatch(/A letter from the Admiralty[\s\S]*Channel Fleet off Ushant|A letter from the Admiralty[\s\S]*off Ushant/);
    expect(arrived).toMatch(/We have no further orders yet, sir/);
    expect(store.saved.at(-1)).toMatchObject({ day: 2, complete: true });
    expect(say(s, "save and quit")).toMatch(/Very good, sir/);
    expect(s.quit).toBe(true);
  }, 120_000);
});
