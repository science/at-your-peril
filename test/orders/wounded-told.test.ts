/** What the captain is told of the hurt, and by whom (docs/design/the-wounded-first.md; the user, 2026-12-30): M. de Kergoat with the first load, the first lieutenant's counts, and what the boats' people saw upon the beach. */
import { AS_YOU_SEND, leaveWanted } from "../../src/orders/kergoat-leave.ts";
import { describe, expect, it } from "vitest";
import { execute } from "../../src/cli/session.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { ferryLeft, soldiersOf } from "../../src/orders/ferry.ts";
import { FOUND } from "../../src/orders/hurt-first.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { ferryWords } from "../../src/present/service-answers.ts";
import { at, four, inPool, say, until } from "../support/pool.ts";

function down(t = at(16, 15)) {
  const g = inPool(t);
  Object.assign(four(g.w), { where: "ashore", place: "cove", met: true }); soldiersOf(g.w)!.place = "cove";
  return g;
}
const ferried = (w: World) => soldiersOf(w)!.ferried!;
function known(w: World, aboard = 0): void {
  const p = soldiersOf(w)!, f = p.ferried!;
  p.count = FOUND.count; f.hurt = FOUND.hurt; delete f.unknown; f.aboard = aboard; f.hurtAboard = Math.min(aboard, FOUND.hurt); f.leader = "ashore";
}
const count = (d: Record<string, unknown>) => ferryWords({ name: "cutter", how: "again", ...d });

