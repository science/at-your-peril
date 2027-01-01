/** An order given to both boats at once is one order: one question about them, and "belay that" stops them both (left over from the user's play of 2026-12-29). */
import { describe, expect, it } from "vitest";
import { submit, type Session } from "../../src/cli/session.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours } from "../../src/orders/world.ts";
import { at, inPool, say } from "../support/pool.ts";

const start = () => inPool(at(15, 45));
const give = async (s: Session, way: string, line: string) => (way === "submit" ? (await submit(s, line)).join("\n") : say(s, line));
const errands = (w: ReturnType<typeof start>["w"]) => ({ cutter: ours(w).boats.landAfter?.[0]?.boat, jolly: soldiersOf(w)!.ferried!.jolly?.stage });

describe("both boats sent for the soldiers", () => {
  it.each(["execute", "submit"])("belay that stops the two of them (%s)", async (way) => {
    const { s, w } = start();
    await give(s, way, "send both boats for the soldiers"); await give(s, way, "yes");
    const said = await give(s, way, "belay that");
    expect(said).toMatch(/Belay .*cutter.* and sending the jolly boat for the soldiers, aye aye, sir/s);
    expect(errands(w)).toEqual({ cutter: undefined, jolly: undefined });
    expect(await give(s, way, "send both boats for the soldiers")).toMatch(/cutter for the soldiers, aye aye.*jolly boat for the soldiers, aye aye/s);
  }, 60_000);

  it("belay the boats is both, and belay the jolly boat is one", () => {
    const { s, w } = start(); say(s, "send both boats for the soldiers"); say(s, "yes"); say(s, "belay the boats");
    expect(errands(w)).toEqual({ cutter: undefined, jolly: undefined });
    const one = start(); say(one.s, "send both boats for the soldiers"); say(one.s, "yes"); say(one.s, "belay the jolly boat");
    expect(errands(one.w)).toEqual({ cutter: "first-cutter", jolly: undefined });
  }, 60_000);

  it("given one after the other, belay that is the last", () => {
    const { s, w } = start(); say(s, "send the cutter for the soldiers"); say(s, "yes"); say(s, "send the jolly boat for the soldiers"); say(s, "belay that");
    expect(errands(w)).toEqual({ cutter: "first-cutter", jolly: undefined });
  }, 60_000);

  it.each(["execute", "submit"])("with nobody seen on the beach he asks once, of both, and neither goes till he is answered (%s)", async (way) => {
    const { s, w } = start();
    const said = await give(s, way, "send both boats for the soldiers");
    expect(said).toMatch(/Nobody has shown on the beach yet, sir\. Are they to go all the same\?/); expect(said).not.toMatch(/aye aye|Is she to go/);
    expect(errands(w)).toEqual({ cutter: undefined, jolly: undefined });
    expect(await give(s, way, "yes")).toMatch(/cutter for the soldiers, aye aye.*jolly boat for the soldiers, aye aye/s);
    expect(errands(w)).toEqual({ cutter: "first-cutter", jolly: "lowering" });
  }, 60_000);
});
