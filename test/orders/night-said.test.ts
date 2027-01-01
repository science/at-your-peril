/**
 * What was said and asked on the landing night where it was not so, or was so no longer (an independent player's night, 2027-01-01): the drum offered again and again after a no; men
 * down "at the guns" with nobody at them; the sail to be taken off that was coming off already; afloat told by two of them; the lead hove on dry sand; and nothing of the bar on the way out.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { alertsOf, createSession, execute } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { keepLead } from "../../src/orders/lead.ts";
import { FIELD_PIECE } from "../../src/orders/field-gun.ts";
import { casualtiesOf } from "../../src/orders/damage.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { pressChecks } from "../../src/orders/on-the-ground.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { launchIs } from "../../src/present/speaker.ts";
import { describeEvent } from "../../src/present/text.ts";
import { keptWorld } from "../support/kept.ts";
import { at, four, inPool, say, soldiers } from "../support/pool.ts";
import { frigateAtSea, sail } from "./support.ts";

describe("fired into, and not at quarters", () => {
  const hit = (w: World, by: string) => { casualtiesOf(ours(w)).log.push({ t: w.t, by, kind: "through", men: 0 }); };
  const asked = (events: GameEvent[]) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === "to-quarters").length;
  /** A shot into her, and six minutes with none. */
  const spell = (w: World, by = "her") => { hit(w, by); return asked(sail(w, 360)); };
  const once = (w: World, by = "her") => { hit(w, by); return asked(sail(w, 30)); };
  it("told no, he does not ask again of the same enemy, however long between her shots", () => {
    const w = frigateAtSea(); expect(once(w)).toBe(1); answerInquiry(w, false);
    for (let i = 0; i < 5; i++) expect(spell(w), `spell ${i}`).toBe(0);
  });
  it("another enemy, and he asks; and told no of both, he asks of neither", () => {
    const w = frigateAtSea(); once(w); answerInquiry(w, false); expect(spell(w)).toBe(0);
    expect(once(w, "another")).toBe(1); answerInquiry(w, false); expect(spell(w, "another")).toBe(0); expect(spell(w)).toBe(0);
  });
  it("beaten to quarters and stood down again since, it is asked afresh", () => {
    const w = frigateAtSea(); once(w); answerInquiry(w, false); beatToQuarters(w); sail(w, 60); delete ours(w).quarters;
    sail(w, 300); expect(once(w)).toBe(1);
  });
  it("on the sand she was refused, and afloat he asks once more", () => {
    const { w } = inPool(at(19, 30)), me = ours(w); me.ship.aground = { since: w.t, at: "midships", lacking: 1, borne: 1, bottom: "sand" };
    w.officers.inquiry = null; const on = (k: string) => w.officers.findings.some((f) => f.kind === k);
    Object.assign(me.ship, onTheLine(-900, 90)); w.t = at(21); delete me.crew.moored; for (const a of me.anchors ?? []) a.where = "stowed" as never;
    sail(w, 60); expect(me.ship.aground).toBeDefined(); w.officers.inquiry = null;
    hit(w, FIELD_PIECE.id); sail(w, 5); expect(on("to-quarters")).toBe(true); w.officers.inquiry = null; w.officers.noQuarters = { by: [FIELD_PIECE.id], aground: true };
    hit(w, FIELD_PIECE.id); sail(w, 5); expect(on("to-quarters")).toBe(false);
    Object.assign(me.ship, onTheLine(-900, 0), { u: 0, v: 0, r: 0 }); w.t = at(16, 40); sail(w, 240); expect(me.ship.aground).toBeUndefined(); w.officers.inquiry = null;
    hit(w, FIELD_PIECE.id); sail(w, 5); expect(on("to-quarters")).toBe(true);
  });
  it("the men who are down are at the guns only when the guns are manned", () => {
    const w = frigateAtSea(), told = (men: number) => describeEvent({ t: w.t, type: "DamageReported", significance: 2, data: { role: "first-lieutenant", items: [{ what: "men", men }] } }, w)!;
    expect(told(4)).toMatch(/Several men down, sir/); expect(told(4)).not.toMatch(/gun/); expect(told(12)).toMatch(/A good many men down, sir/); expect(told(12)).not.toMatch(/gun|crews/);
    beatToQuarters(w); expect(told(4)).toMatch(/Several men down at the guns/); expect(told(12)).toMatch(/short-handed/);
  });
});

