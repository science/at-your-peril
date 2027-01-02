/**
 * The first command's fight (the-first-command.md, "The situation"): daybreak, the fog breaking up,
 * the Pelican steering north in light airs from the southward, and a scattered French convoy spread
 * over the sea before her. Laid out by design (the user's): the escorts together some three and a half
 * miles to the north-east, the gun-brig gathering the convoy with a merchant following her and the
 * armed lugger, sound and faster than either, in company (the user, 2026-12-16, T72); two merchants lying to within two miles,
 * waiting to be found; a fourth sound and far off to the east, near a fog bank.
 *
 * Their belief, the merchants striking and being taken, and the end are the coded stand-in of
 * orders/convoy.ts. The escorts are commanded by the coded opposing captain (captain.ts), who waits
 * until his belief says the sloop is an enemy.
 */
import * as Maths from "../core/maths.ts";
import { FLAGSHIP, FOUGHT, HOME, SUMMONED } from "./calendar.ts";
import { kindWord, rigWord } from "../orders/stages.ts";
import { NAUTICAL_MILE, knots } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { numberWords } from "../core/words.ts";
import { menOut } from "../orders/rulings.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { refit } from "../ship/refit.ts";
import { CHASSE_MAREE } from "../ship/classes/chasse-maree.ts";
import { GUN_BRIG } from "../ship/classes/gun-brig.ts";
import { LUGGER } from "../ship/classes/lugger.ts";
import type { ShipClass } from "../ship/types.ts";
import { drawFrenchCrew } from "../ship/crews.ts";
import { crewCompany } from "../crew/enemy-company.ts";
import { createCaptain, drawCharacter } from "../orders/captain.ts";
import { seedFor } from "../orders/world.ts";
import { belowParMet, convoyCount, createConvoy, dayComplete, mayMakeForPort, nobodySent, noneInSight, nothingInSight, parMet, type ConvoyVessel } from "../orders/convoy.ts";
import { drawMaster } from "../orders/merchant-master.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { firstCommandOrders } from "./carrow-orders.ts";
import { addVessel, createWorld, ours, type World } from "../orders/world.ts";
import { scheduleWindChange } from "../weather/wind.ts";
import { showColours } from "../orders/colours.ts";
import { aboard } from "../crew/boats.ts";
import { officerOf } from "../orders/boat-officer.ts";
import { boatName, boatVessel } from "../orders/boats.ts";
import { PELICAN_PEOPLE, withExpended, type Career, type Letter, type Treatment } from "./career.ts";
import type { Outcome } from "./missions.ts";
import { expendedSentence } from "../orders/expended.ts";
import { bookAtClose } from "../orders/anchor-loss.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { captainDown } from "../orders/wounded.ts";

/** Where the day is fought: off the Breton coast, some thirteen miles north of Roscoff (the-chart-book.md, B7). */
export const FIRST_COMMAND_AT = { lat: 48.95, lon: -4.1 };
/** Light airs from the southward (force 2), freshening to a light breeze (force 3) over the morning. */
export const FIRST_COMMAND_WIND = { from: 200, kn: 6 };
const RISES_TO_KN = 9;
/** The old sea from the three days' south-easter, still running (m). */
const OLD_SEA = 1.6;
/** Daybreak to the fog (s): the day's end, when whatever is out of sight has escaped. */
export const DAY_LENGTH = 6 * 3600;

/** A point `nm` miles from the sloop on bearing `deg`: x east, y north (m). */
function at(deg: number, nm: number): { x: number; y: number } {
  const r = (deg * Math.PI) / 180;
  return { x: Math.round(Maths.sin(r) * nm * NAUTICAL_MILE), y: Math.round(Maths.cos(r) * nm * NAUTICAL_MILE) };
}

interface Berth { id: string; cls: ShipClass; name: string; bearing: number; nm: number; heading: number; preset: string; speedKn: number }

/**
 * The French, laid out (the seed moves none of it yet: the plan's "the seed moves the details" is for E).
 * The gun-brig lies to, gathering the convoy, with the lugger and Sainte-Anne by her; two merchants lie
 * to where the gale left them; Jeune Adèle sails on to the eastward, for the fog.
 */
