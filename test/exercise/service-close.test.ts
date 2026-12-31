/**
 * Mission 2's close as the user changed it (tickets.md, T110; mission-2-joined.md, Decided here 15 to 19): after the
 * pickup a scene at Gorey and Mont Orgueil with the passengers and Captain d'Auvergne, then d'Auvergne's private letter
 * to Admiral Sir Edmund Carrow and Sir Edmund's answer; esteem in the service in place of the Gazette.
 */
import { carrowLetter } from "../../src/exercise/service-close.ts";
import { describe, expect, it } from "vitest";
import { acquaintance, migrateCareer, newCareer, type Career } from "../../src/exercise/career.ts";
import { pickupEnded } from "../../src/exercise/service.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { applyEffects, type Effect, type SceneScript } from "../../src/exercise/scenes.ts";
import { dauvergneAs, PASSENGERS, RENOUF } from "../../src/exercise/jersey.ts";
import { papers } from "../../src/exercise/papers.ts";

/** A career that met d'Auvergne and the passengers at Jersey, waiting at the pickup with a week done. */
function atPickup(destroyed: string[], o: { prizes?: string[]; renouf?: boolean; killed?: number } = {}): Career {
  let c = newCareer("Thomas Hale");
  const meetHim: Effect[] = [{ meet: dauvergneAs(1) }];
  const met: Effect[] = [...meetHim, ...PASSENGERS.map((p) => ({ meet: p })), ...(o.renouf ? [{ meet: RENOUF }] : [])];
  c = applyEffects(c, met, "jersey");
  const week = createWeek(3);
  for (const b of destroyed) week.targets[b] = "destroyed";
  week.prizes = o.prizes ?? [];
  week.killed = o.killed ?? 0;
  return { ...c, path: ["a-particular-service"], service: { part: "pickup", landed: "landed", week } };
}

const text = (s: SceneScript) => s.beats.flatMap((b) => b.lines).join(" ").replace(/\s+/g, " ");
const regard = (c: Career, id: string) => acquaintance(c, id)?.regard ?? NaN;

describe("the close's steps, and esteem in place of the Gazette", () => {
  it("the pickup is followed by Gorey and Mont Orgueil, then Sir Edmund's answer", () => {
    const c = pickupEnded(atPickup(["erquy"]), "taken-off");
    expect(c.path).toEqual(["service-close", "carrow-answer"]);
    expect(c.gazetted).toEqual([]);
  });

  it("Sir Edmund's regard and the seamanship standing move as a gazetted action's would: +2, +1, 0", () => {
    const before = atPickup([]);
    const by = (destroyed: string[]) => {
      const c = pickupEnded(atPickup(destroyed), "taken-off");
      return { carrow: regard(c, "carrow") - regard(before, "carrow"), sea: c.standing.seamanship - before.standing.seamanship, dauvergne: regard(c, "dauvergne") - regard(before, "dauvergne") };
    };
    expect(by(["erquy", "la-latte"])).toEqual({ carrow: 2, sea: 2, dauvergne: 2 });
    expect(by(["erquy"])).toEqual({ carrow: 1, sea: 1, dauvergne: 1 });
    expect(by([])).toEqual({ carrow: 0, sea: 0, dauvergne: -1 });
  });

  it("an approved or distinguished service is spoken of in the service, in the papers beside the Gazette", () => {
    const c = pickupEnded(atPickup(["erquy"]), "taken-off");
    expect(c.esteem).toEqual(["a particular service on the Breton coast, 1796"]);
    expect(papers(c).join(" ")).toMatch(/Spoken of in the service: a particular service on the Breton coast, 1796\./);
    expect(pickupEnded(atPickup([]), "taken-off").esteem ?? []).toEqual([]);
  });

  it("a career saved waiting at the old close alone is given Sir Edmund's answer after it", () => {
    const old = { ...pickupEnded(atPickup(["erquy"]), "taken-off"), path: ["service-close"] };
    expect(migrateCareer(JSON.parse(JSON.stringify(old))).path).toEqual(["service-close", "carrow-answer"]);
  });
});

