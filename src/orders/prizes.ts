/**
 * The prize master (docs/design/signalling-prizes.md, PS1 and PS2): a vessel taken carries a prize crew under
 * a prize master, with written orders.
 *
 * - **Standing orders** (the user, 2026-12-11): keep two miles from the enemy. Nearer than that to an armed
 *   enemy vessel she bears away from it; clear of it, she lies to.
 * - **A pendant** of her own, given as she is taken (the first prize "pendant one"), by which our signals are
 *   addressed to her. The captain names her by her name; the signal midshipman hoists her pendant.
 * - **The signals he knows by heart**, written into his orders (PS2), each a duty: heave to; close (make for
 *   the sloop and lie within hail); follow (keep in her wake); a course for so many miles (three if none is
 *   given), then heave to; sail to a port (Plymouth if none is named), after which she is "sent in" once hull
 *   down and counted taken, recapture not modelled; keep a distance from a vessel, friend or enemy (a mile if
 *   none is given); and the annul, which puts her back to what she did before the last signal.
 * - **Her prize crew** (three in a small merchant, five else: T174) sail her as her own people did (the user, 2026-12-11: a chasse-marée's crew is six):
 *   her ordinary sail plans, at her class's own rate.
 * She obeys a duty by the orders any vessel takes (`issueOrder`): sail plans, a course, or the master's
 * keeping station on a vessel ("close" or "separate" to a range, or a station astern).
 */
import * as Maths from "../core/maths.ts";
import { bearingTo } from "../core/relative.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { issueOrder } from "./orders.ts";
import { PASS_RANGE, passTow } from "./tow.ts";
import { isOurs, rngOf, type GameEvent, type Vessel, type World } from "./world.ts";
import { norm360 } from "../core/angles.ts";
import { flagsFor, GLASS, haulDown, hoistsFlying, hoistsOf, inSight, legible, makeHoist, NOTICE_TIME, READ_TIME, type FlagId, type Hoist } from "./signals.ts";

/** Standing orders: keep this far from the enemy (nautical miles; the user, 2026-12-11). */
export const STANDING_MILES = 2;
/** A course signalled with no distance: so many miles (the user). */
export const COURSE_MILES = 3;
/** Keep distance from a vessel, with no distance signalled (the user). */
export const KEEP_MILES = 1;
/** Bound for port, she is "sent in" once this far from the sloop: hull down (m; ESTIMATE, about six miles). */
export const SENT_IN = 6 * NAUTICAL_MILE;
/** The prize master looks about him this often (s). */
const LOOK = 10;
/** Clear of a vessel she keeps from by this much more (nautical miles) before she lies to again. */
const CLEAR = 0.1;
/** "Close": she lies within hail of the sloop, this near (m): near enough for a hawser to be passed (tow.ts PASS_RANGE; ticket T24). */
const HAIL = 0.75 * CABLE;
/** "Take in tow": she closes the vessel to this (m), then lies to and passes the hawser once the way is off. */
const TOW_CLOSE = 1 * CABLE;
/** "Follow": her station astern of the sloop (m). */
const ASTERN = 2 * CABLE;

/** The ports in her orders, by their bearing from the western Channel off Brittany (ESTIMATE, from the chart). */
export const PORTS: Record<string, number> = { Plymouth: 355, Falmouth: 330, Portsmouth: 45 };
export const DEFAULT_PORT = "Plymouth";

export type PrizeStep =
  | { kind: "heave-to" }
  | { kind: "close" }
  | { kind: "follow" }
  | { kind: "course"; heading: number; miles?: number }
  | { kind: "port"; port?: string }
  | { kind: "keep-from"; vessel: string; miles?: number }
  /** Take this vessel in tow (towing.md Q5): close her, lie to, pass the hawser; the tow fast, the next step. */
  | { kind: "tow"; vessel: string }
  /** Our boat's alone (T155, item 3): lie by the vessel indicated, a cable off, and board her when she strikes. */
  | { kind: "lie-by"; vessel: string }
  | { kind: "annul" };