export const FRENCH: readonly Berth[] = [
  { id: "vigilante", cls: GUN_BRIG, name: "Vigilante", bearing: 45, nm: 3.5, heading: 110, preset: "topsails", speedKn: 1 },
  { id: "furet", cls: LUGGER, name: "Furet", bearing: 41, nm: 3.6, heading: 110, preset: "fore lug and mizzen", speedKn: 1 },
  { id: "sainte-anne", cls: CHASSE_MAREE, name: "Sainte-Anne", bearing: 47, nm: 3.8, heading: 120, preset: "bare poles", speedKn: 0 },
  { id: "marie-jeanne", cls: CHASSE_MAREE, name: "Marie-Jeanne", bearing: 15, nm: 1.7, heading: 120, preset: "bare poles", speedKn: 0 },
  { id: "deux-freres", cls: CHASSE_MAREE, name: "Deux Frères", bearing: 68, nm: 1.9, heading: 120, preset: "bare poles", speedKn: 0 },
  { id: "jeune-adele", cls: CHASSE_MAREE, name: "Jeune Adèle", bearing: 78, nm: 5.5, heading: 95, preset: "plain sail", speedKn: 3 },
];

/** The fog bank the merchants run for: east-north-east, eight miles off. */
export const FOG_BANK = at(70, 8);

/** The sloop's battery (T99): her 32-pounder carronades as built, or 24s by a refit. Only the measures ask for the 24s yet. */
export type SloopArmament = "32s" | "24s";

/** The Albatross with sixteen 24-pounder carronades in place of her 32s (T99; src/ship/refit.ts). */
export function withTwentyFours(cls: ShipClass): ShipClass {
  return refit(cls, (cls.armament ?? []).map((g) => (g.kind === "carronade-32" ? { ...g, kind: "carronade-24" } : g)), "24-pounder carronades");
}

export function createFirstCommand(seed = 1, o: { armament?: SloopArmament } = {}): World {
  const wind = FIRST_COMMAND_WIND;
  const cls = o.armament === "24s" ? withTwentyFours(ALBATROSS) : ALBATROSS;
  const world = createWorld({
    cls, name: "Pelican", preset: "all plain sail", heading: 0, speedKn: 2.5, wind, seed, waveHeight: OLD_SEA, origin: FIRST_COMMAND_AT,
    weatherliness: estimateWeatherliness(cls, "plain sail", wind.kn),
  });
  issueOrder(world, { kind: "steer", heading: 0 });
  world.damage = "real"; // no umpires aboard: a King's ship against the enemy (real-damage.md)
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) })); // her officers speak by name (T49)
  scheduleWindChange(world.wind, { at: 1800, over: 7200, toSpeed: knots(RISES_TO_KN) });
  const vessels: ConvoyVessel[] = [];
  for (const b of FRENCH) {
    const p = at(b.bearing, b.nm);
    const v = addVessel(world, { id: b.id, cls: b.cls, name: b.name, preset: b.preset, heading: b.heading, speedKn: b.speedKn, x: p.x, y: p.y,
      weatherliness: estimateWeatherliness(b.cls, b.cls.sailLadder[0]!, wind.kn) });
    v.nation = "french";
    showColours(v, "own");
    const escort = b.cls === GUN_BRIG || b.cls === LUGGER;
    issueOrder(world, escort ? { kind: "heave-to" } : { kind: "steer", heading: b.heading }, v);
    if (escort) {
      // Her company drawn from dice of its own, so that no other draw moves (french-crews.md, T98).
      v.ship.crew = { ...v.ship.crew, ...drawFrenchCrew(new Rng(seedFor(world.rng, `${b.id}:crew`))) };
      // Her people's quality from that draw, read only by nerve (--nerve; the-ships-company-plan.md, K4).
      v.company = crewCompany(v.cls, v.ship.crew);
      const character = drawCharacter(new Rng(seedFor(world.rng, `${b.id}:character`)));
      v.officer = createCaptain(ours(world).id, { temperament: b.cls === GUN_BRIG ? "eager" : "careful", believes: "unknown", fighting: false, character });
    }
    vessels.push(escort ? { id: b.id, role: "escort", believes: "friend" }
      : { id: b.id, role: "merchant", believes: "friend", state: b.speedKn === 0 ? "lying-to" : "in-company", master: drawMaster(new Rng(seedFor(world.rng, `${b.id}:master`))) });
  }
  world.convoy = createConvoy(vessels, FOG_BANK, DAY_LENGTH);
  // The briefing names them, but each is a stranger when first seen (T144).
  world.briefing = {
    strangers: FRENCH.map((b) => b.id),
    names: FRENCH.map((b) => ({ id: b.id, name: b.name, rig: rigWord(b.cls) })),
    escorts: FRENCH.filter((b) => b.cls === GUN_BRIG || b.cls === LUGGER).map((b) => ({ id: b.id, name: b.name, rig: rigWord(b.cls), kind: kindWord(b.cls) })),
  };
  world.levelOrders = firstCommandOrders("Pelican");
  world.officers = createOfficers(world);
  return world;
}

