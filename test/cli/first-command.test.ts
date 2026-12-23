/**
 * The first command played through the REPL as a player types it (the-first-command.md; a first playable
 * form, docs/review/first-command-overnight.md): the ruse under French colours takes a merchant, the
 * first lieutenant asks before the guns fire under false colours, and the day ends in the fog with the
 * captain's letter.
 */
import { firstCommandReport } from "../../src/exercise/first-command.ts";
import { knowTheFrench } from "../support/briefed.ts";
import { hoistOnHerBeam, KEEP_ON_HER_BEAM, untilSheStandsToUs } from "./ruse.ts";
import { describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { colours } from "../../src/orders/colours.ts";
import { ensureGuns } from "../../src/orders/guns.ts";
import { ours } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { snapshot } from "../../src/inspect/frame.ts";

function play(): { s: Session; opening: string } {
  const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return { s: knowTheFrench(r.session), opening: r.lines.join("\n") };
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** The master of this merchant given his character, which the seed draws: what a scene set by hand needs. */
const masterIs = (s: Session, id: string, kind: "timid" | "ordinary" | "stubborn"): void => {
  s.clock.world.convoy!.vessels.find((x) => x.id === id)!.master!.kind = kind;
};

describe("the first command, played", () => {
  it("opens at daybreak with the sloop steering north and a sail to the north-east", () => {
    const { s, opening } = play();
    expect(opening).toContain("HMS Pelican");
    expect(say(s, "what do you make of the Vigilante?")).toMatch(/Vigilante bears NE/);
  });

  it("the ruse: under French colours Marie-Jeanne comes to the sloop; laid on her beam with the guns run out, our colours shown, she gives the alarm and strikes, and is taken", () => {
    const { s } = play();
    masterIs(s, "marie-jeanne", "stubborn");
    expect(say(s, "hoist French colours")).toContain("French colours, aye aye, sir.");
    say(s, "beat to quarters");
    expect(say(s, "close the Marie-Jeanne")).toContain("Close Marie-Jeanne to a cable");
    // She comes in her own time (T114): her people read our colours, and her master thinks it over.
    const came = untilSheStandsToUs((line) => say(s, line));
    expect(came).toContain("Officer of the watch: Marie-Jeanne has made sail and is standing towards us, sir. She takes us for a friend.");
    expect(came).toMatch(/\(Master\): Look at 'em come about, sir, like ducklings to the old duck/);
    say(s, "run out the guns");
    say(s, KEEP_ON_HER_BEAM);
    // On station our own colours go up, and she knows us (ruse.ts). Her master is a stubborn one: he does not see through us sooner.
    let out = "";
    hoistOnHerBeam(s, (x, line) => { const o = say(x, line); out += o; return o; });
    expect(out).toContain("Lookout: Deck there! Marie-Jeanne has a flag at her masthead, and she's fired a musket!");
    expect(out).toContain("Marie-Jeanne has struck, sir!");
    // Possession by boat (the-convoy-and-the-summons.md, 5): lowered from her davits (T35), then away to her as soon as she is manned.
    expect(say(s, "send the cutter to take possession of the Marie-Jeanne")).toContain("Hoist out the cutter, aye aye, sir. She'll be in the water and manned in three minutes, and Mr Lisle will take her to Marie-Jeanne.");
    let ours = "";
    for (let i = 0; i < 60 && !ours.includes("Marie-Jeanne is ours"); i++) ours += say(s, "wait 1");
    expect(ours).toContain("Marie-Jeanne is ours, sir. Mr Lisle has put three men aboard her, and our colours fly over hers.");
    expect(say(s, "status")).toMatch(/The convoy: one prize taken; 0 of 2 escorts struck; \d h \d+ min until the evening fog\./);
  });

  it("the god view's frame carries each French vessel's belief and state, and nothing for our own", () => {
    const { s } = play();
    const f = snapshot(s.clock.world);
    expect(f.ships[0]!.convoy).toBeUndefined();
    expect(f.ships.find((o) => o.id === "marie-jeanne")?.convoy).toMatchObject({ believes: "friend", state: "lying-to", master: expect.stringMatching(/^(timid|ordinary|stubborn)$/) });
    // Her part under the commodore's orders is his from the start (T72: the escorts together, the default).
    expect(f.ships.find((o) => o.id === "vigilante")?.convoy).toEqual({ believes: "friend", doing: "commodore's orders: holds her broadside at long shot" });
  });

  it("a merchant strikes to us under French colours: yes to the first lieutenant hoists our own", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = knowTheFrench(r.session), w = s.clock.world, us = ours(w).ship, df = w.ships.find((v) => v.id === "deux-freres")!.ship;
    execute(s, "hoist French colours");
    masterIs(s, "deux-freres", "ordinary");
    // Her master sees through us within hail, abeam, our guns run out and bearing on her.
    for (const g of Object.values(ensureGuns(ours(w)).state)) { g.stage = "run-out"; g.want = "run-out"; }
    const r90 = ((us.heading + 90) * Math.PI) / 180;
    df.x = us.x + Math.sin(r90) * 150;
    df.y = us.y + Math.cos(r90) * 150;
    const said = execute(s, "wait 1").join("\n");
    expect(said).toContain("Deux Frères has struck to us, sir. We must show our own colours before we take possession of her. Shall I hoist them?");
    expect(execute(s, "yes").join("\n")).toContain("Mr Ashby (1st Lieut.): Hoist our colours! Aye aye, sir.");
    expect(colours(ours(w))).toBe("british");
  });

  it("a merchant gives the alarm under our French colours: the masthead reports it, and yes to the first lieutenant hoists our own", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = knowTheFrench(r.session), w = s.clock.world, us = ours(w).ship, df = w.ships.find((v) => v.id === "deux-freres")!.ship;
    execute(s, "hoist French colours");
    masterIs(s, "deux-freres", "ordinary");
    df.x = us.x - 150; // within hail, astern of the beam: our guns housed, she runs
    df.y = us.y - 150;
    const said = execute(s, "wait 1").join("\n");
    expect(said).toContain("Lookout: Deck there! Deux Frères has a flag at her masthead, and she's fired a musket!");
    expect(said).toContain("Mr Robert Ashby, first lieutenant: That's the alarm given, sir: Deux Frères is telling the convoy what we are. Our French colours will deceive nobody now. Shall I hoist our own?");
    expect(execute(s, "yes").join("\n")).toContain("Hoist our colours! Aye aye, sir.");
    expect(colours(ours(w))).toBe("british");
  });

  it("a warning shot under French colours: the first lieutenant asks first; yes hoists ours, and the long six is fired in two minutes and heard by the escorts", () => {
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = knowTheFrench(r.session), w = s.clock.world, us = ours(w).ship, df = w.ships.find((v) => v.id === "deux-freres")!.ship;
    const a = ((us.heading + 90) * Math.PI) / 180;
    df.x = us.x + Math.sin(a) * 3 * 185.2;
    df.y = us.y + Math.cos(a) * 3 * 185.2;
    execute(s, "hoist French colours");
    expect(execute(s, "fire a warning shot at the Deux Frères").join("\n")).toContain("Shall I hoist our own colours first?");
    const yes = execute(s, "yes").join("\n");
    expect(yes).toContain("Hoist our colours!");
    expect(yes).toContain("A shot across her bows, aye aye, sir. The long six will be cast loose and fired in two minutes.");
    let shot = "";
    for (let i = 0; i < 10 && !shot.includes("Guns secured, sir."); i++) shot += execute(s, "wait 1").join("\n");
    expect(shot).toContain("Vigilante has hoisted her colours and is clearing for action, sir. She heard our guns.");
    // Near her, and counted; or wide, and told so.
    if (!shot.includes("The shot fell wide of Deux Frères, sir")) expect(w.convoy!.vessels.find((x) => x.id === "deux-freres")!.shotsNear).toBe(1);
    expect(w.convoy!.firedUnderFalseColours).toBe(false);
  });

  it("possession by boat: a vessel not struck is refused; under French colours he asks to hoist ours first; away the cutter asks which", () => {
    const { s } = play();
    const w = s.clock.world;
    expect(say(s, "send the cutter to take possession of the Deux Frères")).toContain("Deux Frères has not struck, sir. A boat cannot catch a vessel under sail.");
    for (const id of ["deux-freres", "sainte-anne"]) w.convoy!.vessels.find((x) => x.id === id)!.state = "struck";
    expect(say(s, "away the cutter")).toContain("Which of them, sir: the Sainte-Anne or the Deux Frères?");
    expect(say(s, "hoist French colours")).toContain("French colours, aye aye, sir.");
    expect(say(s, "take possession of the Deux Frères")).toContain("Deux Frères has struck to us, sir. We must show our own colours before we take possession of her. Shall I hoist our own colours first?");
    const yes = say(s, "yes");
    expect(yes).toContain("Hoist our colours!");
    expect(yes).toContain("Hoist out the cutter, aye aye, sir.");
    expect(yes).toContain("Mr Lisle will take her to Deux Frères.");
    expect(ours(w).boats.sendTo).toEqual({ boat: "first-cutter", vessel: "deux-freres" });
  });

  it("the private signal: the brig challenges us under French colours; we have no answer, and a fouled halyard buys time", () => {
    const { s } = play();
    const w = s.clock.world, us = ours(w).ship, vig = w.ships.find((v) => v.id === "vigilante")!.ship;
    const a = ((us.heading + 90) * Math.PI) / 180;
    vig.x = us.x + Math.sin(a) * 0.8 * 1852;
    vig.y = us.y + Math.cos(a) * 0.8 * 1852;
    say(s, "hoist French colours");
    expect(say(s, "foul the signal halyards")).toContain("There's no signal to answer, sir.");
    expect(say(s, "wait 1")).toContain("Signal midshipman: Vigilante's made a signal to us, sir: the private signal, I'd lay money on it.");
    expect(say(s, "answer it")).toContain("We've no answer to the private signal, sir: we haven't their book.");
    const due = w.convoy!.challenge!.due;
    expect(say(s, "foul the signal halyards")).toContain("The halyard's fouled at the block, sir: the hoist hangs half up and half down.");
    expect(w.convoy!.challenge!.due).toBe(due + 120);
    expect(say(s, "make a muddle of the flags")).toContain("up, down, and up again the wrong way about");
  });

  it("a second ruse seen through: the signal midshipman says so, the time bought is kept, and he will try no more (the-convoy-orders.md, 2)", () => {
    const { s } = play();
    const w = s.clock.world, us = ours(w).ship, vig = w.ships.find((v) => v.id === "vigilante")!.ship;
    const a = ((us.heading + 90) * Math.PI) / 180;
    vig.x = us.x + Math.sin(a) * 0.8 * 1852;
    vig.y = us.y + Math.cos(a) * 0.8 * 1852;
    say(s, "hoist French colours");
    say(s, "wait 1");
    say(s, "foul the signal halyards");
    const due = w.convoy!.challenge!.due;
    w.convoy!.challenge!.always = true;
    expect(say(s, "gain time")).toContain("But she's seen through it, sir: her glasses are on us and she's not deceived. She'll not wait past the time she gave us.");
    expect(w.convoy!.challenge!.due).toBe(due);
    expect(say(s, "stall her")).toContain("She's seen through us, sir: more flags will only tell her what we are the sooner.");
  });

  it("ordered to fire with no colours flying, the first lieutenant asks to hoist our own first; no fires as ordered (the-convoy-orders.md, 1)", () => {
    const { s } = play();
    say(s, "show no colours");
    expect(say(s, "fire at the Vigilante as they bear")).toContain("Mr Robert Ashby, first lieutenant: We're showing no colours, sir. We must show our own before we fire a gun. Shall I hoist our own colours first?");
    say(s, "no");
    expect(colours(ours(s.clock.world))).toBe(null);
    expect(say(s, "fire a warning shot at the Vigilante")).not.toContain("showing no colours");
  });

  it("a gun to leeward under French colours while the private signal stands buys a minute (the-convoy-orders.md, 6)", () => {
    const { s } = play();
    const w = s.clock.world, us = ours(w).ship, vig = w.ships.find((v) => v.id === "vigilante")!.ship;
    const a = ((us.heading + 90) * Math.PI) / 180;
    vig.x = us.x + Math.sin(a) * 0.8 * 1852;
    vig.y = us.y + Math.cos(a) * 0.8 * 1852;
    say(s, "hoist French colours");
    say(s, "wait 1");
    const due = w.convoy!.challenge!.due;
    expect(say(s, "fire a gun to leeward")).toContain("Mr Robert Ashby, first lieutenant: A gun to leeward, aye aye, sir: the gunner will have one primed with powder only and fired in a minute.");
    expect(say(s, "fire a gun to windward")).toContain("There's a gun to be fired already, sir.");
    const after = say(s, "wait 2");
    expect(after).toContain("Mr Ashby (1st Lieut.): The gun to leeward, sir.");
    expect(after).toContain("Signal midshipman: She's taken our gun for a friend's, sir");
    expect(w.convoy!.challenge!.due).toBe(due + 60);
  });

  it("a struck merchant laid aboard from the sloop: colours asked first, hailed to keep a course, grappled, three men across, cast off; an escort refused (the-convoy-orders.md, 4)", () => {
    const { s } = play();
    const w = s.clock.world, mj = w.ships.find((v) => v.id === "marie-jeanne")!;
    const at = bodyToWorld(ours(w).ship, 4 * 185.2, 185.2);
    Object.assign(mj.ship, { x: at.x, y: at.y, u: 0 });
    w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state = "struck";
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }, mj);
    expect(say(s, "lay the Vigilante aboard")).toBe("Mr Robert Ashby, first lieutenant: Board her, sir? She's fighting yet, and the boarders' work is for another day: make her strike first.");
    expect(say(s, "lay the Marie-Jeanne aboard")).toContain("Shall I hoist our own colours first?");
    const yes = say(s, "yes");
    expect(yes).toContain("Mr Ashby (1st Lieut.): Hoist our colours!");
    expect(yes).toContain("Mr Josiah Penhallow, master: Lay Marie-Jeanne aboard, aye aye, sir.");
    expect(yes).toContain("I've hailed her to keep way on under her fore lug and mizzen, sir");
    const later = say(s, "wait 40");
    expect(later).toContain("Mr Ashby (1st Lieut.): Alongside her, sir: grapnels away!");
    expect(later).toContain("Mr Ashby (1st Lieut.): Fast, sir: she's lashed alongside. Mr Lisle is going across with three men.");
    expect(later).toContain("Marie-Jeanne is ours, sir. Mr Lisle has put three men aboard her");
    expect(later).toContain("Mr Ashby (1st Lieut.): Cast off, sir. She lies clear of us under her prize crew.");
    expect(later).not.toContain("close aboard");
    expect(w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state).toBe("taken");
  });

  it("the status line counts the prizes and the daylight left", () => {
    const { s } = play();
    expect(say(s, "status")).toContain("The convoy: no prizes; 0 of 2 escorts struck; 6 h 0 min until the evening fog.");
  });

  it("ordered to fire under French colours, the first lieutenant asks to hoist our own first; yes hoists them", () => {
    const { s } = play();
    say(s, "hoist French colours");
    expect(say(s, "fire at the Vigilante as they bear")).toContain("Mr Robert Ashby, first lieutenant: We're under French colours, sir. To fire under them is a ruse no court will pardon. Shall I hoist our own colours first?");
    const yes = say(s, "yes");
    expect(colours(ours(s.clock.world))).toBe("british");
    // Then the fire order as given, answered as any is: here she is not at quarters.
    expect(yes).toContain("Mr Ashby (1st Lieut.): Hoist our colours!");
    expect(yes).toContain("We're not at quarters, sir.");
  });

  it("told no, he keeps the French colours and goes on with the fire order; asked once, he does not ask again within ten minutes", () => {
    const { s } = play();
    say(s, "hoist French colours");
    say(s, "fire at the Vigilante as they bear");
    const no = say(s, "no");
    expect(colours(ours(s.clock.world))).toBe("french");
    expect(no).toContain("We're not at quarters, sir.");
    expect(say(s, "fire at the Vigilante as they bear")).not.toContain("Shall I hoist our own colours first?");
  });

  it("the names of French vessels are understood without their accents", () => {
    const { s } = play();
    expect(say(s, "what do you make of Deux Freres?")).toMatch(/^Mr Josiah Penhallow, master: Deux Frères bears/);
  });

  // One day played to its end serves both (each took eleven seconds to play).
  it("the evening fog ends the day, and the captain has his letter to the admiral to write; with a save, the day's end is written into the career, begun if there was none", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-career-"));
    const r = startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: "hale", replay: null, dir });
    if ("error" in r) throw new Error(r.error);
    expect(r.lines.join("\n")).toContain("hale.career.json");
    const out = say(r.session, "wait 370");
    expect(out).toContain("The evening fog comes down over the sea");
    // With a career the letter is still to be written, below (T200, W4); without one the clerk's is read out.
    expect(out).toContain("your letter to Admiral Sir Edmund Carrow is still to write");
    expect(firstCommandReport(r.session.clock.world).join("\n")).toMatch(/Your letter to Admiral Sir Edmund Carrow[\s\S]*The Admiral's answer/);
    const c = careerStore("hale", dir).load();
    expect(c?.name).toBe("James Darrow");
    expect(c?.record).toEqual([]); // nothing was done this day
    expect(c?.gazetted).toEqual([]);
  });
});