describe("Gorey and Mont Orgueil: the passengers go ashore, and d'Auvergne hears the week", () => {
  const scene = (c: Career) => SCENES["service-close"](c);

  it("each passenger parts by how he stands, and the abbé names the men lost", () => {
    const c = pickupEnded(atPickup(["erquy"], { killed: 7 }), "taken-off");
    c.ashore.find((a) => a.id === "kerhallec")!.regard = 2;
    const warm = text(scene(c));
    expect(warm).toMatch(/the count/i);
    expect(warm).toMatch(/Mademoiselle Corlay/);
    expect(warm).toMatch(/the abbé/i);
    expect(warm).toMatch(/seven/);
    c.ashore.find((a) => a.id === "kerhallec")!.regard = -1;
    expect(text(scene(c))).not.toEqual(warm);
  });

  it("what became of the gold is told, by what the week did for them on the road", () => {
    const told = (destroyed: string[], change: (c: Career) => void = () => {}) => { const c = pickupEnded(atPickup(destroyed), "taken-off"); change(c); return text(scene(c)); };
    expect(told(["saint-quay"])).toMatch(/the count tells you .* the men at Lamballe were paid .* because the battery at Saint-Quay had been blown up/);
    expect(told([])).toMatch(/most of it is in France still, under a hearthstone/);
    expect(told([], (c) => { c.service!.week!.attention.brehat = 0.4; })).toMatch(/because there was an English sloop off Bréhat/);
    // Noise at Erquy is noise over their heads.
    expect(told(["erquy"])).toMatch(/hearthstone.*soldiers quartered at Erquy/); expect(told(["saint-quay"])).not.toMatch(/quartered at Erquy/);
    // The count cold, or his nephew killed: Mademoiselle Corlay tells it.
    expect(told(["saint-quay"], (c) => { c.ashore.find((a) => a.id === "kerhallec")!.regard = -1; })).toMatch(/Mademoiselle Corlay tells you what she would not/);
    expect(told(["saint-quay"], (c) => { c.service!.nephewKilled = true; })).toMatch(/Mademoiselle Corlay tells you/);
  });

  it("Sir Edmund says of a poor week what was done in it, and not that the coast was kept in alarm (T275)", () => {
    const letter = (days: [object, string][], change: (c: Career) => void = () => {}) => {
      const c = pickupEnded(atPickup([]), "taken-off"); c.service!.week!.log = days.map(([choice, outcome], i) => ({ day: i + 1, choice, how: "reported", outcome, words: "" }) as never); change(c);
      const said = carrowLetter(c).lines.join(" "); expect(said).not.toMatch(/in alarm|undefined|NaN/); return said;
    };
    const look = [{ kind: "look", district: "saint-cast", harbour: "saint-cast" }, "looked"] as [object, string], show = [{ kind: "show", district: "brehat" }, "seen"] as [object, string];
    const raid = (outcome: string) => [{ kind: "raid", district: "saint-quay", battery: "saint-quay" }, outcome] as [object, string];
    expect(letter([look, show])).toMatch(/looked into Saint-Cast, and showed yourself off Bréhat, and struck nothing/);
    expect(letter([raid("beaten-off"), show])).toMatch(/tried the battery at Saint-Quay, and were beaten off/);
    expect(letter([look, raid("spiked")])).toMatch(/spiked the guns of the battery at Saint-Quay/);
    expect(letter([raid("withdrawn")])).toMatch(/went in for the battery at Saint-Quay, and came away/);
    expect(letter([[{ kind: "show", district: "brehat" }, "kept-off"], [{ kind: "offing" }, "quiet"]])).toMatch(/the wind kept you off/);
    const prize = letter([look], (c) => { const w = c.service!.week!; w.temptations = [{ id: "privateer", kind: "privateer", district: "brehat", harbour: "brehat", state: "taken" }]; w.prizes = ["privateer"]; });
    expect(prize).toMatch(/You took a privateer lugger/); expect(prize).not.toMatch(/struck nothing/);
    expect(letter([[{ kind: "offing" }, "quiet"], [{ kind: "anchorage" }, "rode-it-out"]])).toMatch(/lay a week off that coast/);
  });

  it("the count tells what he can have seen of the soldiers at Erquy, and not lanterns that the captain never saw (T275)", () => {
    const said = text(scene(pickupEnded(atPickup(["erquy"]), "taken-off")));
    expect(said).toMatch(/soldiers quartered at Erquy/); expect(said).toMatch(/barn/); expect(said).toMatch(/until it was dark/); expect(said).not.toMatch(/lantern|walked the cliff/);
  });

  it("Captain d'Auvergne asks for the log, and it says that she was raiding along the coast by his orders, and nothing of the passengers, the gold or the ground she lay on (T275, the user)", () => {
    const castle = (c: Career) => scene(c).beats.find((b) => b.title === "Mont Orgueil")!.lines.join(" ").replace(/\s+/g, " ");
    const quiet = castle(pickupEnded(atPickup([]), "taken-off")), raided = castle(pickupEnded(atPickup(["erquy"], { prizes: [] }), "taken-off"));
    for (const t of [quiet, raided]) { expect(t).toMatch(/asks for the log/); expect(t).toMatch(/by (?:his|your) orders? from Jersey|orders of the Captain at Jersey/); expect(t).toMatch(/nothing in it of the four passengers/); expect(t).not.toMatch(/soldier|royalist|aground|undefined/); }
    expect(raided).toMatch(/Erquy/); expect(quiet).not.toMatch(/powder/);
    const at = atPickup([]), sand = castle(pickupEnded({ ...at, service: { ...at.service, stranded: { landing: "ground" } } } as Career, "taken-off"));
    expect(sand).toMatch(/never in less than four fathoms/); expect(quiet).not.toMatch(/four fathoms/);
    // No choice is added by it, and none of its numbers moved.
    expect(scene(pickupEnded(atPickup([]), "taken-off")).beats[1]!.choices).toHaveLength(3);
  });

  it("the day and the reason are the week's own: what drew the guard off, and when (a third newcomer's week)", () => {
    const told = (log: [number, object, string][], attention: Record<string, number>, change: (c: Career) => void = () => {}) => {
      const c = pickupEnded(atPickup([]), "taken-off"), week = c.service!.week!;
      Object.assign(week.attention, attention);
      week.log = log.map(([day, choice, outcome]) => ({ day, choice, how: "reported", outcome, words: "" }) as never);
      change(c);
      return text(scene(c));
    };
    const look = (district: string, harbour: string) => ({ kind: "look", district, harbour }), raid = { kind: "raid", district: "saint-quay", battery: "saint-quay" };
    // Spiked by night on the third day, Friday 2 December, and shown off Bréhat at the end of the week, where the coast is most awake.
    const spiked = told([[1, look("saint-cast", "saint-cast"), "looked"], [3, raid, "spiked"], [5, look("brehat", "brehat"), "looked"], [6, { kind: "show", district: "brehat" }, "seen"]], { brehat: 0.48, "saint-quay": 0.37 });
    expect(spiked).toMatch(/marched off along the coast on the Saturday, because the battery at Saint-Quay had been taken in the night, and its guns spiked/);
    expect(spiked).not.toMatch(/off Bréhat, and nobody/);
    // Captain d'Auvergne does not take it back: no battery is down, and the road was empty all the same.
    expect(spiked).toMatch(/as many batteries on that coast as there were/);
    expect(spiked).not.toMatch(/more to think of than it has/);
    // Only seen: the first day she was off that stretch of the coast.
    expect(told([[5, look("brehat", "brehat"), "looked"], [6, { kind: "show", district: "brehat" }, "seen"]], { brehat: 0.48 })).toMatch(/on the Sunday, because there was an English sloop off Bréhat/);
    // A week that drew nobody off: he had hoped for more.
    expect(told([], {})).toMatch(/more to think of than it has/);
  });

  it("gold lost in the surf is not carried to Lamballe by anybody", () => {
    const at = atPickup(["saint-quay"]), c = pickupEnded({ ...at, service: { ...at.service, goldLost: true } }, "taken-off");
    expect(text(scene(c))).not.toMatch(/Lamballe were paid|gold over/);
  });

  it("an officer lost is named by the abbé", () => {
    const c = pickupEnded(atPickup(["erquy"], { killed: 3 }), "taken-off");
    const lisle = c.people.find((p) => p.role === "second-lieutenant")!;
    lisle.fate = "killed";
    expect(text(scene(c))).toContain(lisle.name);
  });

  it("Renouf comes into it only if he was shipped", () => {
    expect(text(scene(pickupEnded(atPickup(["erquy"]), "taken-off")))).not.toMatch(/Renouf/);
    expect(text(scene(pickupEnded(atPickup(["erquy"], { renouf: true }), "taken-off")))).toMatch(/Renouf/);
  });

  it("how he parts with them moves their regard, and each is remembered as he last saw them", () => {
    const c = pickupEnded(atPickup(["erquy"]), "taken-off");
    const [castle, ship, again] = scene(c).beats[0]!.choices!;
    const up = applyEffects(c, castle!.effects, "service-close");
    expect(regard(up, "kerhallec")).toBe(regard(c, "kerhallec") + 1);
    expect(regard(up, "corlay")).toBe(regard(c, "corlay") + 1);
    for (const p of PASSENGERS) expect(acquaintance(up, p.id)!.last).toMatch(/Gorey|Mont Orgueil|castle/);
    expect(papers(up).join(" ")).toMatch(/Last seen: /);
    const stayed = applyEffects(c, ship!.effects, "service-close");
    expect(stayed.people.find((p) => p.role === "first-lieutenant")!.regard).toBe(c.people.find((p) => p.role === "first-lieutenant")!.regard + 1);
    const asked = applyEffects(c, again!.effects, "service-close");
    expect(regard(asked, "corlay")).toBe(regard(c, "corlay") + 1);
    expect(asked.ledger.some((e) => e.who === "corlay" && e.kind === "owes-him")).toBe(true);
  });

  it("what he tells d'Auvergne moves his regard; asking for the ship again is a presumption unless he stands well", () => {
    const c = pickupEnded(atPickup(["erquy"]), "taken-off");
    const [all, done, again] = scene(c).beats[1]!.choices!;
    expect(regard(applyEffects(c, all!.effects, "x"), "dauvergne")).toBe(regard(c, "dauvergne") + 1);
    expect(regard(applyEffects(c, done!.effects, "x"), "dauvergne")).toBe(regard(c, "dauvergne"));
    const cold = structuredClone(c);
    cold.ashore.find((a) => a.id === "dauvergne")!.regard = 0;
    expect(regard(applyEffects(cold, SCENES["service-close"](cold).beats[1]!.choices![2]!.effects, "x"), "dauvergne")).toBe(-1);
    expect(regard(applyEffects(c, again!.effects, "x"), "dauvergne")).toBe(regard(c, "dauvergne") + 1);
  });
});

