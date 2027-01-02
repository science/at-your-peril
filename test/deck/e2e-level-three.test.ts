/**
 * Level 3 as one piece (docs/design/level-3-joined.md), played from the page alone as it is started, `npm start level-three`: the morning of the fight by what the page shows and offers,
 * the ending on paper, on to the chart by its button, a passage carried out, and the whole told to its end; and then the morning again. Nothing is typed once the fight is over.
 * The morning (3) is one on which she can be stopped. Run it with ./scripts/test.sh deck e2e-level-three. DECK_SHOTS=<folder>, DECK_LOG=<file> as e2e-news.
 */
import { appendFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { RUN } from "./e2e-support.ts";
import { ended, onTheRoad, PLYMOUTH } from "./news-page.ts";
import { onThePageAlone, type PageGame } from "./page-only.ts";

const OPENS = ["beat to quarters", "make all plain sail", "intercept the strange sail", "run out the guns", "fire as they bear"], BOARD = "board her on the quarter";
/** What he orders of himself, once, when he is told a thing; and which of the answers offered him he likes, best first. As e2e-picket's captain who runs straight in. */
const WHEN: [RegExp, ...string[]][] = [[/She'd carry all sail/, "make all plain sail", BOARD], [/We're up with|opened fire on us/, BOARD], [/Clear of each other|hauls off|leaving us/, BOARD]];
const LIKES = [/^send the .* to take possession/, /signal .* to follow us$/, /^heave to$/, /^make for /, /^boarders away$/, /^board her/, /^second party away$/, /^keep her fast$/, /^rally/, /^fire at/, /^run out the/, /^hold on$/, /^yes$/];

describe.skipIf(!RUN)("level 3, whole, from the page alone", () => {
  let g: PageGame;
  afterEach(() => g?.end());
  it("she is fought and taken, the news is carried to Plymouth, and the morning is offered again", async () => {
    g = await onThePageAlone(null, { shots: "level-three", seed: 3, start: ["level-three"] });
    const { carry, answer, toChart, place } = onTheRoad(g), log = (x: string) => { if (process.env.DECK_LOG) appendFileSync(process.env.DECK_LOG, `${x}\n`); };
    const putAway = async () => { for (let i = 0; i < 20 && /your orders/i.test((await g.offered()).title); i++) { await g.page.keyboard.press("Escape"); await g.page.waitForTimeout(500); } };
    await g.page.waitForFunction(() => !(document.querySelector("#paper") as HTMLElement).hidden, undefined, { timeout: 240_000 });
    await putAway();
    await g.page.evaluate(() => { (window as unknown as { __seldom?: boolean }).__seldom = true; });
    await g.page.click('#log-tabs button[data-filter="alerts"]');
    let all = "", last = "";
    // Told of the frigate, he sees her: the painting is up while the clock stands still, and his next order puts it away.
    const seen: string[] = [], told = async (r: string) => {
      const glass = /can't swear to it/.test(r) ? "m3-frigate-far" : /That sail has risen[^.]*(?:five|six|seven) miles/.test(r) ? "m3-frigate" : null;
      if (glass) { await g.page.waitForSelector(`#glimpse:not([hidden]) img[src*="/${glass}.webp"]`, { timeout: 60_000 }); seen.push(glass); await g.shot(glass); await g.page.setViewportSize({ width: 1920, height: 1080 }); await g.shot(`${glass}-wide`); await g.page.setViewportSize({ width: 1280, height: 720 }); } else expect(await g.page.evaluate(() => !(document.querySelector("#glimpse") as HTMLElement).hidden)).toBe(false);
    };
    const over = async () => /day is over/i.test((await g.offered()).title), say = async (x: string) => { const r = (await g.type(x)).join(" "); all += ` ${r}`; log(`> ${x}\n   ${r}`); await told(r); return r; };
    for (let i = 0; i < 12 && !/Now why should she do that/.test(all); i++) await say("next");
    for (const x of OPENS) await say(x);
    const when = [...WHEN];
    for (let i = 0; i < 200 && !(await over()); i++) {
      const answers = await g.page.evaluate(() => [...document.querySelectorAll("#alerts .alert button")].map((b) => b.textContent!.trim())), pick = LIKES.map((l) => answers.find((x) => l.test(x) && x !== last)).find(Boolean);
      const said = await say(pick ?? "next"), k = when.findIndex(([x]) => x.test(said)); last = pick ?? "";
      if (k >= 0) for (const x of when.splice(k, 1)[0]!.slice(1) as string[]) if (!(await over())) await say(x);
    }
    expect(await over()).toBe(true);
    // The game is a live one, and in some mornings the day is over before she has risen, or she is nearer then than she is painted.
    expect(seen[0]).toBe("m3-frigate-far");
    await g.page.evaluate(() => { (window as unknown as { __seldom?: boolean }).__seldom = false; });
    expect(all).toMatch(/Deck there! Another sail, to the southward/); expect(all).toMatch(/I can count seven/);
    const end = await g.offered(); log(`${end.title}\n${end.words}`); await g.shot("the-day-is-over"); expect(end.on).toBe("Go on"); expect(end.words).toMatch(/seven ships of the line that Mr Hext counted/);
    await answer([/^Go on$/], (o) => /slate/i.test(o.title));
    // The page opened afresh while the slate is before him has the slate on it (an independent play's did not load, on a busy machine, 2027-01-01).
    await g.page.reload(); await g.page.waitForFunction(() => /slate/i.test(document.querySelector("#paper:not([hidden])")?.textContent ?? ""), undefined, { timeout: 240_000 });
    await toChart([]);
    await g.page.waitForFunction(() => !(document.querySelector("#chart") as HTMLElement).hidden, undefined, { timeout: 240_000 });
    await carry("channel", [await place(), PLYMOUTH], "ship", "laid-off");
    const titles = (await answer([/seven of the line/, /Copy out|don't know it/], ended)).join("; "); expect(titles).toMatch(/passage.*letter.*Plymouth.*Carrow.*newspaper/i);
    await answer([/Begin again on the morning/], (o) => /your orders/i.test(o.title));
    expect(g.errors).toEqual([]);
  }, 2_400_000);
});
