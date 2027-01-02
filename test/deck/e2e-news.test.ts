/**
 * The road home with the news (docs/design/level-3-the-news.md), played from the page alone as it is started, `npm start the-news`: the chart book, a passage laid off with the
 * tool and carried out by its button, the scenes and the letters on paper, and what came of it. Run it with ./scripts/test.sh deck e2e-news. DECK_SHOTS=<folder> saves a
 * picture of each page, DECK_LOG=<file> all that was read.
 */
import { afterEach, describe, expect, it } from "vitest";
import { RUN } from "./e2e-support.ts";
import { ended, GOREY, OFF_THE_START, onTheRoad, PELICAN, PLYMOUTH, PORTSMOUTH, SOUTH_OF_GUERNSEY, ST_HELENS, WEST_OF_IT } from "./news-page.ts";
import { onThePageAlone, type PageGame } from "./page-only.ts";


describe.skipIf(!RUN)("the road home with the news, played from the page alone", () => {
  let g: PageGame;
  afterEach(() => g?.end());

  it("whole, straight to Plymouth; and then the level again", async () => {
    g = await onThePageAlone(null, { shots: "news-plymouth", start: ["the-news"] });
    const { carry, answer, toChart } = onTheRoad(g);
    await toChart();
    await carry("channel", [PELICAN, PLYMOUTH], "ship", "laid-off");
    const titles = (await answer([/seven of the line/, /don't know it/], ended)).join("; ");
    expect(titles).toMatch(/passage.*letter.*letter.*Plymouth.*Carrow.*newspaper/i);
    await toChart([/Begin again/]);
    expect(g.errors).toEqual([]);
    expect(await g.unsent()).toEqual([]);
  }, 900_000);

  it("hurt, to Jersey, and a letter sent on from there", async () => {
    g = await onThePageAlone(null, { shots: "news-jersey", start: ["the-news", "--hurt"] });
    const { carry, answer, toChart, painted } = onTheRoad(g);
    await toChart();
    await carry("channel", [PELICAN, GOREY]);
    await toChart([/window/, /to the chart/]);
    await carry("channel", [GOREY, SOUTH_OF_GUERNSEY, WEST_OF_IT, ST_HELENS, PORTSMOUTH], "aristocrat", "the-aristocrat");
    const titles = (await answer([/Let him read/, /Lisle/, /seven of the line/, /don't know it/, /Lie here/], ended)).join("; ");
    expect(titles).toMatch(/Aristocrat.*who is to go.*letter.*away.*Gorey.*Lisle to you, Portsmouth.*Spencer.*newspaper/i);
    expect(painted).toContain("LORD SPENCER TO YOU, ADMIRALTY: m3-spencer seen"); expect(painted.join()).not.toMatch(/a card/); console.log(painted.join("\n"));
    expect(g.errors).toEqual([]);
  }, 900_000);

  it("with the corvette taken, sent with one letter while he goes to Plymouth himself", async () => {
    g = await onThePageAlone(null, { shots: "news-hermine", start: ["the-news", "--hurt", "--hermine"] });
    const { carry, answer, toChart } = onTheRoad(g);
    await toChart();
    await carry("channel", [PELICAN, OFF_THE_START, ST_HELENS, PORTSMOUTH], "hermine", "the-hermine");
    await toChart([/Hext/, /seven of the line/, /Copy out/]);
    await carry("channel", [PELICAN, PLYMOUTH]);
    const titles = (await answer([/./], ended)).join("; ");
    expect(titles).toMatch(/passage.*Plymouth.*Hext to you, Portsmouth.*Spencer.*Carrow.*newspaper/i);
    expect(g.errors).toEqual([]);
  }, 900_000);
});