export type PrizeDutyKind = "standing" | Exclude<PrizeStep["kind"], "annul" | "lie-by">;
export type PrizeDuty = { kind: "standing" } | Exclude<PrizeStep, { kind: "annul" } | { kind: "lie-by" }>;

export interface PrizeMaster {
  pendant: number;
  duty: PrizeDuty;
  /** What follows the duty in hand: after a course, heave to unless another step was signalled. */
  queue: PrizeDuty[];
  /** Before the last signal, for the annul. */
  before?: { duty: PrizeDuty; queue: PrizeDuty[] };
  since: number;
  /** A course's start, to measure the miles run. */
  from?: { x: number; y: number };
  /** The orders given for the duty in hand: "away" or "lying" for a distance kept; "given" once given. */
  doing?: "away" | "lying" | "given" | "closing";
  next?: number;
  /** Bound for port, she was sent in at this time. */
  sentIn?: number;
  /** The signals of ours she has seen, read and answered (signals.ts serials), and one she is reading now. */
  answered?: number[];
  reading?: { serial: number; lookAt: number; unread?: boolean };
  /** A signal she was too far off to see, already reported. */
  unseen?: number;
}

/** What she is doing now. */
export const prizeDuty = (v: Vessel): PrizeDuty => v.prize?.duty ?? { kind: "standing" };

/** Taken: a prize master goes aboard with his written orders, and the next pendant. */
export function takePrize(world: World, v: Vessel): PrizeMaster {
  if (v.prize) return v.prize;
  const pendant = world.ships.filter((x) => x.prize).length + 1;
  return (v.prize = { pendant, duty: { kind: "standing" }, queue: [], since: world.t });
}

/** The vessel that flies this pendant. */
export const prizeByPendant = (world: World, n: number) => world.ships.find((v) => v.prize?.pendant === n);

/** Our prizes not yet sent in. */
export const prizesInHand = (world: World) => world.ships.filter((v) => v.prize && v.prize.sentIn === undefined);

/** Carry out a signal's steps: the first is her duty, the rest follow it; the annul puts her back as she was. */
export function setPrizeDuty(world: World, v: Vessel, steps: readonly PrizeStep[]): void {
  const p = v.prize ?? takePrize(world, v);
  if (!steps.length) return;
  if (steps[0]!.kind === "annul") {
    if (!p.before) return;
    p.duty = p.before.duty;
    p.queue = p.before.queue;
    delete p.before;
  } else {
    p.before = { duty: p.duty, queue: p.queue };
    const duties = steps.filter((s): s is PrizeDuty & PrizeStep => s.kind !== "annul" && s.kind !== "lie-by");
    if (!duties.length) return;
    p.duty = duties[0]!;
    p.queue = duties.slice(1);
  }
  begin(world, v, p);
}

function begin(world: World, v: Vessel, p: PrizeMaster): void {
  p.since = world.t;
  delete p.doing;
  delete p.from;
  p.next = world.t;
}

/** Whether `o` is an armed enemy of the prize: not ours, not a prize, not struck or beaten, with guns. */
function enemy(world: World, o: Vessel): boolean {
  if (isOurs(world, o) || o.prize || o.cls.boat || !o.cls.armament?.length || o.rulings?.beaten) return false;
  const cv = world.convoy?.vessels.find((x) => x.id === o.id);
  return !cv || (cv.state !== "struck" && cv.state !== "taken");
}

const range = (a: Vessel, b: Vessel) => Maths.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);
const sailPlan = (v: Vessel): string => ("lugs" in v.cls.presets ? "lugs" : v.cls.sailLadder[0]!);
const lieTo = (world: World, v: Vessel) => issueOrder(world, { kind: "make-sail", preset: "bare poles" }, v);