const count = (n: number, one: string, many = `${one}s`) => `${numberWords(n)} ${n === 1 ? one : many}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const listed = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** The status line's count: prizes, the escorts and the daylight left before the fog comes down. */
export function convoyStatus(w: World): string {
  const c = w.convoy!, n = convoyCount(w);
  const left = Math.max(0, c.endsAt - w.t), h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60);
  const taken = c.vessels.filter((x) => x.state === "taken").length, struck = c.vessels.filter((x) => x.state === "struck").length;
  const sent = w.ships.filter((v) => v.prize?.sentIn !== undefined).length;
  const prizes = [taken ? `${count(taken, "prize")} taken${sent ? ` (${sent === taken ? (taken === 1 ? "sent in" : "all sent in") : `${numberWords(sent)} sent in`})` : ""}` : "", struck ? `${count(struck, "vessel")} struck, not yet boarded` : ""].filter(Boolean).join(", ") || "no prizes";
  const day = c.ended ? "the day is done" : `${h ? `${h} h ` : ""}${m} min until the fog comes down`;
  // Once the day may be ended (T132), said: the rest is mopping up, and may be left.
  // The day a success (T149): said so while it holds, never whether above or below par.
  const may = dayComplete(w) ? " The day's work may be counted a success: you may end it now (make for port, or quit), or play on for more."
    : nothingInSight(w) ? " There is none of them in sight: you may look for them, or make for port."
    : mayMakeForPort(w) ? " Both escorts have struck: you may make for port (make for port, or quit) and let the rest go." : "";
  return `The convoy: ${prizes}; ${n.escortsBeaten} of ${n.escorts} escorts struck; ${day}.${may}`;
}

/**
 * The day written into the career (the-first-command.md, K): a deed for each escort beaten and each
 * vessel taken, the action gazetted at par, and a stain for firing under false colours. Prize money
 * is left at nothing until it is researched (the overnight record).
 */
export function recordFirstCommand(career: Career, w: World): Career {
  const c = w.convoy!, ship = ours(w).ship.name;
  const shipOf = (id: string) => w.ships.find((v) => v.id === id);
  const record = [...career.record];
  const deed = (t: number, what: string) => record.push({ level: "first-command", t, who: "captain", what });
  const escorts = c.vessels.filter((x) => x.role === "escort").map((x) => shipOf(x.id)).filter((v): v is NonNullable<typeof v> => !!v?.rulings?.beaten);
  for (const v of escorts) deed(v.rulings!.beaten!.t, `${v.ship.name} struck to the ${ship}`);
  for (const x of c.vessels.filter((y) => y.state === "taken")) deed(w.t, `${shipOf(x.id)?.ship.name ?? x.id} taken possession of`);
  const verdict = firstCommandVerdict(w);
  const gazetted = verdict === "par" || verdict === "below" ? [...career.gazetted, `The ${ship}'s action with the ${listed(escorts.map((v) => v.ship.name))}, off the Breton coast, 1796`] : [...career.gazetted];
  const stains = verdict === "superseded" ? [...career.stains, c.firedUnder === "none" ? "fired under no colours" : "fired under false colours"]
    : verdict === "taken-fought" ? [...career.stains, "lost his ship"]
    : verdict === "taken-dismissed" ? [...career.stains, "lost his ship without a fight; dismissed the service"] : [...career.stains];
  // Her people ran in the action she was lost in, and no fall of her captain or officers excuses it (T139 part 1).
  const ran = c.ended === "taken" ? whoRan(w) : null;
  if (ran && !ran.excused) stains.push("his people ran from their guns in the action in which he lost his ship");
  // Boats lost (T83, Q5): gone from her establishment until made good.
  const lostNow = c.ended === "taken" ? [] : boatsLost(w).map((b) => b.name);
  const kept = { ...career, record, gazetted, stains, ...(lostNow.length ? { lost: [...(career.lost ?? []), ...lostNow] } : {}) };
  // Stores expended (orders/expended.ts): the vessel's book, with the level; none from a ship taken, gone with her.
  return c.ended === "taken" ? kept : withExpended(kept, bookAtClose(w, ours(w)), "first-command");
}

/**
 * What the day writes to the people's treatment ledger (the-ships-company-plan.md, K5b; the defaults, for the user to
 * overrule), beside the outcome's own (standing.ts): prizes taken, which they look to for their money; heavy losses;
 * their captain struck down on his own quarterdeck; and, the sloop lost, the crews that ran, their own shame. Lost,
 * neither prizes nor his fall are any comfort. Written by `recordOutcome`, once the mission is counted.
 */