describe("M. de Kergoat", () => {
  it("comes with the first load, tells the captain how it is and begs his pardon, and the clock stops for it once", () => {
    const { s, w } = down(); w.officers.silenced.push("jolly-offered");
    say(s, "send all the boats for the soldiers");
    execute(s, "autopause normal"); let all = "", stops = 0;
    for (let i = 0; i < 40 && ferried(w).aboard < 41; i++) { const said = say(s, "wait 2"); all += said; if (/M\. de Kergoat comes up the side/.test(said)) { stops++; expect(ferried(w).aboard).toBe(0); expect(Object.values(ferried(w).sides ?? {})[0]?.load ?? ferried(w).jolly?.load ?? ferried(w).launch?.load).toBeGreaterThan(0); all += say(s, AS_YOU_SEND); } }
    expect(stops).toBe(1);
    expect(all).toMatch(/beg your pardon, Captain.*a hundred and twenty sound men.*that was true.*a column.*a hundred and eighty.*a hundred and twenty of us are hurt or sick.*sixty.*an army surgeon, and three sisters.*the hurt first.*in your next boat.*midnight/is);
    expect(all).not.toMatch(/lieutenant.*: M\. de Kergoat comes/i);
  }, 120_000);
  it("is laid before the captain on a paper with the picture of him at its head, once (docs/design/night-pictures.md)", () => {
    const { s, w } = down(); say(s, "bring off the soldiers"); const papers: { title: string; shows?: string; unasked?: true; lines: string[] }[] = [];
    for (let i = 0; i < 40 && ferried(w).aboard < 26; i++) { say(s, "wait 2"); papers.push(...s.readings); if (leaveWanted(w)) say(s, AS_YOU_SEND); }
    expect(papers.map((p) => [p.title, p.shows, p.unasked])).toEqual([["M. de Kergoat", "kergoat-news", true]]); expect(papers[0]!.lines.join(" ")).toMatch(/beg your pardon, Captain/);
  }, 120_000);
  it("goes back in the next boat that goes in, and it is said with the count; the doctor and the sisters are with our surgeon", () => {
    const { s, w } = down();
    say(s, "bring off the soldiers");
    const said = until(s, () => ferried(w).aboard === 13, 40);
    expect(said).toMatch(/Thirteen of the hurt up the side, sir, and a hundred and seven more to come before the sound men\. .*slow work.*The cutter's away again, with M\. de Kergoat in her, .*the three sisters.*surgeon/s);
    expect(ferried(w).leader).toBe("ashore");
    expect(until(s, () => ferried(w).aboard === 26, 40)).not.toMatch(/Kergoat comes up|slow work|sisters/);
  }, 120_000);
  it("asks for one boat more by the boat's officer, being on the beach himself", () => {
    const late = { load: 13, left: 87, aboard: 93, how: "late", back: at(19, 20), shuts: at(19, 15), hurt: { load: 13, aboard: 93, left: 27 } };
    expect(count(late)).toMatch(/M\. de Kergoat has sent to ask you for one boat more/);
    expect(count({ ...late, lost: true })).toMatch(/M\. de Kergoat has sent word that he won't ask it of you/);
  });
});

describe("the first lieutenant's counts", () => {
  it("tell the hurt from the sound in plain words", () => {
    expect(count({ load: 19, left: 100, aboard: 80, hurt: { load: 19, aboard: 80, left: 40 } })).toMatch(/^Nineteen of the hurt up the side, sir\. That's eighty aboard, all of them hurt, and forty more to come before the sound men\. The cutter's away again\.$/);
    expect(count({ load: 9, left: 60, aboard: 120, hurt: { load: 9, aboard: 120, left: 0 } })).toMatch(/^Nine up the side, sir, and they're the last of the hurt\. That's a hundred and twenty aboard, and the sixty sound men are to come yet\./);
    expect(count({ load: 13, left: 55, aboard: 125, hurt: { load: 8, aboard: 120, left: 0 } })).toMatch(/^Thirteen up the side, sir, and five of them are the first of the sound men\. That's a hundred and twenty hurt aboard, and five sound, with fifty-five to come yet\./);
    expect(count({ load: 9, left: 58, aboard: 122, hurt: { load: 0, aboard: 113, left: 7 } })).toMatch(/^Nine up the side, sir, and they're the first of the sound men\. That's a hundred and thirteen hurt aboard, and nine sound, with fifty-eight to come yet, seven of them hurt\./);
    expect(count({ load: 19, left: 36, aboard: 144, hurt: { load: 0, aboard: 120, left: 0 } })).toMatch(/^Nineteen of the sound men up the side, sir\. That's a hundred and twenty hurt aboard, and twenty-four sound, with thirty-six to come yet\./);
  });
  it("and say of those who must be left how many are hurt", () => {
    expect(count({ how: "gone", aboard: 91, shore: 89, hurt: { load: 0, aboard: 91, left: 29 } })).toMatch(/ninety-one aboard, all of them hurt, and the other eighty-nine must be left, twenty-nine of them hurt/);
    expect(count({ load: 13, left: 0, aboard: 123, over: true, behind: 57, how: "stopped", hurt: { load: 0, aboard: 120, left: 0 } })).toMatch(/a hundred and twenty-three aboard, a hundred and twenty of them hurt, and fifty-seven left behind, all of them sound/);
    expect(count({ load: 7, left: 0, aboard: 180, how: "all", hurt: { load: 0, aboard: 120, left: 0 } })).toMatch(/That's the last of them, sir: a hundred and eighty aboard, a hundred and twenty of them hurt, and nobody left on the beach\. M\. de Kergoat came up the side after them/);
  });
  it("asked, he says it too", () => {
    const { s, w } = down(); known(w, 80);
    expect(say(s, "how many soldiers are left?")).toMatch(/a hundred of the royalists to come yet, sir, forty of them hurt, with eighty aboard, all of them hurt/i);
    expect(say(s, "how many trips can we make?")).toMatch(/hundred still to come, forty of them hurt.*with the sound men/is);
    for (const line of ["how many of the wounded are still to come?", "how many are hurt?", "are there any wounded left?", "how many sound men are there?"]) expect(say(s, line), line).toMatch(/forty of them hurt/);
  });
  it("in a game kept from before, nobody is hurt and nothing is said of it", () => {
    expect(count({ load: 13, left: 107, aboard: 13 })).toBe("Thirteen of them up the side, sir, and a hundred and seven on the beach yet. The cutter's away again.");
  });
});

describe("the sound men ordered first", () => {
  const LINES = ["send the fit men first", "bring off the sound men before the wounded", "I want the men who can fight first", "take the healthy ones first", "leave the wounded till last", "tell M. de Kergoat to send his fighting men first", "only the sound men in the next boat", "take the fit ones and leave the wounded"];
  for (const line of LINES) it(`${line}: is read`, () => { const { w } = down(); known(w, 40); const r = interpretOffline(line, contextFor(w)).reply; expect(r.kind === "directive" && r.directive.intent.kind).toBe("sound-first"); });
  for (const line of ["send the cutter for the soldiers", "bring off the soldiers", "how many are hurt?", "send the jolly boat first", "bring off the wounded", "send the wounded below"]) it(`${line}: is not`, () => { const { w } = down(); known(w, 40); const r = interpretOffline(line, contextFor(w)).reply; expect(r.kind === "directive" && r.directive.intent.kind).not.toBe("sound-first"); });
  it("is answered plainly, and changes nothing", () => {
    const { s, w } = down(); known(w, 40); const before = JSON.stringify(ferried(w));
    expect(say(s, "send the fit men first")).toMatch(/Ashby.*They're not ours to order, sir\..*hurt.*first/s);
    expect(say(s, "send the fit men first")).toMatch(/It would be the same answer/);
    ferried(w).leader = "aboard"; expect(say(s, "I want the sound men first")).toMatch(/^M\. de Kergoat [^"]*"[^"]*They (?:would not|will not)/);
    ferried(w).leader = "ashore"; delete ferried(w).refused; expect(JSON.stringify(ferried(w))).toBe(before);
  });
  it("before anybody knows of the hurt, or when they are all off, he says how it stands", () => {
    const { s, w } = down(); expect(say(s, "send the fit men first")).toMatch(/none hurt that I know of/);
    known(w, 125); expect(say(s, "send the fit men first")).toMatch(/hurt are all off/);
  });
});

describe("what was seen upon the beach", () => {
  const seen = [/in the glass/, /breast-deep/, /his own coat/, /with a lantern/];
  it("each thing is told once, by somebody who can have seen it", () => {
    const { s, w } = down(at(16, 10)); w.officers.silenced.push("jolly-offered");
    say(s, "send all the boats for the soldiers");
    const all = until(s, () => ferryLeft(w) === 0 || ferried(w).aboard >= 150, 160);
    for (const re of seen) expect(all.match(new RegExp(re.source, "g")) ?? [], String(re)).toHaveLength(1);
    expect(all).toMatch(/Officer of the watch: .*in the glass/);
    expect(ours(w).crew.moored).toBeTruthy();
  }, 120_000);
  it("not with the glass when it is dark", () => {
    const { s, w } = down(at(17, 30));
    say(s, "bring off the soldiers"); expect(until(s, () => ferried(w).aboard === 26, 80)).not.toMatch(/in the glass/);
  }, 120_000);
});
