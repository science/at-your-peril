/** The scenes before the channel's night (docs/design/the-night-joined.md, J3): the castle, the passengers and the chart, as they are for a career with that night, and as they were for one without it. */
import { describe, expect, it } from "vitest";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { begin, beginIn, frameOf, ownOf, say, sayingsOf } from "../../src/exercise/lightbox.ts";

const NIGHT: Record<string, Record<string, string>> = { castle: { word: "well" }, passengers: { mate: "new" }, council: { pilot: "aboard" } };
/** Everything told in a scene, saying these things where they are offered, and else the first that has not been said. */
function told(id: string, facts: Record<string, string>, acts: readonly string[] = []): string {
  const said = new Set<string>(); let p = begin(BOOKS[id]!, { ...NIGHT[id], ...facts }), out = "";
  for (let i = 0; i < 80; i++) {
    const f = frameOf(p); out += [f.answer?.words ?? "", ...f.lines.map((l) => l.words), ...f.says.map((s) => s.told ?? s.words)].join("\n") + "\n"; if (f.end) return out;
    const s = sayingsOf(p), wanted = s.findIndex((x) => acts.includes(x.act) && !said.has(x.act)), n = wanted >= 0 ? wanted : s.length - 1;
    said.add(s[n]!.act); p = say(p, n + 1);
  }
  throw new Error("it does not end");
}
const channel = { castle: { night: "channel" }, passengers: { landing: "channel" }, council: { night: "channel" } } as Record<string, Record<string, string>>;

describe("the castle", () => {
  const all = ["asksPilot", "asksMen", "asksTrust", "takes"];
  it("tells of the men, the channel, the arms, and that nobody will ask where she touched", () => {
    const t = told("castle", channel.castle!, all);
    for (const of of [/between Dahouët and Erquy/, /three miles from the guns at Erquy/, /hundred and twenty/, /channel through those sands that is upon no chart/, /lie outside/, /muskets/, /court martial/, /Nothing about this service will ever be reported or recorded/, /Kergoat/, /must be that night, and it cannot be another/, /Republicans have been hunting/, /give themselves up/, /scatter/]) expect(t).toMatch(of);
    // He cannot know when they would be taken, nor what would be done with them (the user, 2026-12-30).
    expect(t).not.toMatch(/battalion|clerk|twenty-ninth|taken upon it in the morning|be shot|and shot/);
    expect(t).not.toMatch(/three nights: |show them two|the thirtieth|below the cape at Erquy|Keep out of sight of the land until the evening|wait for your boat until an hour before daylight|You may have him for the voyage/);
  });
  it("Renouf goes in her, and he is not to be refused", () => {
    const offered = (p: ReturnType<typeof begin>) => sayingsOf(p).map((s) => s.act);
    let p = begin(BOOKS.castle!, { word: "well", ...channel.castle }); for (const act of ["ready", "friends", "understood", "asksPilot"]) p = say(p, offered(p).indexOf(act) + 1);
    expect(offered(p)).toContain("takes"); expect(offered(p)).not.toContain("declines");
    p = say(p, offered(p).indexOf("asksTrust") + 1); expect(offered(p)).toContain("takes");
  });
  it("he may ask what becomes of them if she takes the ground and is found there in the morning (the rehearsal, 2026-12-29)", () => {
    const t = told("castle", channel.castle!, ["asksGround", ...all]); expect(t).toMatch(/if she takes the ground/); expect(t).toMatch(/burn/);
    let p = begin(BOOKS.castle!, { word: "well", ...channel.castle }); for (const act of ["ready", "friends", "understood"]) p = say(p, sayingsOf(p).findIndex((s) => s.act === act) + 1);
    expect(ownOf(p)!.means.map((m) => m.act)).toContain("asksGround"); expect(told("castle", {}, ["asksGround", ...all])).not.toMatch(/if she takes the ground/);
  });
  it("is as it was for the older night", () => { const t = told("castle", {}, all); expect(t).toMatch(/below the cape at Erquy/); expect(t).not.toMatch(/hundred and twenty|channel|Kergoat|court martial/); });
});

describe("the passengers", () => {
  it("the nephew speaks of his countrymen, and the first lieutenant looks for where to put them", () => {
    const t = told("passengers", channel.passengers!, ["tellsAll"]); expect(t).toMatch(/hundred and twenty men of my own country/); expect(t).toMatch(/fourteen inches to a hammock/);
    const old = told("passengers", {}, ["tellsAll"]); expect(old).not.toMatch(/hundred and twenty/); expect(old).toMatch(/the cove, the three nights/);
  });
});

describe("the chart", () => {
  it("is of the channel: the marks, the hours of the one night, and the two ways of doing it", () => {
    const t = told("council", channel.council!);
    for (const of of [/four small crosses/, /white rock under the mill/, /a quarter to four until a quarter past seven/, /not out again by a quarter past seven/, /cargoes into that bay for twenty years/, /been between those sands/, /lie outside, in good water/, /muskets in the hold/]) expect(t).toMatch(of);
    // She has three boats, and those meant are named (T305, the user: "We now have three boats").
    expect(t).toMatch(/settled that the cutter and the jolly boat are to be in the water before the friends show their light/); expect(t).toMatch(/send in the cutter and the jolly boat.*than those two can carry, and that is about twenty/); expect(t).not.toMatch(/both boats|two boats/);
    expect(t).toMatch(/there is no other night to try it in/); expect(t).not.toMatch(/thirtieth|One in the morning|floats up to the dry sand|Be off by seven/);
    const p = begin(BOOKS.council!, { pilot: "aboard", ...channel.council }); expect(frameOf(p).goals.map((g) => g.id)).toEqual(["agreed"]);
  });
  it("the hour of the boat is asked as before for the older night, and Renouf is spoken of as before", () => { const old = told("council", { pilot: "aboard" }, ["pilotFirst"]); expect(old).toMatch(/One in the morning/); expect(old).toMatch(/taking cargoes in there for twenty years/); });
});

it("each is come to so by a career with that night, and by no other", () => {
  const c = newCareer("Thomas Hale"), at = (channel?: true): Career => ({ ...c, service: { pilot: "smuggler", ...(channel ? { channel } : {}) } });
  for (const [id, fact] of [["castle", "night"], ["passengers", "landing"], ["council", "night"]] as const) { expect(beginIn(BOOKS[id]!, at(true)).facts[fact]).toBe("channel"); expect(beginIn(BOOKS[id]!, at()).facts[fact]).toBe("cove"); }
});