export function firstCommandTreatment(w: World): Omit<Treatment, "at">[] {
  const c = w.convoy!, lost = c.ended === "taken", out: Omit<Treatment, "at">[] = [];
  if (!lost && c.vessels.some((x) => x.state === "taken")) out.push({ kind: "prizes", cause: "the prizes taken off the Breton coast", by: 1 });
  if (heavyLoss(w)) out.push({ kind: "losses", cause: "the men lost in the action off the Breton coast", by: -1 });
  if (!lost && captainDown(w)) out.push({ kind: "conduct", cause: "he was struck down on his own quarterdeck", by: 1 });
  if (lost && w.ran?.length) out.push({ kind: "defeat", cause: "their own crews ran from the guns in the action the sloop was lost in", by: -1 });
  return out;
}

/**
 * Our boats lost at the day's end (T83, Q5): one in tow of a prize retaken, or lying by her, is taken with her; one
 * afloat and with no prize of ours, a mile or more from the sloop, is abandoned when the day ends.
 */
export function boatsLost(w: World): { boat: string; name: string; how: "abandoned" | "taken"; prize?: string }[] {
  const us = ours(w), out: { boat: string; name: string; how: "abandoned" | "taken"; prize?: string }[] = [];
  for (const [id, b] of Object.entries(us.boats.boats)) {
    const v = boatVessel(w, id);
    if (aboard(b) || b.stage !== "afloat" || !v) continue;
    const o = officerOf(w, id), name = boatName(us.cls, id);
    const withPrize = o?.duty === "in-tow" ? o.towedBy : o?.duty === "lying-by" ? o.prize : undefined;
    if (withPrize === us.id) continue;
    const prize = withPrize ? w.convoy?.vessels.find((x) => x.id === withPrize) : undefined;
    if (prize?.retakenBy) { out.push({ boat: id, name, how: "taken", prize: w.ships.find((x) => x.id === prize.id)?.ship.name ?? prize.id }); continue; }
    if (prize?.state === "taken") continue;
    if (Maths.hypot(v.ship.x - us.ship.x, v.ship.y - us.ship.y) >= NAUTICAL_MILE) out.push({ boat: id, name, how: "abandoned" });
  }
  return out;
}

export type FirstCommandVerdict = "superseded" | "taken-fought" | "taken-dismissed" | "par" | "below" | "some" | "nothing";

/**
 * Whether the sloop fought before she was taken (the-convoy-orders.md, 8), as the court martial judges it: the
 * enemy harmed by her guns, or her own loss heavy (a fifth of her people; ESTIMATE).
 */
export function sloopFought(w: World): boolean {
  const c = w.convoy!, us = ours(w).rulings;
  const harmed = c.vessels.some((x) => (w.ships.find((v) => v.id === x.id)?.rulings?.log.length ?? 0) > 0);
  return harmed || (us?.killed ?? 0) + (us?.wounded ?? 0) >= 0.2 * ours(w).cls.complement;
}

/** How the day went, for the letter and the career: par (the user's) is both escorts beaten and a merchant taken. */
export function firstCommandVerdict(w: World): FirstCommandVerdict {
  const c = w.convoy!;
  if (c.firedUnderFalseColours) return "superseded";
  if (c.ended === "taken") return sloopFought(w) ? "taken-fought" : "taken-dismissed";
  if (parMet(w)) return "par";
  // A success below par (T149, the user): one escort beaten and a prize taken, the other escort gone or broken off.
  if (belowParMet(w)) return "below";
  const n = convoyCount(w);
  return n.escortsBeaten + n.taken > 0 ? "some" : "nothing";
}

/** A loss of a fifth of her people or more is heavy, and the Admiral says so (ESTIMATE, as `sloopFought`'s fifth). */
const HEAVY_LOSS = 5;

/** A loss under a tenth of her people killed and wounded is light, for "distinguished" (the-career-frame.md, "Decided here" 5; ESTIMATE). */
const LIGHT_LOSS = 10;

/** Her people killed and wounded, or ruled out by the umpires. */
function lossOf(w: World): number {
  const us = ours(w).rulings;
  return (us?.killed ?? 0) + (us?.wounded ?? 0) + (w.damage === "real" ? 0 : menOut(ours(w)));
}

/** A fifth of her people or more lost: heavy, as the Admiral's answer says it. */
export function heavyLoss(w: World): boolean {
  return lossOf(w) * HEAVY_LOSS >= ours(w).cls.complement;
}