/** Keep at least `miles` from `o`: bear away when nearer, lie to when clear by a little more. */
function keepFrom(world: World, v: Vessel, p: PrizeMaster, o: Vessel | undefined, miles: number): void {
  const r = o ? range(v, o) / NAUTICAL_MILE : Infinity;
  if (o && r < miles && p.doing !== "away") {
    p.doing = "away";
    issueOrder(world, { kind: "make-sail", preset: sailPlan(v) }, v);
    issueOrder(world, { kind: "keep-station", target: o.id, name: o.ship.name, mode: "separate", until: (miles + CLEAR) * NAUTICAL_MILE }, v);
  } else if ((!o || r >= miles + CLEAR) && p.doing !== "lying") {
    p.doing = "lying";
    lieTo(world, v);
  }
}

/** The duty in hand done, the next: after a course, heave to unless another was signalled. */
function nextDuty(world: World, v: Vessel, p: PrizeMaster, out: GameEvent[]): void {
  p.duty = p.queue.shift() ?? { kind: "heave-to" };
  begin(world, v, p);
  if (p.duty.kind === "heave-to") out.push({ t: world.t, type: "PrizeHoveTo", significance: 1, data: { vessel: v.id, name: v.ship.name } });
}

/** One step of every prize: each master looks about him every LOOK seconds and keeps to his duty. */
export function stepPrizes(world: World): GameEvent[] {
  const out: GameEvent[] = [];
  const us = world.ships[0]!;
  hauledDown(world);
  for (const v of world.ships) {
    const p = v.prize;
    if (!p || p.sentIn !== undefined) continue;
    watchSignals(world, v, p, out);
    if (world.t + 1e-9 < (p.next ?? 0)) continue;
    p.next = world.t + LOOK;
    const d = p.duty;
    switch (d.kind) {
      case "standing":
      // Hove to by our signal, the standing orders still hold (ticket T24): an armed enemy within two miles, she
      // bears away from it, and lies to again once clear.
      case "heave-to": {
        const near = world.ships.filter((o) => enemy(world, o)).sort((a, b) => range(v, a) - range(v, b))[0];
        // Bearing away from the nearest; once clear, she waits for it to come within the miles again.
        keepFrom(world, v, p, near, STANDING_MILES);
        break;
      }
      case "tow": {
        const o = world.ships.find((x) => x.id === d.vessel);
        const tow = (world.tows ?? []).find((x) => x.by === v.id && x.towed === d.vessel);
        if (!o) { nextDuty(world, v, p, out); break; }
        if (tow) { if (tow.since !== undefined) nextDuty(world, v, p, out); break; }
        if (range(v, o) > PASS_RANGE) {
          if (p.doing !== "closing") {
            p.doing = "closing";
            issueOrder(world, { kind: "make-sail", preset: sailPlan(v) }, v);
            issueOrder(world, { kind: "keep-station", target: o.id, name: o.ship.name, mode: "close", until: TOW_CLOSE }, v);
          }
        } else {
          if (p.doing !== "lying") { p.doing = "lying"; lieTo(world, v); }
          passTow(world, o, v);
        }
        break;
      }
      case "keep-from":
        keepFrom(world, v, p, world.ships.find((o) => o.id === d.vessel), d.miles ?? KEEP_MILES);
        break;
      case "close":
        if (p.doing !== "given") {
          p.doing = "given";
          issueOrder(world, { kind: "make-sail", preset: sailPlan(v) }, v);
          issueOrder(world, { kind: "keep-station", target: us.id, name: us.ship.name, mode: "close", until: HAIL }, v);
        }
        break;
      case "follow":
        if (p.doing !== "given") {
          p.doing = "given";
          issueOrder(world, { kind: "make-sail", preset: sailPlan(v) }, v);
          issueOrder(world, { kind: "keep-station", target: us.id, name: us.ship.name, mode: "station", at: { astern: ASTERN } }, v);
        }
        break;
      case "course":
        if (p.doing !== "given") {
          p.doing = "given";
          p.from = { x: v.ship.x, y: v.ship.y };
          issueOrder(world, { kind: "make-sail", preset: sailPlan(v) }, v);
          issueOrder(world, { kind: "steer", heading: d.heading }, v);
        } else if (Maths.hypot(v.ship.x - p.from!.x, v.ship.y - p.from!.y) >= (d.miles ?? COURSE_MILES) * NAUTICAL_MILE) nextDuty(world, v, p, out);
        break;
      case "port": {
        const port = d.port ?? DEFAULT_PORT;
        if (p.doing !== "given") {
          p.doing = "given";
          issueOrder(world, { kind: "make-sail", preset: sailPlan(v) }, v);
          issueOrder(world, { kind: "steer", heading: PORTS[port] ?? PORTS[DEFAULT_PORT]! }, v);
        } else if (range(v, us) >= SENT_IN) {
          p.sentIn = world.t;
          out.push({ t: world.t, type: "PrizeSentIn", significance: 2, data: { vessel: v.id, name: v.ship.name, port, bearing: Math.round(bearingTo(us.ship, v.ship)) } });
        }
        break;
      }
    }
  }
  return out;
}

