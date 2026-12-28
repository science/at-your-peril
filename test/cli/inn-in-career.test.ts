/** The inn in the career (T210): the afternoon of the day she is home, before Sir Edmund; kept as it goes, written once when it is over, and given to a save that has not yet seen him. */
import { describe, expect, it } from "vitest";
import { flowLine, flowSaid, openCareer } from "../../src/cli/career-flow.ts";
import type { CareerStore } from "../../src/cli/saves.ts";
import { migrateCareer, newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { faultsIn } from "../../src/exercise/career-log.ts";
import { MISSIONS } from "../../src/exercise/missions.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

const store = (c: Career) => { let now = structuredClone(c); return { load: () => structuredClone(now), save: (x: Career) => { now = structuredClone(x); }, where: "memory", now: () => now } as unknown as CareerStore & { now(): Career }; };
const home = () => recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {});
/** Played with these numbers until the inn is left, and the last of them over again. */
const play = (c: Career, ...ks: number[]) => { const s = store(c), { flow } = openCareer(s); const said = [flowLine(flow, "").lines.join("\n")]; for (let i = 0; s.now().path[0] === "inn" && i < 12; i++) said.push(flowLine(flow, String(ks[Math.min(i, ks.length - 1)])).lines.join("\n")); return { s, flow, said }; };
const regard = (c: Career) => personIn(c, "first-lieutenant")!.regard;

describe("the inn in the career", () => {
  it("comes the night before Sir Edmund, but not to a captain who lost his ship", () => {
    expect(MISSIONS["first-command"].route("gazetted").next.slice(0, 3)).toEqual(["inn", "flagship", "letters"]);
    expect(MISSIONS["first-command"].route("skipped").next[0]).toBe("inn");
    expect(MISSIONS["first-command"].route("lost").next).not.toContain("inn");
  });
  it("is played through, written once, and leads on to the flagship", () => {
    const { s, said } = play(home(), 1, 3, 1, 1), c = s.now();
    expect(said.join("\n")).toMatch(/Fountain, Plymouth Dock, the afternoon of 21 October 1796/); expect(said.at(-1)).toMatch(/ABOARD THE FLAGSHIP|THE SUMMONS/);
    expect(c.path[0]).toBe("flagship"); expect(c.talk).toBeUndefined(); expect(c.ashby).toBe("flag");
    expect(c.log.events.filter((e) => e.kind === "inn")).toHaveLength(1); expect(c.log.events.find((e) => e.kind === "inn")!.facts).toMatchObject({ end: "flag" });
    expect(faultsIn(c)).toEqual([]);
  });
  it("refused, he says nothing of what he will do, thinks the less of the captain, and is still aboard", () => {
    const { s } = play(home(), 1, 4, 1, 4), c = s.now();
    expect(c.ashby).toBe("slips"); expect(regard(c)).toBe(regard(home()) - 2); expect(personIn(c, "first-lieutenant")!.short).toBe("Mr Ashby");
  });
  it("is kept as far as it has gone, and taken up again there", () => {
    const s = store(home()), a = openCareer(s).flow; flowLine(a, ""); flowLine(a, "1");
    const b = openCareer(s).flow, again = flowLine(b, "").lines.join("\n");
    expect(s.now().talk!.at).toBe("offer"); expect(again).toMatch(/recommend me/);
  });
  it("takes his own words only when somebody can read them, and says so when nobody can", async () => {
    const s = store(home()), { flow } = openCareer(s); flowLine(flow, "");
    expect((await flowSaid(flow, "You kept the log very well.")).lines.join("\n")).toMatch(/cannot be read without a key/); expect(s.now().talk!.exchanges).toBe(0);
  });
  it("is given to a save that waits to see Sir Edmund, and to no other", () => {
    const at = (path: Career["path"], more: Partial<Career> = {}) => migrateCareer(JSON.parse(JSON.stringify({ ...home(), path, ...more }))).path[0];
    expect(at(["flagship", "letters", "dockyard", "jersey"])).toBe("inn"); expect(at(["flagship", "letters", "dockyard", "jersey"], { ashby: "stay" })).toBe("flagship");
    expect(at(["flagship", "dockyard", "jersey"])).toBe("flagship"); expect(at(["letters", "dockyard", "jersey"])).toBe("letters");
  });
});
