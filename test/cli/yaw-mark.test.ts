/** The guns brought to bear on a mark at anchor (docs/review/lessons-stranger.md, "Proposed", 1): the master said "I can't see her" of a cask in front of him. */
import { describe, expect, it } from "vitest";
import { execute, tick } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { byTheBook, lesson } from "../learn/by-the-book.ts";

const ready = () => { const s = lesson("guns"); byTheBook(s, { done: () => s.learn!.met.has("out") }); return s; };
describe("a yaw at a mark", () => {
  it("too far off, he says so, and calls it no ship", () => {
    const s = ready();
    Object.assign(ours(s.clock.world).ship, { x: 200, y: ours(s.clock.world).ship.y + 1500 });
    expect(execute(s, "bring the guns to bear on the cask").join()).toMatch(/It's .* off, sir, beyond the reach of our starboard guns/);
  });
  it("she is turned, fires, and is brought back to her course", () => {
    const s = ready(), said: string[] = [], cask = s.clock.world.objects[0]!;
    execute(s, "x20");
    for (let i = 0; i < 200 && ours(s.clock.world).ship.y - cask.y > 500; i++) { if (s.clock.paused) execute(s, "x20"); tick(s, 1); }
    execute(s, "yaw to bring the guns to bear on the cask");
    expect(ours(s.clock.world).yaw).toMatchObject({ target: "cask", side: "starboard" });
    for (let i = 0; i < 100 && ours(s.clock.world).yaw; i++) { if (s.clock.paused) execute(s, "resume"); said.push(...tick(s, 1)); }
    expect(said.join()).toMatch(/The starboard guns have fired, sir. I'll come back to S\./);
  });
  it("another mark, that the guns are not laid on, is not turned to", () => {
    const s = ready();
    delete ours(s.clock.world).guns!.target;
    expect(execute(s, "yaw to bring the guns to bear").join()).toContain("on which vessel, sir?");
  });
});