// ---- Our signals to the prizes (signalling-prizes.md, PS2 to PS5) ----

/** The numbers in the 1796 book for the signals in her orders; "keep distance" is a private number agreed in them (ESTIMATE). */
const NUMBER: Record<Exclude<PrizeStep["kind"], "annul">, number> = { "heave-to": 92, close: 102, follow: 88, course: 87, port: 76, "keep-from": 120, tow: 121, "lie-by": 81 };
/** The ports' numbers in her orders. */
const PORT_NUMBER: Record<string, number> = { Plymouth: 1, Falmouth: 2, Portsmouth: 3 };
/** Unanswered this long (s), the signal midshipman says why. */
export const UNANSWERED = 90;
/** Every addressee answered, our hoist comes down this long after the last answer (s). */
const DOWN_AFTER = 20;

const QUARTER: FlagId[] = ["compass-n", "compass-e", "compass-s", "compass-w"];
const quarterFlag = (deg: number): FlagId => QUARTER[Math.round(norm360(deg) / 90) % 4]!;
const pendantFlag = (n: number): FlagId => (`pendant-${Math.min(n, 6)}` as FlagId);

/** The flag that names a vessel in a signal: a prize's pendant, our answering pendant, or the quarter she bears in from us. */
function denoteFlag(world: World, id: string): FlagId {
  const o = world.ships.find((x) => x.id === id);
  return o?.prize ? pendantFlag(o.prize.pendant) : o && isOurs(world, o) ? "answering" : quarterFlag(o ? bearingTo(world.ships[0]!.ship, o.ship) : 0);
}

/** The flags of a signal to the prizes, top first: the addressee, then each step's. */
export function prizeFlags(world: World, to: readonly Vessel[] | "all", steps: readonly PrizeStep[]): FlagId[] {
  return [...(to === "all" ? ["rendezvous" as const] : to.map((v) => pendantFlag(v.prize?.pendant ?? 1))), ...stepFlags(world, steps)];
}

/** The miles a signal's numeral flags can show: whole miles, at least one (a part of a mile has no flag; T38). */
const flagMiles = (miles: number) => Math.max(1, Math.round(miles));