describe("Sir Edmund's letter, and nothing of d'Auvergne's own (T233, the user)", () => {
  const scene = (c: Career) => SCENES["carrow-answer"](c);

  it("the captain sees one letter, Sir Edmund's, which tells him d'Auvergne's praise if he earned it: warm, plain or stony, and never for the Gazette", () => {
    const warm = text(scene(pickupEnded(atPickup(["erquy", "la-latte"]), "taken-off")));
    const plain = text(scene(pickupEnded(atPickup(["erquy"]), "taken-off")));
    const cold = text(scene(pickupEnded(atPickup([]), "taken-off")));
    for (const t of [warm, plain, cold]) { expect(t).toMatch(/E\. Carrow/); expect(t).not.toMatch(/most obedient servant, d'Auvergne|copy|enclose/); }
    expect(plain).toMatch(/Gazette/);
    expect(warm).toMatch(/warmest/);
    expect(plain).not.toMatch(/warmest/);
    expect(cold).toMatch(/He had hoped for more of the week, and so had I/); expect(cold).not.toMatch(/thanks\b(?!\.")/);
    const dead = pickupEnded(atPickup(["erquy", "la-latte"]), "taken-off"); dead.service!.nephewKilled = true;
    expect(text(scene(dead))).toMatch(/three are returned to him.*He says no more about you than that/); expect(text(scene(dead))).not.toMatch(/warmest|better than a sloop/);
  });

  it("names the batteries, the prizes, a stranding and the men lost, the officers by name", () => {
    const c = pickupEnded(atPickup(["erquy"], { killed: 22 }), "taken-off");
    c.service!.stranded = { pickup: "rock" };
    const mate = c.people.find((p) => p.role === "second-lieutenant")!;
    mate.fate = "taken";
    const t = text(scene(c));
    expect(t).toMatch(/Cap d'Erquy|Erquy/);
    expect(t).toMatch(/twenty-two/);
    expect(t).toMatch(/aground/);
    expect(t).toContain(mate.name);
  });

  it("Sir Edmund answers by the outcome and by how he stands", () => {
    const warm = text(scene(pickupEnded(atPickup(["erquy", "la-latte"]), "taken-off")));
    const cold = text(scene(pickupEnded(atPickup([]), "taken-off")));
    expect(warm).not.toEqual(cold);
    expect(warm).toMatch(/Edmund Carrow|E\. Carrow/);
  });

  it("the letter kept, Sir Edmund answered, or both answered and burned, which pleases both of them", () => {
    const c = pickupEnded(atPickup(["erquy"]), "taken-off");
    const [keep, answer, burn] = scene(c).beats[0]!.choices!;
    const kept = applyEffects(c, keep!.effects, "carrow-answer");
    expect(kept.letters.length).toBe(c.letters.length + 1); expect(kept.letters.at(-1)).toMatchObject({ from: "Admiral Sir Edmund Carrow", to: c.name });
    expect(regard(applyEffects(c, answer!.effects, "x"), "carrow")).toBe(regard(c, "carrow") + 1);
    const burned = applyEffects(c, burn!.effects, "x");
    expect([regard(burned, "carrow") - regard(c, "carrow"), regard(burned, "dauvergne") - regard(c, "dauvergne"), burned.letters.length - c.letters.length]).toEqual([1, 1, 0]);
    // An empty service: answering at once flatters nobody.
    const e = pickupEnded(atPickup([]), "taken-off");
    expect(regard(applyEffects(e, scene(e).beats[0]!.choices![1]!.effects, "x"), "carrow")).toBe(regard(e, "carrow"));
  });
});

describe("the gold lost in the surf (T170, the secret failure)", () => {
  it("d'Auvergne tells Sir Edmund privately, and Sir Edmund says so; nothing of it anywhere else", () => {
    const at = atPickup(["erquy"]);
    const c = pickupEnded({ ...at, service: { ...at.service, goldLost: true } }, "taken-off");
    const said = text(SCENES["carrow-answer"]!(c));
    expect(said).toMatch(/the gold/);
    expect(said).toMatch(/I say no more of it/);
    expect(c.gazetted).toEqual([]);
    const plain = text(SCENES["carrow-answer"]!(pickupEnded(atPickup(["erquy"]), "taken-off")));
    expect(plain).not.toMatch(/the gold/);
  });
});

describe("Renouf's money (T219)", () => {
  const close = (done: Effect[], act: string) => { const c = applyEffects(atPickup(["erquy"], { renouf: true }), done, "council"); c.money = { owed: 0, paid: 100, private: 0, debt: 0 }; c.log.events.push({ id: "e900", when: "council", kind: "said", facts: { act } } as unknown as Career["log"]["events"][number]); return { c, s: SCENES["service-close"]!(pickupEnded(c, "taken-off")) }; };
  it("he is as he was dealt with at the council: paid beforehand, promised it, or told that the King pays him", () => {
    expect(text(close([], "pays").s)).toMatch(/twenty guineas that you gave him/); expect(text(close([], "kings").s)).toMatch(/Renouf wants his money, and a glass/);
  });
  it("what he was promised he is paid, whichever way they are parted with, and it is owed no longer", () => {
    const { c, s } = close([{ ledger: { who: "renouf", kind: "he-owes", cause: "you promised him" } }], "owes"); expect(text(s)).toMatch(/twenty guineas/);
    for (const x of s.beats[0]!.choices!) { const after = applyEffects(c, x.effects, "service-close"); expect(after.money.paid).toBe(79); expect(after.ledger.filter((e) => e.who === "renouf")).toEqual([]); }
  });
});

describe("the words of the close (mission 2 played whole, 2026-12-28)", () => {
  const took = () => {
    const at = atPickup(["brehat", "erquy"]), t = { id: "lugger", kind: "privateer", harbour: "saint-quay", state: "taken" };
    at.service!.week!.temptations = [t as never]; at.service!.week!.prizes = ["lugger"];
    return pickupEnded(at, "taken-off");
  };
  it("a prize that was taken is no longer at anchor", () => {
    for (const id of ["service-close", "carrow-answer"] as const) { const said = text(SCENES[id](took())); expect(said).toMatch(/a privateer lugger/); expect(said).not.toMatch(/lugger at anchor/); }
  });
  it("Sir Edmund says who would be glad of him again, for the marines come between", () => {
    expect(text(SCENES["carrow-answer"](took()))).toMatch(/Captain d'Auvergne would be glad of you again/);
  });
});

describe("the soldiers brought off the beach (the-royalists.md, R6)", () => {
  const with_ = (came: number, lost: { dead?: number; missing?: number; wounded?: number } = {}) => {
    const at = atPickup(["brehat"]), r = royalistsOf(came), gone = (lost.dead ?? 0) + (lost.missing ?? 0) + (lost.wounded ?? 0);
    Object.assign(r, lost, { fit: came - gone }); at.service!.week!.royalists = r; at.service!.channel = true;
    return pickupEnded(at, "taken-off");
  };
  const scene = (c: Career) => SCENES["service-close"](c), last = (c: Career) => scene(c).beats.at(-1)!;

  it("a week that had none closes as it did, in two beats, with no word of them", () => {
    const s = scene(pickupEnded(atPickup(["brehat"]), "taken-off"));
    expect(s.beats.map((b) => b.title)).toEqual(["Gorey roads", "Mont Orgueil"]);
    expect(text(s)).not.toMatch(/Kergoat|soldiers of|hundred and twenty of them/);
  });

  it("they go ashore at Gorey, and he says in private what he thinks of the number that was brought off", () => {
    const words = [100, 70, 40, 16, 0].map((n) => last(with_(n)).lines.join(" ").replace(/\s+/g, " "));
    for (const w of words) expect(w).toMatch(/There were a hundred and twenty of them/);
    expect(new Set(words).size).toBe(5);
    expect(words[0]).toMatch(/London/); expect(words[1]).toMatch(/seventy/); expect(words[1]).not.toMatch(/London/); expect(words[3]).toMatch(/[Ss]ixteen/);
    expect(scene(with_(100)).beats[0]!.lines.join(" ")).toMatch(/M\. de Kergoat.*a hundred/);
    expect(scene(with_(0)).beats[0]!.lines.join(" ")).not.toMatch(/Kergoat/);
  });

  it("the dead of the raids are spoken of, and not held against the captain", () => {
    const c = with_(70, { dead: 6, missing: 2, wounded: 5 }), said = last(c).lines.join(" ").replace(/\s+/g, " ");
    expect(said).toMatch(/seventy/); expect(said).toMatch(/[Ee]ight/);
    expect(said).toMatch(/fell among the guns/);
    // Beaten off before the wall, they never came to the guns.
    const beaten = pickupEnded((() => { const at = atPickup([]), r = royalistsOf(20); Object.assign(r, { dead: 5, fit: 15 }); at.service!.channel = true; Object.assign(at.service!.week!, { royalists: r, log: [{ day: 1, choice: { kind: "raid", battery: "brehat" }, outcome: "beaten-off" }] }); return at; })(), "taken-off");
    expect(last(beaten).lines.join(" ").replace(/\s+/g, " ")).toMatch(/fell on the rocks under a battery/);
    expect(text(scene(with_(5, { dead: 3, missing: 2 })))).toMatch(/nobody has come up the hill but Kergoat/);
    const by = (x: Career) => regard(x, "dauvergne"); expect(by(with_(104, { dead: 40, wounded: 20 }))).toEqual(by(with_(104)));
  });

  it("the abbé does not thank God that nobody was lost, when some of them were", () => {
    const abbe = (c: Career) => scene(c).beats[0]!.lines.find((l) => /The abbé/.test(l))!;
    expect(abbe(with_(70, { wounded: 2 }))).toMatch(/nobody was lost/);
    for (const c of [with_(94, { dead: 3 }), with_(70, { missing: 1 })]) { expect(abbe(c)).not.toMatch(/nobody was lost/); expect(abbe(c)).toMatch(/M\. de Kergoat/); }
  });

  it("at a hundred the captain is to be spoken of in London, across a table; and neither of the answers changes what he thinks", () => {
    const said = (n: number) => last(with_(n)).lines.join(" "); expect(said(100)).toMatch(/three gentlemen in London.*never\s+upon paper/s); expect(said(99)).not.toMatch(/London/);
    for (const n of [100, 40, 0]) expect(last(with_(n)).choices!.map((x) => x.effects)).toEqual([[], []]);
  });

  it("nothing of them is in Sir Edmund's letter, in the papers or in the career's log: by order the log is false", () => {
    for (const n of [100, 40, 0]) {
      let c = with_(n, n ? { dead: 4 } : {});
      for (const b of scene(c).beats) c = applyEffects(c, b.choices![0]!.effects, "service-close");
      // The letter alone: the last page after it is what he sees from his own deck, and nobody else reads it.
      const letterOf = (x: Career) => ({ ...SCENES["carrow-answer"](x), beats: SCENES["carrow-answer"](x).beats.slice(0, -1) }), letter = letterOf(c);
      c = applyEffects(c, letter.beats[0]!.choices![0]!.effects, "carrow-answer");
      for (const s of [text(letter), papers(c).join(" "), JSON.stringify(c.letters), JSON.stringify(c.log)]) expect(s).not.toMatch(/royalist|Kergoat|soldiers|Breton[^ ]? (?!coast)|a hundred/i);
    }
  });
});

describe("the log and the abbé, by the whole week (found by playing it, docs/review/mission-2-the-week-played.md)", () => {
  /** A week in which one battery was destroyed and another spiked, with five of ours killed at the second. */
  const bloody = (came = 0): Career => {
    const c = atPickup(["roselier"], { killed: 5 }), week = c.service!.week!; if (came) week.royalists = { ...royalistsOf(came), fit: came - 4, dead: 4 };
    week.log = [{ day: 1, choice: { kind: "raid", district: "saint-brieuc", battery: "roselier" }, how: "reported", outcome: "destroyed", words: "" }, { day: 3, choice: { kind: "raid", district: "saint-quay", battery: "saint-quay" }, how: "reported", outcome: "spiked", words: "" }]; return pickupEnded(c, "taken-off");
  };
  it("the log has every battery that she went in against, and the names of our own dead, for a raid is what it is to say that she was about", () => {
    const said = text(SCENES["service-close"]!(bloody()));
    expect(said).toContain("It has the hour at which the powder was fired under the battery on the Pointe du Roselier and the spiking of the guns of the battery at Saint-Quay, with the powder and shot that they cost, and the names of the five men who did not come back, and it has the wind and the soundings for all the rest;");
  });
  it("and one that was beaten off", () => {
    const c = atPickup([], { killed: 1 }); c.service!.week!.log = [{ day: 1, choice: { kind: "raid", district: "brehat", battery: "brehat" }, how: "reported", outcome: "beaten-off", words: "" }];
    expect(text(SCENES["service-close"]!(pickupEnded(c, "taken-off")))).toContain("It has the attempt upon the battery at Bréhat, with the powder and shot that it cost, and the name of the man who did not come back, and it has the wind");
  });
  it("a battery far from the cove that was attacked and stood, and a vessel cut out, drew the soldiers off as well as one that was blown up", () => {
    const did = (choice: object, outcome: string) => { const c = atPickup([]); c.service!.week!.log = [{ day: 3, choice, how: "reported", outcome, words: "" } as never]; return text(SCENES["service-close"]!(pickupEnded(c, "taken-off"))); };
    const beaten = did({ kind: "raid", district: "saint-quay", battery: "saint-quay" }, "beaten-off"); expect(beaten).toMatch(/"They were marched off along the coast on the \w+, because the battery at Saint-Quay had been attacked in the night,/); expect(beaten).not.toMatch(/nothing else to do/);
    const c = atPickup([]), w = c.service!.week!; w.temptations = [{ id: "privateer", kind: "privateer", district: "saint-quay", harbour: "saint-quay", state: "taken", known: 1 }]; w.log = [{ day: 3, choice: { kind: "take", district: "saint-quay", temptation: "privateer" }, how: "reported", outcome: "taken", words: "" }];
    expect(text(SCENES["service-close"]!(pickupEnded(c, "taken-off")))).toMatch(/because a vessel had been cut out of Saint-Quay in the night,/);
    expect(did({ kind: "raid", district: "erquy", battery: "erquy" }, "beaten-off"), "at the cove itself").toMatch(/nothing else to do/);
  });
  it("one man dead is prayed for as one", () => expect(text(SCENES["service-close"]!(pickupEnded(atPickup([], { killed: 1 }), "taken-off")))).toContain("when he is told one he writes it in the back of his breviary, and says that he will say a mass for him."));
  it("the abbé asks for those who were left on the beach, and does not thank God that nobody was lost", () => {
    const at = atPickup([]); at.service!.week!.royalists = royalistsOf(92); const said = text(SCENES["service-close"]!(pickupEnded(at, "taken-off")));
    expect(said).toContain("Of the twenty-eight who were left behind nobody can tell him anything"); expect(said).toContain("that nobody was lost who came away in her");
    const all = atPickup([]); all.service!.week!.royalists = royalistsOf(120); expect(text(SCENES["service-close"]!(pickupEnded(all, "taken-off")))).not.toMatch(/left behind nobody/);
  });
  it("and is told what the fishing boat had of them, if the captain has been told it (T284)", () => {
    const at = atPickup([]), w = at.service!.week!; w.royalists = royalistsOf(92); w.day = 9; w.weather = Array.from({ length: 9 }, () => ({ ...w.weather[0]!, force: 3 }));
    const said = text(SCENES["service-close"]!(pickupEnded(at, "taken-off")));
    expect(said).toContain("He asks for the twenty-eight who were left behind, and you tell him what you had from the fishing boat. He leaves a page for them."); expect(said).not.toContain("nobody can tell him anything");
  });
  it("a battery attacked by daylight was not attacked in the night (a newcomer's play, 2026-12-30)", () => {
    const at = (from: number, until: number) => { const c = atPickup([]), w = c.service!.week!; w.hours = { at: 152, legs: [] } as NonNullable<typeof w.hours>; w.log = [{ day: 2, choice: { kind: "raid", district: "saint-brieuc", battery: "roselier" }, how: "reported", outcome: "beaten-off", words: "", at: from, until }]; return text(SCENES["service-close"]!(pickupEnded(c, "taken-off"))); };
    expect(at(34, 37.4)).toMatch(/marched off along the coast on the Thursday, because the battery on the Pointe du Roselier had been attacked in the forenoon,/);
    expect(at(26, 29)).toMatch(/had been attacked in the night,/);
    expect(at(38, 40)).toMatch(/had been attacked in the afternoon,/);
  });
  it("in a week in harbour no fishing boat was spoken, and nobody has told the captain of those who were left behind", () => {
    const at = atPickup([]), w = at.service!.week!; w.royalists = royalistsOf(92); w.day = 9; w.lay = true; w.weather = Array.from({ length: 9 }, () => ({ ...w.weather[0]!, force: 3 }));
    expect(text(SCENES["service-close"]!(pickupEnded(at, "taken-off")))).toMatch(/twenty-eight who were left behind nobody can tell him anything/);
  });
  it("on the stair he does not ask for men to be sent for when he has been told that they were taken", () => {
    const at = (day: number) => { const c = atPickup([]), w = c.service!.week!; w.royalists = { ...royalistsOf(0), left: 98, hurt: 22 }; w.day = day; w.weather = Array.from({ length: 9 }, () => ({ ...w.weather[0]!, force: 3 })); return SCENES["service-close"]!(pickupEnded(c, "taken-off")).beats.at(-1)!.choices!.map((x) => `${x.label} ${x.reply.join(" ")}`).join(" ").replace(/\s+/g, " "); };
    expect(at(2)).toMatch(/anybody can be sent for the others/);
    expect(at(9)).toMatch(/anything can be done for those who were taken/); expect(at(9)).not.toMatch(/can be sent for the others/);
  });
  it("the nights on which they waited for a boat and had no word are spoken of, and nothing is said when there were none", () => {
    const told = (waited?: number[]) => { const c = atPickup([]); if (waited) c.service!.waited = waited; return text(SCENES["service-close"]!(pickupEnded(c, "taken-off"))); };
    expect(told([6])).toMatch(/gone down to the beach on the night of the 6th as well/);
    expect(told([6, 7])).toMatch(/on the nights of the 6th and the 7th as well/);
    expect(told()).not.toMatch(/as well, and/);
  });
  it("has nothing in it of the soldiers' dead, whom the abbé counts with ours", () => {
    const said = text(SCENES["service-close"]!(bloody(22)));
    expect(said).toContain("The abbé asks how many men were lost, and when he is told five of yours and four of M. de Kergoat's he writes it in the back of his breviary, and says that he will say a mass for them.");
    expect(said).toContain("the names of the five men who did not come back"); expect(text(SCENES["service-close"]!(bloody()))).toContain("when he is told five he writes it");
  });
});

describe("an officer lost in the week", () => {
  const lostHim = (killed: number, fate: "killed" | "taken" = "killed") => { const c = atPickup([], { killed }); c.service!.week!.officers = [{ role: "first-lieutenant", fate }]; c.people.find((p) => p.role === "first-lieutenant")!.fate = fate; return pickupEnded(c, "taken-off"); };
  it("is one of the number in Sir Edmund's letter, and not another besides", () => {
    expect(text(SCENES["carrow-answer"]!(lostHim(10)))).toContain("You lost ten of your men, and Mr Robert Ashby was one of them, and I am sorry for it.");
    expect(text(SCENES["carrow-answer"]!(lostHim(10, "taken")))).toContain("You lost ten of your men, and Mr Robert Ashby, who was taken ashore, was one of them, and I am sorry for it.");
    expect(text(SCENES["carrow-answer"]!(lostHim(1)))).toContain("You lost Mr Robert Ashby, killed, and I am sorry for it.");
  });
  it("does not wait at the gangway in his best coat: the second lieutenant does, and nobody's regard is moved for the dead", () => {
    const ship = (c: Career) => SCENES["service-close"]!(c).beats[0]!.choices![1]!, alive = ship(pickupEnded(atPickup([]), "taken-off")), dead = ship(lostHim(10)), said = dead.reply.join(" ").replace(/\s+/g, " "), second = lostHim(10).people.find((p) => p.role === "second-lieutenant")!.short;
    expect(alive.effects).toContainEqual({ regard: "first-lieutenant", by: 1 }); expect(said).toContain(`${second} has had the decks washed`); expect(said).not.toMatch(/first lieutenant/); expect(dead.effects).not.toContainEqual({ regard: "first-lieutenant", by: 1 });
  });
  it("and the abbé prays for him by name with the others", () => expect(text(SCENES["service-close"]!(lostHim(10)))).toContain("a mass for them, and for Mr Robert Ashby by name."));
});

describe("the mission's last page", () => {
  const last = (c: Career) => { const b = SCENES["carrow-answer"]!(c).beats.at(-1)!; return { b, said: b.lines.join(" ").replace(/\s+/g, " ") }; };
  it("comes after the letter and asks nothing: she sails for Plymouth, with the soldiers on the sands and nothing of it in the log", () => {
    const c = atPickup(["erquy"]); c.service!.week!.royalists = royalistsOf(60); const { b, said } = last(pickupEnded(c, "taken-off"));
    expect(b.choices).toBeUndefined(); expect(said).toMatch(/for Plymouth/); expect(said).toMatch(/M\. de Kergoat's men/); expect(said).toMatch(/in the log/);
  });
  it("and with none brought home, nobody drills there", () => { const { said } = last(pickupEnded(atPickup(["erquy"]), "taken-off")); expect(said).toMatch(/for Plymouth/); expect(said).not.toMatch(/Kergoat|drill/); });
  it("a week that brought nobody anything is not saluted for it", () => {
    const idle = last(pickupEnded(atPickup([]), "taken-off")).said; expect(idle).toMatch(/for Plymouth/); expect(idle).not.toMatch(/dips its colours|cider/);
    expect(last(pickupEnded(atPickup(["erquy"]), "taken-off")).said).toMatch(/dips its colours/);
  });
});