/**
 * The day's outcome for the career (the-career-frame.md, "The mission graph"): the verdict, with par
 * split into distinguished and gazetted, and the rest into driven off, the prize-hunter's stain (merchants
 * taken, the escorts never engaged) and empty (nothing struck, nothing taken).
 */
export function firstCommandOutcome(w: World): Outcome {
  const verdict = firstCommandVerdict(w);
  switch (verdict) {
    case "superseded": return "superseded";
    case "taken-dismissed": return "dismissed";
    case "taken-fought": return "lost";
    case "nothing": return "empty";
    case "par": {
      const taken = w.convoy!.vessels.filter((x) => x.state === "taken").length;
      return taken >= 2 && lossOf(w) * LIGHT_LOSS < ours(w).cls.complement ? "distinguished" : "gazetted";
    }
    case "below": return "gazetted-below";
    case "some": {
      const engaged = w.convoy!.vessels.filter((x) => x.role === "escort").some((x) => {
        const r = w.ships.find((v) => v.id === x.id)?.rulings;
        return !!r && (r.log.length > 0 || !!r.beaten);
      });
      return engaged ? "driven-off" : "prize-hunter";
    }
  }
}

/** The Admiral's answer to a day below par (T149): gazetted, and lukewarm. */
const BELOW_ANSWER = "he has read your letter, and sends it to the Admiralty for the Gazette. One of the escort struck is something; he had hoped to hear of both.";

/** The Admiral's answer to a par day. */
const PAR_ANSWER = "he has read your letter with great satisfaction, and sends it to the Admiralty for the Gazette. A creditable first command.";

/**
 * What a skipped first command writes (the-career-frame.md, "The skip"): par's, and nothing better: the
 * action gazetted as par's would be, and the Admiral's par answer, which says it stands for the day.
 */
export function firstCommandPar(c: Career): { gazetted: string; letter: Letter } {
  return {
    gazetted: `The ${c.ship.name}'s action with the Vigilante and Furet, off the Breton coast, 1796`,
    letter: { date: HOME, from: "Admiral Sir Edmund Carrow", to: c.name, lines: [`${PAR_ANSWER[0]!.toUpperCase()}${PAR_ANSWER.slice(1)}`, `You are to wait on him aboard the ${FLAGSHIP} ${SUMMONED}.`, "(The day was skipped: this letter stands for the day.)"] },
  };
}

/** The day's letter and the Admiral's answer, kept in his papers (the-career-frame.md, "The papers"). */
export function firstCommandLetter(c: Career, w: World): Letter {
  // The letter itself and the Admiral's answer, without the game's framing line before it (T83, C7).
  const lines = firstCommandReport(w).filter(Boolean).slice(1).filter((l) => !/^Your letter to .*:$/.test(l));
  // Written from a prison, it stops where he signed it: the court martial came long after, and is told on the day's own paper.
  const signed = w.convoy?.ended === "taken" ? lines.findIndex((l) => /humble servant\.$/.test(l)) : -1;
  return { date: FOUGHT, from: c.name, to: "Admiral Sir Edmund Carrow", lines: signed < 0 ? lines : lines.slice(0, signed + 1) };
}

/**
 * The day's end: the captain's letter to the admiral, as his clerk wrote it from the log, and the
 * admiral's answer. Said once, when the convoy step ends (orders/convoy.ts, ConvoyEnded).
 */