/** The flags of a signal's steps, top first (a boat's signal flies them under her pendant: T38). */
export function stepFlags(world: World, steps: readonly PrizeStep[], boat = false): FlagId[] {
  const flags: FlagId[] = [];
  for (const s of steps) {
    if (s.kind === "annul") { flags.push("annul"); continue; }
    flags.push(...flagsFor(NUMBER[s.kind]));
    // A boat's course has no distance unless one is given, in cables under a mile (T155); a prize's is in miles, three if none.
    if (s.kind === "course" && boat) flags.push(quarterFlag(s.heading), ...(s.miles === undefined ? [] : [...flagsFor(s.miles < 1 || !Number.isInteger(s.miles) ? Math.round(s.miles * 10) : s.miles), "number-pendant" as const]));
    else if (s.kind === "course") flags.push(quarterFlag(s.heading), ...flagsFor(flagMiles(s.miles ?? COURSE_MILES)), "number-pendant");
    if (s.kind === "lie-by") flags.push(denoteFlag(world, s.vessel));
    if (s.kind === "port") flags.push(...flagsFor(PORT_NUMBER[s.port ?? DEFAULT_PORT] ?? 1));
    if (s.kind === "keep-from") {
      flags.push(denoteFlag(world, s.vessel), ...flagsFor(flagMiles(s.miles ?? KEEP_MILES)), "number-pendant");
    }
    if (s.kind === "tow") flags.push(denoteFlag(world, s.vessel));
  }
  return flags;
}

export type SignalPrizes = { ok: true; hoist: Hoist; to: Vessel[] } | { ok: false; why: "no prizes" | "not a prize" | "sent in" | "cannot"; name?: string };

/**
 * Hoist a signal to prizes of ours (by id), or to them all: their pendants (or the Rendezvous flag for all),
 * then the steps. A signal still flying to them is hauled down first: this one replaces it.
 */
export function signalPrizes(world: World, to: readonly string[] | "all", steps: readonly PrizeStep[]): SignalPrizes {
  const us = world.ships[0]!;
  // Lying by a vessel is our boat's signal alone (T155): a prize has no such order.
  if (steps.some((s) => s.kind === "lie-by")) return { ok: false, why: "cannot" };
  let vessels: Vessel[];
  if (to === "all") {
    vessels = prizesInHand(world);
    if (!vessels.length) return { ok: false, why: "no prizes" };
  } else {
    vessels = [];
    for (const id of to) {
      const v = world.ships.find((x) => x.id === id);
      if (!v?.prize) return { ok: false, why: world.ships.some((x) => x.prize) ? "not a prize" : "no prizes", name: v?.ship.name };
      if (v.prize.sentIn !== undefined) return { ok: false, why: "sent in", name: v.ship.name };
      vessels.push(v);
    }
  }
  for (const h of hoistsOf(us)) if (h.kind === "prize" && h.down === undefined && h.to?.some((id) => vessels.some((v) => v.id === id))) haulDown(world, h);
  const hoist = makeHoist(world, us, { kind: "prize", flags: prizeFlags(world, to === "all" ? "all" : vessels, steps), dice: vessels[0], to: vessels.map((v) => v.id), steps: [...steps] });
  return { ok: true, hoist, to: vessels };
}

/** Within this a prize is hailed, not signalled (T174, item 2): a cable, as our boat is (boat-officer.ts, HAIL). */
export const HAIL_PRIZE = CABLE;

/**
 * A signal's steps to one prize of ours within hail (T174, item 2): hailed, and carried out at once, with no flags; a
 * signal still flying to her comes down. False, and nothing done, when she is no prize in hand or beyond hail.
 */
export function hailPrize(world: World, id: string, steps: readonly PrizeStep[]): boolean {
  const us = world.ships[0]!, v = world.ships.find((x) => x.id === id);
  if (!v?.prize || v.prize.sentIn !== undefined || !steps.length || steps.some((s) => s.kind === "lie-by")) return false;
  if (range(v, us) > HAIL_PRIZE) return false;
  for (const h of hoistsOf(us)) if (h.kind === "prize" && h.down === undefined && h.to?.includes(id)) haulDown(world, h);
  setPrizeDuty(world, v, steps);
  return true;
}