/** On the sand of the channel, the wind blowing her on to it, under her topsails. */
const blownOn = keptWorld(() => {
  const w = pilotsLevel(1), me = ours(w); delete w.reckoned; delete w.channel!.planning; w.t = at(18, 30); me.lights = "darkened";
  Object.assign(me.ship, onTheLine(-900, 95), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  sail(w, 30); return w;
});

describe("aground", () => {
  it("the sail is not to be taken off her that is ordered off her, and coming off", () => {
    const w = blownOn(), me = ours(w); expect(me.ship.aground).toBeDefined();
    expect(pressChecks(w, me).map((f) => f.facts.on)).toEqual(["yes"]);
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }); sail(w, 2);
    expect(Object.values(me.ship.sails).some((x) => x.stage !== "furled")).toBe(true); expect(pressChecks(w, me)).toEqual([]);
  });
  /** Her keel clear of it, as the tide or her sails have brought her. */
  const comesOff = (w: World) => { Object.assign(ours(w).ship, onTheLine(-900, 0), { u: 0, v: 0, r: 0 }); w.t = at(16, 40); };
  const stillness = (w: World) => { for (const x of Object.values(ours(w).ship.sails)) x.stage = "furled"; issueOrder(w, { kind: "make-sail", preset: "bare poles" }); };
  it("she floats is told once: not after the captain has been told so", () => {
    const floats = (w: World) => sail(w, 240).filter((e) => e.type === "Floated" && describeEvent(e, w) !== null).length;
    const a = blownOn(); stillness(a); comesOff(a); expect(floats(a)).toBe(1);
    const b = blownOn(); stillness(b); comesOff(b); const s = createSession(b, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); sail(b, 2);
    expect(execute(s, "wait until she floats").join("\n")).toMatch(/She's afloat, sir\./); expect(floats(b)).toBe(0);
  });
  it("where he had said that the tide would not lift her, and her sails have her off, he says that it was the sails", () => {
    const w = blownOn(), me = ours(w); w.channel!.sand = { since: w.t - 300, last: w.t, says: "stays" };
    comesOff(w); const e = sail(w, 300).find((x) => x.type === "Floated"); expect(e).toBeDefined();
    expect(describeEvent(e!, w)).toMatch(/She's off, sir.*sails.*not the tide/); expect(me.ship.aground).toBeUndefined();
  });
  it("with no water at her side the leadsman says so once, and heaves no more till there is some to sound", () => {
    const w = blownOn(), me = ours(w); stillness(w); w.t = at(20, 17); keepLead(w, me, { by: "captain" });
    const casts = sail(w, 2400).filter((e) => e.type === "Sounding").map((e) => e.data!.fathoms as number);
    expect(casts.filter((x) => x === 0).length).toBeLessThanOrEqual(1); expect(casts.length).toBeLessThanOrEqual(2);
  });
});

describe("out over the bar", () => {
  const out = PILOTS_LINE + 180;
  const going = (lead: boolean): World => {
    const { w } = inPool(at(18, 40)), me = ours(w); w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; w.shoreParties!.find((p) => p.kind !== "passengers")!.where = "ship";
    w.officers.inquiry = null; sail(w, 2); delete me.crew.moored; me.anchors = [];
    Object.assign(me.ship, onTheLine(-1100, 0), { heading: out, u: 4 * KNOT, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: out }; issueOrder(w, { kind: "make-sail", preset: "topsails" });
    delete w.reckoned;
    if (lead) keepLead(w, me, { by: "captain" }); else me.lead = { on: false, by: "captain", chains: 1, next: w.t };
    return w;
  };
  const told = (w: World, secs: number) => sail(w, secs).filter((e) => e.type === "Remark" && e.data!.kind === "on-the-bar").map((e) => ({ t: e.t, words: describeEvent(e, w)! }));
  it("the pilot says once that she is over it and clear, when the lead has deepened", () => {
    const w = going(true), said = told(w, 1500); expect(said.map((x) => x.words)).toHaveLength(1);
    expect(said[0]!.words).toMatch(/over the bar, Captain, and clear of it.*fathoms/);
    expect(ours(w).casts!.some((c) => c.t <= said[0]!.t && c.fathoms! >= 5)).toBe(true); expect(ours(w).casts!.filter((c) => c.t < said[0]!.t - 60).every((c) => c.fathoms! < 5.5)).toBe(true);
  });
  it("with no man in the chains it is by the log, and he says so", () => {
    const said = told(going(false), 1500); expect(said).toHaveLength(1); expect(said[0]!.words).toMatch(/By the log.*over the bar/); expect(said[0]!.words).not.toMatch(/fathoms/);
  });
});

it("a question with its order beside it has a no beside that", () => {
  const { s, w } = inPool(at(18, 30)); ours(w).lights = "darkened"; Object.assign(four(w), { where: "ashore", place: "cove", met: true }); w.service!.ended = "landed"; Object.assign(soldiers(w), { place: "cove" });
  say(s, "wait 12"); w.officers.inquiry = null; const all = say(s, "next"); expect(all).toMatch(/Shall we send the boats.*\?/); expect(w.levelOrders?.proposed).toBeDefined();
  const a = alertsOf(s).find((x) => x.kind === "choice" && x.text.endsWith("?")); expect(a, all).toBeDefined(); expect(a!.answers.at(-1)).toBe("no"); expect(a!.answers.length).toBeGreaterThan(1);
  // It lies there longer than a yes is heard for, and so does its no.
  w.levelOrders!.proposed!.t -= 400; expect(alertsOf(s).find((x) => x.text === a!.text)!.answers.at(-1)).toBe("no");
  say(s, "no"); expect(alertsOf(s).some((x) => x.kind === "choice" && x.text === a!.text)).toBe(false);
});

it("the launch is, and not the launch's", () => {
  expect(launchIs("The launch's in the water, sir. The cutter's in tow, and the launch's alongside.")).toBe("The launch is in the water, sir. The cutter's in tow, and the launch is alongside.");
  expect(launchIs("The launch's carronade, in the launch's bow. The launch's crew are in her.")).toBe("The launch's carronade, in the launch's bow. The launch's crew are in her.");
  const { s } = inPool(); say(s, "hoist out the launch"); say(s, "wait 25"); expect(say(s, "where is the launch?")).toMatch(/The launch is /);
});