export function firstCommandReport(w: World): string[] {
  const c = w.convoy!;
  if (c.ended === "taken") return takenReport(w);
  const named = (pred: (x: ConvoyVessel) => boolean) =>
    c.vessels.filter(pred).map((x) => w.ships.find((v) => v.id === x.id)?.ship.name ?? x.id);
  const beaten = named((x) => x.role === "escort" && !!w.ships.find((v) => v.id === x.id)?.rulings?.beaten);
  // A beaten escort is told once, in the action's sentence (step 7: she was named again as struck and not boarded).
  const escortBeaten = (x: ConvoyVessel) => x.role === "escort" && !!w.ships.find((v) => v.id === x.id)?.rulings?.beaten;
  const takenSent = (sent: boolean) => named((x) => x.state === "taken" && (w.ships.find((v) => v.id === x.id)?.prize?.sentIn !== undefined) === sent);
  const taken = named((x) => x.state === "taken"), struck = named((x) => x.state === "struck" && !escortBeaten(x) && !nobodySent(w, x)), left = named((x) => nobodySent(w, x)), escaped = named((x) => x.state === "escaped" && !x.retakenBy && !x.ranAfterStriking);
  // T151: struck, left, and made off; told apart, by what we were doing when she ran.
  const madeOff = (how: "engaged" | "left") => named((x) => x.state === "escaped" && !x.retakenBy && !!x.ranAfterStriking && (x.ranWhile ?? "left") === how);
  const retaken = c.vessels.filter((x) => x.retakenBy && x.state !== "taken").map((x) => `the ${w.ships.find((v) => v.id === x.id)?.ship.name ?? x.id}, taken possession of, was retaken by the ${x.retakenBy}`);
  const unboarded = c.vessels.filter((x) => escortBeaten(x) && x.state !== "taken").length;
  // An escort neither beaten nor struck is named too (playtest 2026-12-11: the Furet was left out).
  const unbeaten = named((x) => x.role === "escort" && x.state === undefined && !w.ships.find((v) => v.id === x.id)?.rulings?.beaten);
  const us = ours(w).rulings, killed = us?.killed ?? 0, wounded = us?.wounded ?? 0, real = w.damage === "real";
  // Our guns fired (the convoy's note of our shots), or theirs on us (ticket T30: "We exchanged fire" with none of ours fired).
  const weFired = c.lastShot !== undefined, firedOn = killed + wounded > 0 || !!us?.log.length || menOut(ours(w)) > 0;
  // Made for the rendezvous once both escorts had struck (T132): the rest let go.
  const port = c.ended === "made-port";
  const lines: string[] = [c.ended === "fog" ? "The fog comes down over the sea, and the day is done."
    : port && beaten.length < c.vessels.filter((x) => x.role === "escort").length ? `${noneInSight(w) ? "With none of them in sight, you make sail" : "You make sail"} for the rendezvous off Ushant, and the day is done.`
    : port ? "Both escorts having struck, you make sail for the rendezvous off Ushant, and the day is done." : "The work of the day is done."];
  lines.push("", "Your letter to Admiral Sir Edmund Carrow, as your clerk wrote it from the log:", "");
  const p: string[] = ["Sir, I have the honour to acquaint you that His Majesty's sloop under my command, at daybreak this morning, the fog breaking, fell in with a French convoy scattered by the late gale."];
  // The escorts not boarded, named when only some were; the fog only if the fog ended the day (ticket T30).
  const notBoarded = named((x) => escortBeaten(x) && x.state !== "taken");
  const whom = unboarded === beaten.length ? (unboarded === 1 ? "her" : "them") : `the ${listed(notBoarded)}`;
  if (beaten.length) p.push(`After an action, ${listed(beaten)} struck to the sloop${unboarded ? (c.ended === "fog" ? `, but the fog came down before I could take possession of ${whom}` : `, but I could not take possession of ${whom}`) : ""}.`);
  // Sent in only when signalled to a port (ticket T24): the rest are in company.
  // The escorts taken named apart from the vessels of the convoy (T147, 9).
  const isEscort = (name: string) => c.vessels.some((x) => x.role === "escort" && (w.ships.find((v) => v.id === x.id)?.ship.name ?? x.id) === name);
  const takenHow = (names: string[]) => {
    const one = names.length === 1, sent = takenSent(true).filter((n) => names.includes(n)), kept = takenSent(false).filter((n) => names.includes(n));
    const crews = one ? "a prize crew" : "prize crews";
    return !kept.length ? ` and sent in under ${crews}` : !sent.length ? ` under ${crews}, and ${one ? "is" : "are"} in company`
      : ` under prize crews: ${listed(sent)} I sent in, and ${listed(kept)} ${kept.length === 1 ? "is" : "are"} in company`;
  };
  const takenEscorts = taken.filter(isEscort), takenMerchants = taken.filter((n) => !isEscort(n));
  if (takenEscorts.length) p.push(`${listed(takenEscorts)} ${takenEscorts.length === 1 ? "was" : "were"} taken possession of${takenHow(takenEscorts)}.`);
  if (takenMerchants.length) {
    const one = takenMerchants.length === 1;
    p.push(`${one ? "A vessel" : capital(count(takenMerchants.length, "vessel"))} of the convoy, ${listed(takenMerchants)}, ${one ? "was" : "were"} taken possession of${takenHow(takenMerchants)}.`);
  }
  if (retaken.length) p.push(`I regret that ${listed(retaken)}, her prize crew being made prisoners.`);
  for (const b of boatsLost(w)) p.push(b.how === "taken" ? `The ${b.name}, in tow of the ${b.prize}, was taken with her.`
    : `The ${b.name}, which I could not recover${c.ended === "fog" ? " before the fog came down" : ""}, was abandoned.`);
  // Stores expended of necessity, as the boatswain's and gunner's accounts will show them (anchoring.md, M9).
  for (const e of bookAtClose(w, ours(w))) if (e.why === "necessity") p.push(expendedSentence(e));
  if (struck.length) p.push(`${listed(struck)} struck, but could not be boarded before ${port ? "I made sail" : "the fog came down"}.`);
  // No boat sent to them at all (the user, 2027-01-01): said, and not that there was no time for it.
  if (left.length) p.push(`${listed(left)} struck. No boat was sent to ${left.length > 1 ? "them" : "her"}, and ${port ? `I left ${left.length > 1 ? "them" : "her"} when I made sail` : `${left.length > 1 ? "they were" : "she was"} gone when the fog came down`}.`);
  for (const [how, names] of [["engaged", madeOff("engaged")], ["left", madeOff("left")]] as const) {
    if (!names.length) continue;
    const one = names.length === 1;
    p.push(`${listed(names)}, having struck, made off ${how === "engaged" ? "while I was engaged with the escort" : `before I could take possession of ${one ? "her" : "them"}`}.`);
  }
  if (unbeaten.length) p.push(`${listed(unbeaten)} did not strike, and ${c.ended === "made-port" && !noneInSight(w) ? `I left ${unbeaten.length === 1 ? "her" : "them"} when I made sail` : `${unbeaten.length === 1 ? "was" : "were"} lost to sight${c.ended === "made-port" ? "" : " in the fog"}`}.`);
  if (port) p.push(`I then made sail for the rendezvous${taken.length ? ` with ${taken.length === 1 ? "my prize" : "my prizes"}` : ""}${escaped.length ? `, and ${listed(escaped)} ${escaped.length === 1 ? "was" : "were"} left to make ${escaped.length === 1 ? "her" : "their"} escape` : ""}.`);
  else if (escaped.length) p.push(`${listed(escaped)} escaped into the fog.`);
  if (!beaten.length && !taken.length) p.push(weFired ? "We exchanged fire with the escort, but I was unable to make any of them strike, or to take possession of any."
    : firedOn ? "The escort fired on the sloop, but I was unable to make any of them strike, or to take possession of any."
    : "I regret that I was unable to bring any of them to action, or to take possession of any.");
  // The sloop's loss, as the Gazette letters gave it (real-damage.md, step 3).
  const num = (n: number) => (n ? numberWords(n) : "none");
  // With the umpires, the men they ruled out, and their ruling her beaten (ticket T30).
  const out = real ? 0 : menOut(ours(w)), ruledBeaten = !real && !!us?.beaten;
  if (out || ruledBeaten) p.push(`The umpires ruled ${out ? `${numberWords(out)} of our people out of action` : "no man of ours out of action"}${ruledBeaten ? ", and the sloop beaten" : ""}.`);
  else p.push(killed + wounded ? `Our loss is ${num(killed)} killed and ${num(wounded)} wounded.` : "I am happy to say the sloop sustained no loss in men.");
  if (c.firedUnderFalseColours) p.push(`I must also acquaint you that the sloop's guns were fired while ${c.firedUnder === "none" ? "no" : "French"} colours were flying.`);
  p.push("I have the honour to be, Sir, your most obedient humble servant.");
  for (const x of p) lines.push(`  ${x}`);
  lines.push("");
  const answerAt = lines.length;
  switch (firstCommandVerdict(w)) {
    case "superseded":
      lines.push(`The Admiral's answer: you are superseded in the command, and are to strike your pennant and come ashore. To fire ${c.firedUnder === "none" ? "without first showing his colours" : "under false colours"} is a thing the service will not forgive, whatever else was done. (The career ends here. You may play the day again from where it began, skip it, or begin a new career.)`);
      break;
    case "par":
      lines.push(`The Admiral's answer: ${PAR_ANSWER}`);
      break;
    case "below":
      lines.push(`The Admiral's answer: ${BELOW_ANSWER}`);
      break;
    case "some":
      lines.push(beaten.length ? "The Admiral's answer: he notes your letter. Something has been done; but a convoy scattered and its escort crippled offered more."
        : "The Admiral's answer: he notes your letter. Something has been done; but a convoy scattered before you offered more.");
      break;
    case "nothing":
      lines.push("The Admiral's answer: he has read your letter, and is disappointed. A French convoy lay scattered before you in daylight.");
      break;
  }
  // A heavy loss, a fifth of her people or more, he speaks of (ticket T30: silent on 33 killed and 57 wounded).
  if (lines[answerAt] && heavyLoss(w)) lines[answerAt] += " He regrets the sloop's heavy loss.";
  // Crews that ran, the sloop not lost: forgiven, told and never recorded (T139 part 1, the user: "only if she was lost").
  const ran = whoRan(w);
  if (ran) lines.push("", `${capital(ran.men)} ran from their quarters in the action; the sloop being her own at the day's end, nothing more is said of it.`);
  return lines;
}