/** The prize master's watch on our signals: noticed, read with his glass, answered with the jack, and obeyed. */
function watchSignals(world: World, v: Vessel, p: PrizeMaster, out: GameEvent[]): void {
  const us = world.ships[0]!;
  const h = hoistsFlying(us, world.t).filter((x) => x.kind === "prize" && x.to?.includes(v.id) && !p.answered?.includes(x.serial)).at(-1);
  if (!h) { delete p.reading; return; }
  if (p.reading?.serial !== h.serial) {
    if (!inSight(world, us, v, GLASS)) {
      // Too far for her to see our flags at all: the signal midshipman says so once.
      if (world.t - h.up >= UNANSWERED && p.unseen !== h.serial) {
        p.unseen = h.serial;
        out.push({ t: world.t, type: "PrizeSignalUnread", significance: 1, data: { vessel: v.id, name: v.ship.name, why: legible(world, us, v, GLASS).why ?? "too-far" } });
      }
      return;
    }
    const dice = rngOf(world, v);
    p.reading = { serial: h.serial, lookAt: world.t + Math.round(dice.range(NOTICE_TIME[0], NOTICE_TIME[1])) + Math.round(dice.range(READ_TIME[0], READ_TIME[1])) };
    return;
  }
  if (world.t < p.reading.lookAt) return;
  const can = legible(world, us, v, GLASS);
  if (can.ok) {
    makeHoist(world, v, { kind: "answer", answers: h, flags: ["jack"] });
    (p.answered ??= []).push(h.serial);
    delete p.reading;
    setPrizeDuty(world, v, h.steps ?? []);
    out.push({ t: world.t, type: "PrizeAnswers", significance: 1, data: { vessel: v.id, name: v.ship.name } });
  } else if (!p.reading.unread && world.t - h.up >= UNANSWERED) {
    p.reading.unread = true;
    out.push({ t: world.t, type: "PrizeSignalUnread", significance: 1, data: { vessel: v.id, name: v.ship.name, why: can.why ?? "too-far" } });
  }
}

/** Our signal to the prizes comes down once every one it was made to has answered, and their answers with it. */
function hauledDown(world: World): void {
  const us = world.ships[0]!;
  for (const h of hoistsOf(us)) {
    if (h.kind !== "prize" || h.down !== undefined || h.up > world.t) continue;
    const answers = (h.to ?? []).map((id) => world.ships.find((x) => x.id === id)).map((v) => v && hoistsOf(v).find((a) => a.answers?.serial === h.serial && a.answers.vessel === us.id));
    if (!answers.every((a) => a && a.up <= world.t - DOWN_AFTER)) continue;
    haulDown(world, h);
    for (const a of answers) if (a && a.down === undefined) haulDown(world, a);
  }
}

/** What a prize is doing, in words for the god view: "pendant 1: steering W, 1.3 miles to run, then heave to". */
export function prizeWords(world: World, v: Vessel): string | null {
  const p = v.prize;
  if (!p) return null;
  const name = (id: string) => world.ships.find((x) => x.id === id)?.ship.name ?? id;
  const d = p.duty;
  const doing = p.sentIn !== undefined ? `sent in for ${d.kind === "port" ? d.port ?? DEFAULT_PORT : DEFAULT_PORT}`
    : d.kind === "standing" ? `standing orders: ${p.doing === "away" ? "bearing away from the enemy" : "lying to"}, two miles from the enemy`
    : d.kind === "heave-to" ? "hove to"
    : d.kind === "close" ? "closing us"
    : d.kind === "follow" ? "following in our wake"
    : d.kind === "port" ? `bound for ${d.port ?? DEFAULT_PORT}`
    : d.kind === "tow" ? `taking ${name(d.vessel)} in tow`
    : d.kind === "keep-from" ? `keeping ${d.miles ?? KEEP_MILES} mile${(d.miles ?? KEEP_MILES) === 1 ? "" : "s"} from ${name(d.vessel)}`
    : `steering ${Math.round(d.heading)}°, ${Math.max(0, ((d.miles ?? COURSE_MILES) * NAUTICAL_MILE - (p.from ? Maths.hypot(v.ship.x - p.from.x, v.ship.y - p.from.y) : 0)) / NAUTICAL_MILE).toFixed(1)} miles to run, then ${p.queue[0]?.kind ?? "heave-to"}`;
  return `prize, pendant ${p.pendant}: ${doing}`;
}

