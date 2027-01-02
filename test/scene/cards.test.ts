/** The stand-in cards of pictures not yet painted (T219; tools/scene/cards.json, cards.py): one list for the cards and for whoever paints them. */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { paintingsAt, type Book } from "../../src/exercise/lightbox.ts";
import { councilOf } from "../../src/exercise/council.ts";
import { cuttingOut } from "../../src/exercise/cutting-words.ts";
import { storming } from "../../src/exercise/storming-words.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { judged, proposals, settled } from "../../src/exercise/council-plans.ts";
import { morningChoices, nightFor, raidNightFor, reportDay } from "../../src/exercise/week-day.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { createWeek, weekDays } from "../../src/exercise/week.ts";

interface Card { title: string; place: string; who: string[]; seen: string; size: string }
interface Cards { people: Record<string, string>; places: Record<string, string>; pictures: Record<string, Card>; /** To be made, and asked for by no scene yet (docs/design/night-pictures.md). */ planned: Record<string, Card> }
const cards = JSON.parse(readFileSync("tools/scene/cards.json", "utf8")) as Cards, there = new Set(readdirSync("tools/scene/public/stills"));

const picturesOf = (b: Book) => [...Object.values(b.cast?.as ?? {}).flatMap((x) => Object.values(x)), ...Object.values(b.cast?.else ?? {}), b.opens, ...Object.values(b.gallery).flat(), ...Object.keys(b.moments).flatMap((m) => paintingsAt(b, m))];
/** Every picture that the officers' council shows (T227), which is made each morning: over many weeks, with this man's plan taken or that one's. */
function atBreakfast(): string[] {
  const out = new Set<string>();
  // One week in four has the royalist soldiers in it, and their officer at the table (T298), or their doctor, when he was left in France.
  for (let s = 1; s <= 16; s++) { const w = createWeek(s, 29, s % 4 ? {} : { royalists: { ...royalistsOf(120), ...(s % 8 ? {} : { leader: "ashore" as const }) } }); while (w.day <= weekDays(w)) { const co = companyOf(null, w), ps = proposals(w, co); for (const p of picturesOf(councilOf(w, co).book)) out.add(p); settled(w, ps[s % ps.length]!, []); const cs = morningChoices(w), aim = JSON.stringify(ps[s % ps.length]!.aims[0]); reportDay(w, cs.find((c) => JSON.stringify(c) === aim) ?? cs[0]!); judged(w); w.council = { held: 1, said: {} }; } }
  return [...out];
}

/** Every picture that a night with the boats shows (T227), over many nights. */
function byNight(): string[] {
  const out = new Set<string>();
  for (let s = 1; s <= 40; s++) { const w = createWeek(s); w.temptations = [{ id: "her", kind: "privateer", district: "saint-quay", harbour: "saint-quay", known: 1, state: "there" }]; for (const p of picturesOf(cuttingOut(nightFor(w, { kind: "take", district: "saint-quay", temptation: "her" }), companyOf(null, w), "tonight").book)) out.add(p); for (const p of picturesOf(storming(raidNightFor(w, { kind: "raid", district: "brehat", battery: "brehat" }), companyOf(null, w), "tonight").book)) out.add(p); }
  return [...out];
}

/** What is laid over the deck in a sheet of paper, while the clock stands still: M. de Kergoat with his news (T291), and level 3's papers. */
const onPaper = ["src/cli/session.ts", "src/exercise/news-words.ts", "src/present/picket-words.ts"].flatMap((f) => [...readFileSync(f, "utf8").matchAll(/shows: "([a-z0-9-]+)"/g)].map((m) => m[1]!));

/** At the head of a page of mission 2's end (`Beat.shows`): one that is still planned has no file, and its page is shown without it. */
const atTheEnd = [...readFileSync("src/exercise/service-close.ts", "utf8").matchAll(/shows: ([^,}]+)/g)].flatMap((m) => [...m[1]!.matchAll(/"([a-z0-9-]+)"/g)].map((q) => q[1]!)).filter((n) => !(n in cards.planned));

describe("the pictures of mission 2's opening, and of the officers' council", () => {
  it("are each in the list, with people and a place that are described, and each has its card or its painting", () => {
    for (const [name, p] of Object.entries(cards.pictures)) { expect(there.has(`${name}.webp`), name).toBe(true); expect(cards.places[p.place], name).toBeTruthy(); for (const w of p.who) expect(cards.people[w], `${name}: ${w}`).toBeTruthy(); }
  });
  it("are all that the scenes of mission 2, the council, the boats and level 3 show, and none that nothing shows", () => {
    const shown = new Set([...["castle", "passengers", "council", "hurt", "gorey"].flatMap((b) => picturesOf(BOOKS[b]!)), ...atBreakfast(), ...byNight(), ...onPaper, ...atTheEnd]);
    expect([...shown].sort()).toEqual(Object.keys(cards.pictures).sort());
  });
  it("and those that are planned are described in the same way, stand in the plan, and are nowhere in the game yet", () => {
    const plan = readFileSync("docs/design/night-pictures.md", "utf8");
    for (const [name, p] of Object.entries(cards.planned)) {
      expect(cards.pictures[name], name).toBeUndefined(); expect(there.has(`${name}.webp`), name).toBe(false); expect(plan, name).toContain(`\`${name}\``);
      expect(cards.places[p.place], name).toBeTruthy(); for (const w of p.who) expect(cards.people[w], `${name}: ${w}`).toBeTruthy(); expect(p.title && p.seen, name).toBeTruthy(); expect(p.size, name).toMatch(/^(3840x2160|2048x1152)$/);
    }
  });
});