/**
 * Our crews that ran from their quarters in the action (`World.ran`, kept by the nerve, T139 part 1): who, as the
 * court would name them, and what excuses the captain (the user, 2026-12-20: acquitted of it when he was struck down
 * or most of his officers fell). Null if none ran.
 */
function whoRan(w: World): { men: string; excused: string | null } | null {
  const places = [...new Set((w.ran ?? []).map((r) => r.where))];
  if (!places.length) return null;
  const men = listed(places.map((p) => (/ guns$/.test(p) ? `the men at ${p}` : p)));
  const officers = billFor(ours(w).cls).groups.find((g) => g.kind === "officers")?.men ?? 0;
  const excused = captainDown(w) ? "her captain had been carried below wounded"
    : officers && (ours(w).rulings?.out.officers ?? 0) / officers > 0.5 ? "most of her officers had fallen" : null;
  return { men, excused };
}

/**
 * The sloop taken (the-convoy-orders.md, 8; the user's answer, 2026-12-11): he writes from a French prison,
 * and a court martial follows on his exchange. Fought, he is honourably acquitted and the career goes on with
 * the stain; taken without a fight, he is dismissed the service and the career ends.
 */
function takenReport(w: World): string[] {
  const c = w.convoy!, us = ours(w).rulings, killed = us?.killed ?? 0, wounded = us?.wounded ?? 0;
  const by = c.takenBy ?? "the French escort", fought = sloopFought(w);
  const byWhom = w.ships.find((v) => v.ship.name === by);
  const kind = byWhom ? byWhom.cls.name.replace(/\s*\(.*\)$/, "").replace(/^French /, "").toLowerCase() : "vessel";
  const num = (n: number) => (n ? numberWords(n) : "none");
  const takenBy = (sent: boolean) => c.vessels.filter((x) => x.state === "taken" && (w.ships.find((v) => v.id === x.id)?.prize?.sentIn !== undefined) === sent)
    .map((x) => w.ships.find((v) => v.id === x.id)?.ship.name ?? x.id);
  const sentIn = takenBy(true), inCompany = takenBy(false);
  const p = [
    `Sir, it is with the deepest regret that I acquaint you, from a prison in Brest, that His Majesty's sloop late under my command was this day taken by the French ${kind} ${by}, which laid her aboard when she could no longer be defended.`,
    fought ? `The sloop was fought while she could be. Our loss is ${num(killed)} killed and ${num(wounded)} wounded.`
      : `She was boarded with ${killed + wounded ? `a loss of ${num(killed)} killed and ${num(wounded)} wounded` : "no loss in men"}.`,
    // Sent in only when signalled to a port (ticket T24); the rest were in company.
    ...(sentIn.length ? [`${listed(sentIn)}, taken possession of earlier in the day, ${sentIn.length === 1 ? "was" : "were"} sent in under a prize crew.`] : []),
    ...(inCompany.length ? [`${listed(inCompany)}, taken possession of earlier in the day, ${inCompany.length === 1 ? "was" : "were"} in company under a prize crew when the sloop was taken.`] : []),
    "I have the honour to be, Sir, your most obedient humble servant.",
  ];
  const lines = ["The French are aboard. The sloop is taken.", "", "Your letter to Admiral Sir Edmund Carrow, written from a French prison:", "", ...p.map((x) => `  ${x}`), ""];
  lines.push(fought
    ? "On your exchange, a court martial tries you for the loss of the sloop. It finds that she was defended as long as she could be, and you are honourably acquitted. (The career goes on, with a stain: lost his ship.)"
    : "On your exchange, a court martial tries you for the loss of the sloop. It finds that she was given up without a fight, and you are dismissed the service. (The career ends here. You may play the day again from where it began, skip it, or begin a new career.)");
  // The crews that ran in the action she was lost in, named by the court (T139 part 1).
  const ran = whoRan(w);
  if (ran) lines.push(ran.excused ? `The court notes that ${ran.men} ran from their quarters, but ${ran.excused}, and the court finds no fault in him for it.`
    : `The court notes that ${ran.men} ran from their quarters, and it is a stain upon your command. (The career records it.)`);
  return lines;
}
