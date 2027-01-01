import { describe, expect, it } from "vitest";
import { newsLevel, readPassage, sailsOf } from "../../src/cli/news-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { afterThePicket, newNews, type News } from "../../src/exercise/news.ts";
import { writtenOrders } from "../../src/present/written-orders.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";

const atGorey = (o: Partial<News> = {}): News => ({ ...newNews(1, afterThePicket()), t: 42, at: { kind: "port", port: "jersey" }, came: [{ t: 34, at: { kind: "port", port: "jersey" } }], ...o });
const read = (news: News, line: string) => readPassage(newsLevel(1, { news }), line.split(" "));

describe("the chart on the road home", () => {
  it("opens below at eleven on the 17th, the wind at north and known, with passages that may be carried out", () => {
    const world = newsLevel(1), c = chartFrame(world)!;
    expect(new Date(world.epoch! + world.t * 1000).toISOString()).toBe("1796-12-17T11:00:00.000Z");
    expect(world.cabin).toMatchObject({ at: "below", wind: { from: 0, kn: 16 } });
    expect(c.sailing).toMatchObject({ carries: true, wind: { from: 0, kn: 16 } });
    expect(c.sailing!.craft.map((x) => x.name)).toEqual(["Pelican"]);
    // Where she lies is pencilled, for a passage to be begun from.
    expect(c.pencil).toHaveLength(1);
    expect(c.pencil[0]).toMatchObject({ kind: "position" });
    expect((c.pencil[0] as { lon: number }).lon).toBeCloseTo(-6, 2);
  });
  it("a hurt ship is slower and lies farther off, and the corvette is there when she was taken", () => {
    const whole = sailsOf(newsLevel(1), "ship")(16), world = newsLevel(1, { after: afterThePicket({ hurt: true, hermine: true }) }), hurt = sailsOf(world, "ship")(16);
    expect(hurt.made).toBeGreaterThan(whole.made);
    expect(hurt.speeds[2]![1]).toBeLessThan(whole.speeds[2]![1] * 0.95);
    expect(chartFrame(world)!.sailing!.craft.map((x) => x.id)).toEqual(["ship", "hermine"]);
  });
  it("at Gorey has the vessels that are in, and no others", () => {
    const ids = (n: News) => chartFrame(newsLevel(1, { news: n }))!.sailing!.craft.map((x) => x.id);
    expect(ids(atGorey())).toEqual(["ship", "aristocrat", "mail", "privateer"]);
    expect(ids(atGorey({ t: 34 }))).toEqual(["ship", "aristocrat", "privateer"]);
    expect(ids(atGorey({ sent: [{ vessel: "aristocrat", bearer: "lisle", letter: { number: "counted", bound: "unknown" }, port: "plymouth", left: 36, arrives: 60 }] }))).toEqual(["ship", "mail", "privateer"]);
  });
});

describe("the papers on his table", () => {
  it("have his orders open the first time, and folded after it, with what is new above them", () => {
    const first = writtenOrders(newsLevel(1))!, then = writtenOrders(newsLevel(1, { news: atGorey() }))!;
    expect(first.parts.map((p) => p.head)).toEqual(["The letters", "The passengers", "The enemy"]);
    expect(then.parts).toEqual([]);
    expect(then.notes!.filter((n) => !n.shut).map((n) => n.head)).toEqual(["At six in the evening on the 18th", "In the island", "What may be ordered"]);
    expect(then.notes!.filter((n) => n.shut).slice(0, 2).map((n) => n.head)).toEqual(["Your orders: the letters", "Your orders: the passengers"]);
  });
});

describe("a passage ordered to be carried out", () => {
  const sea = newNews(1, afterThePicket());
  it("is taken from the chart's line, or by the name of a port, and begins where she lies", () => {
    expect(read(sea, "ship 48.50,-5.95 50.330,-4.150")).toMatchObject({ order: { craft: "ship", from: { lat: 48.45, lon: -6 }, points: [{ lat: 50.33, lon: -4.15 }], ends: "plymouth" } });
    expect(read(sea, "to plymouth")).toMatchObject({ order: { craft: "ship", ends: "plymouth" } });
    expect(read(sea, "ship 48.45,-6 48.5,-7.5")).toMatchObject({ order: { ends: null } });
    expect(read(atGorey(), "privateer 49.192,-1.998 49.35,-2.85 50.33,-4.15")).toMatchObject({ order: { craft: "privateer", from: { lon: -2.115 }, ends: "plymouth" } });
  });
  it("is refused for what is plainly wrong with it, in the master's words, and for nothing else", () => {
    const refused = (n: News, line: string) => (read(n, line) as { refused: string }).refused;
    expect(refused(sea, "ship 49.5,-4 50.33,-4.15")).toMatch(/begins \d+ miles from where she lies/);
    expect(refused(atGorey(), "ship 49.192,-1.998 50.76,-1.1")).toMatch(/runs over the coast of France/);
    expect(refused(sea, "ship 48.45,-6 48.36,-4.55")).toMatch(/among the French/);
    expect(refused(sea, "aristocrat 48.45,-6 50.33,-4.15")).toMatch(/not here to be sent/);
    expect(refused(atGorey(), "aristocrat 49.192,-1.998 49.35,-2.85")).toMatch(/nobody there to give a letter to/);
    expect(refused(atGorey(), "ship 49.192,-1.998 49.19,-2.06")).toMatch(/there already/);
    expect(refused(sea, "home")).toMatch(/^\(Lay the passage off/);
  });
  it("ends the session at the chart; a refusal does not", () => {
    const world = newsLevel(1), s = createSession(world, { scenario: "the-news", seed: 1 });
    expect(execute(s, "carry out passage ship 48.45,-6 48.36,-4.55").join(" ")).toMatch(/among the French/);
    expect(s.quit).toBe(false);
    execute(s, "carry out passage ship 48.45,-6 50.33,-4.15");
    expect(s.quit).toBe(true);
    expect(world.road!.order).toMatchObject({ craft: "ship", ends: "plymouth" });
  });
  it("at Gorey he is not to go on deck, and may go ashore", () => {
    const world = newsLevel(1, { news: atGorey() }), s = createSession(world, { scenario: "the-news", seed: 1 });
    expect(execute(s, "go on deck").join(" ")).toMatch(/type ashore/);
    expect(s.quit).toBe(false);
    execute(s, "ashore");
    expect(world.road!.ashore).toBe(true);
  });
});
