/**
 * Manoeuvres as state machines that work the helm and the yards, phase by phase, with the
 * period calls as phase names. Whether a tack succeeds is not scripted: it depends on whether
 * the ship carries her way through the wind, which the sailing model decides.
 *
 * Tack: ready about → helm's a-lee (head sheets let fly) → mainsail haul (main and mizzen yards
 *   swing; fore yards held, so they come aback and push the bow round) → let go and haul (fore
 *   yards round, head sheets aft) → steady on the new tack.
 *   If she stops turning short of the wind she has missed stays: back the head yards and
 *   headsails, pay her off on the old tack, and wear instead.
 * Wear: up helm (spanker brailed up, mizzen shivered) → gybe as the wind crosses the stern →
 *   come to on the new tack.
 * A boat (a class marked `boat`: fore-and-aft sails, no yards) is tacked and worn more simply:
 * Tack: ready about → helm's a-lee (the fore sheet held, so the fore lug comes aback as she
 *   passes the wind and pushes her bow round; the main lug follows the wind across) → let draw
 *   (the fore sheet let go and hauled aft on the new side) → steady on the new tack.
 * Wear: up helm (both lugs kept drawing, their sheets eased as she bears away) → gybe → come
 *   to. The same phases as a ship's, and several times as fast.
 * She misses stays only when her swing toward the wind stops: with no way left she may still be
 * turning, and once her bow is through the wind the backed fore lug takes her round, often on a
 * short stern-board. Having missed, she pays off and wears, as a ship does.
 * Heave to: haul up the courses, back the main topsail, spanker hauled flat; full and by while
 *   her way comes off, then helm a-lee. Hove to, the head yards are trimmed to hold her about
 *   close-hauled (5–6 points off) and the main yards to hold her still (keepHerQuiet).
 */
import { norm180, toDeg } from "../core/angles.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { handlingModifiers } from "../sailing/modifiers.ts";
import type { Env } from "../sailing/step.ts";
import { isSet, resolvePreset } from "../ship/ship.ts";
import type { ShipClass, ShipState, TrimMode, TrimGroupId } from "../ship/types.ts";
import type { CrewEvent, ManoeuvreKind } from "./events.ts";
import { setHelmOrder, type HelmState } from "./helmsman.ts";
import { COURSE_CLEW_UP, SPILL } from "./sail-handling.ts";

export interface ManoeuvreState {
  kind: ManoeuvreKind;
  phase: string;
  /** +1: began with the wind on the starboard side; −1: on the larboard side. */
  side: 1 | -1;
  /** Signed true-wind angle to settle on at the end. */
  targetTwa: number;
  /** Seconds in the current phase. */
  phaseT: number;
  /** Seconds the ship has failed to turn toward the wind (missed-stays watch). */
  stalledFor: number;
  /** Her speed through the water when the manoeuvre began (m/s). */
  startSpeed: number;
  /** Seconds she has lain steady on her new course without gathering more way. */
  settledFor: number;
  /** Her speed when that began (m/s). */
  plateauU: number;
  /** The opening call has been made. */
  opened: boolean;
  done: boolean;
  /** She is a boat: tacked and worn as a boat is. Left out for a ship. */
  boat?: boolean;
  /** A boat's tack: the furthest the wind has drawn round her bow since the helm went a-lee (degrees). */
  furthest?: number;
}

const READY_ABOUT = 30; // s for an average crew to reach stations for stays
const HELM_ALEE = 25; // degrees of rudder
const MAINSAIL_HAUL_AT = 15; // apparent wind this close to the bow (degrees, still on the old side)
const LET_GO_AT = 20; // apparent wind this far round on the new side
const STALL_RATE = 0.1; // deg/s: turning toward the wind slower than this counts as stalled
const STALL_GRACE = 20; // s into helm's a-lee before the watch starts
const STALL_LIMIT = 12; // s stalled = missed stays
const LOST_WAY = 0.15; // m/s (about ¼ knot): no way left on her
const IN_IRONS_AWA = 5; // degrees: still this far short of the wind when her way is gone
const WEAR_RATE = 2; // deg/s turn while wearing
const SETTLED_TWA = 10; // degrees from the target
const SETTLED_RATE = 0.5; // deg/s
const SETTLED_HOLD = 60; // s steady on the new course and no longer gathering way: round
const PLATEAU_GAIN = 0.05; // m/s: more than this and she is still gathering way
const SETTLED_SPEED_FRACTION = 0.4; // she has gathered way again: this fraction of her speed before
// A boat's figures: her hands are at their stations, she turns in her own length, and with
// under two tons of her she carries her way through the wind for only a few seconds.
const BOAT_READY_ABOUT = 5; // s
const BOAT_HELM_ALEE = 30; // degrees of rudder
const BOAT_LET_DRAW_AT = 25; // apparent wind this far round on the new side: let the fore lug draw
const BOAT_STALL_GAIN = 1; // degrees: the wind this much further round her bow is a gain
const BOAT_STALL_LIMIT = 10; // s with no gain = missed stays
const BOAT_WEAR_RATE = 8; // deg/s turn while wearing
const BOAT_SETTLED_HOLD = 15; // s steady on the new course and gathering no more way: round
const HEAVE_TO_HELM = 10; // degrees of rudder a-lee when hove to
const HOVE_TO_SPEED = 1; // m/s
const CLEW_UP_COURSES = COURSE_CLEW_UP; // s: the deck job sail handling uses, spill included
/** The sails hauled up to heave to. */
export const COURSES = ["fore-course", "main-course"];
const HEAD_YARD_GAIN = 1.5; // degrees of fore brace per second, per degree she lies off her mark
const HEAD_YARD_DAMP = 12; // degrees of fore brace per second, per deg/s she is turning
const HEAD_YARD_FULL = 40; // degrees: the fullest the head yards are trimmed hove to, from shivering
const MAIN_YARD_GAIN = 6; // degrees of main brace per second, per m/s of way ahead or astern
const MAIN_YARD_ABACK = 70; // degrees: the furthest the main yards are braced aback, from shivering
const SPANKER_FLAT = 12; // degrees: spanker sheeted hard in (the rig's limit clamps it)

function trim(ship: ShipState, groups: TrimGroupId[], mode: TrimMode): void {
  for (const g of groups) ship.trim[g].mode = mode;
}

const ALL: TrimGroupId[] = ["fore", "main", "mizzen", "head", "stay", "spanker"];

function sideOf(ship: ShipState, env: Env): 1 | -1 {
  return norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
}

function begin(kind: ManoeuvreKind, phase: string, ship: ShipState, env: Env, targetAbs: number, boat = false): ManoeuvreState {
  const side = sideOf(ship, env);
  const targetTwa = kind === "heave-to" ? side * targetAbs : -side * targetAbs;
  return {
    kind, phase, side, targetTwa, phaseT: 0, stalledFor: 0, startSpeed: Math.max(0, ship.u), settledFor: 0, plateauU: 0, opened: false, done: false,
    ...(boat ? { boat: true } : {}),
  };
}

/** Begin a tack. `boat`: she is a boat (her class's `boat`), tacked as a boat is. */
export function startTack(ship: ShipState, env: Env, closeHauledTwa: number, boat = false): ManoeuvreState {
  return begin("tack", "ready about", ship, env, closeHauledTwa, boat);
}

/** Begin wearing. `boat`: she is a boat, worn as a boat is. */
export function startWear(ship: ShipState, env: Env, closeHauledTwa: number, boat = false): ManoeuvreState {
  return begin("wear", "up helm", ship, env, closeHauledTwa, boat);
}

const BACKED_CARRY = 35; // s: at her speed when the main topsail is backed, the way she still carries

/**
 * How far ahead she will lie when hove to, given now: she runs on at her speed while the courses
 * are clewed up, and her way comes off slowly once the main topsail is backed. The master heaves
 * to this far short of where he wants her to stop.
 */
export function heaveToCarry(ship: ShipState): number {
  return Math.max(0, ship.u) * (CLEW_UP_COURSES / handlingModifiers(ship.crew).handling + BACKED_CARRY);
}

export function startHeaveTo(ship: ShipState, env: Env, closeHauledTwa: number): ManoeuvreState {
  return begin("heave-to", "haul up the courses", ship, env, closeHauledTwa);
}

export function stepManoeuvre(m: ManoeuvreState, ship: ShipState, helm: HelmState, env: Env, dt: number): CrewEvent[] {
  const events: CrewEvent[] = [];
  // Done, a manoeuvre is over; but hove to, the crew go on tending the head yards until she fills.
  if (m.done && m.phase !== "hove to") return events;
  const to = (phase: string) => {
    m.phase = phase;
    m.phaseT = 0;
    events.push({ type: "ManoeuvrePhase", kind: m.kind, phase });
    enter(m, ship, helm);
  };
  if (!m.opened) {
    m.opened = true;
    events.push({ type: "ManoeuvrePhase", kind: m.kind, phase: m.phase });
    enter(m, ship, helm);
  }
  m.phaseT += dt;

  const awa = apparentWind(ship, env.wind, env.current).awa;
  const twa = norm180(env.wind.dir - ship.heading);
  const s = m.side;
  const towardWind = toDeg(ship.r) * s; // + when turning into the wind
  const settled = Math.abs(norm180(twa - m.targetTwa)) < SETTLED_TWA && Math.abs(toDeg(ship.r)) < SETTLED_RATE;
  // Light airs and a swell: she may never regain the way she had. Steady on her course and no
  // longer gathering way, she is as round as she will be.
  if (!settled || ship.u > m.plateauU + PLATEAU_GAIN) {
    m.settledFor = 0;
    m.plateauU = ship.u;
  } else m.settledFor += dt;

  const boat = m.boat === true;
  /** The phase that ends a tack: her sails trimmed for the new tack. */
  const filling = boat ? "let draw" : "let go and haul";
  switch (m.phase) {
    case "ready about":
      if (m.phaseT >= (boat ? BOAT_READY_ABOUT : READY_ABOUT) / handlingModifiers(ship.crew).handling) to("helm's a-lee");
      break;
    case "helm's a-lee":
    case "mainsail haul": {
      if (boat) {
        if (awa * s < -BOAT_LET_DRAW_AT) to(filling);
        else {
          // She has missed stays when she stops gaining on the wind: the wind no further round
          // her bow than it has already been, for some seconds. Her way does not count. A boat
          // with none left may still be swinging, and once her bow is through the wind the
          // backed fore lug takes her round. Nor does her rate of turn at any one moment: lying
          // in irons she yaws to and fro and gains nothing.
          const round = -awa * s; // grows as the wind draws ahead and across her bow
          if (m.furthest === undefined || round > m.furthest + BOAT_STALL_GAIN) {
            m.furthest = round;
            m.stalledFor = 0;
          } else m.stalledFor += dt;
          if (m.stalledFor >= BOAT_STALL_LIMIT) {
            events.push({ type: "MissedStays" });
            to("pay off");
          }
        }
        break;
      }
      if (m.phase === "helm's a-lee" && awa * s < MAINSAIL_HAUL_AT) to("mainsail haul");
      else if (awa * s < -LET_GO_AT) to("let go and haul");
      else if (awa * s > 0 && (m.phase === "mainsail haul" || m.phaseT > STALL_GRACE)) {
        m.stalledFor = towardWind < STALL_RATE ? m.stalledFor + dt : 0;
        // She has lost her way before the wind came ahead (in irons), or stopped turning.
        const lostWay = ship.u < LOST_WAY && awa * s > IN_IRONS_AWA;
        if (m.stalledFor >= STALL_LIMIT || lostWay) {
          events.push({ type: "MissedStays" });
          to("pay off");
        }
      }
      break;
    }
    case "let go and haul":
    case "let draw":
      if (settled && (ship.u > Math.min(1, SETTLED_SPEED_FRACTION * m.startSpeed) || m.settledFor >= (boat ? BOAT_SETTLED_HOLD : SETTLED_HOLD))) finish(m, events);
      break;
    case "pay off":
      // She has fallen round onto the new tack after all: trim for it as in a tack.
      if (twa * s < -LET_GO_AT) to(filling);
      // Fallen off far enough on the old tack: wear round instead.
      else if (twa * s > Math.abs(m.targetTwa) + 10) {
        m.kind = "wear";
        to("up helm");
      }
      break;
    case "up helm":
      if (Math.abs(awa) > 160) to("gybe");
      break;
    case "gybe":
      if (twa * s < 0 && Math.abs(twa) < 150) to("come to");
      break;
    case "come to":
      if (settled) finish(m, events);
      break;
    case "haul up the courses":
      if (m.phaseT >= SPILL / handlingModifiers(ship.crew).handling) {
        for (const id of COURSES) if (ship.sails[id]?.stage === "set") ship.sails[id]!.stage = "flying"; // spilled
      }
      if (m.phaseT >= CLEW_UP_COURSES / handlingModifiers(ship.crew).handling) {
        for (const id of COURSES) if (ship.sails[id]?.stage === "flying") ship.sails[id]!.stage = "gear"; // hauled up, not stowed
        to("back the main topsail");
      }
      break;
    case "back the main topsail":
      if (ship.u < HOVE_TO_SPEED && helm.order.kind !== "rudder") setHelmOrder(helm, { kind: "rudder", angle: s * HEAVE_TO_HELM });
      keepHerQuiet(ship, m, twa, awa, dt);
      if (Math.abs(ship.u) < HOVE_TO_SPEED && m.phaseT > 20) {
        m.phase = "hove to";
        m.done = true;
        events.push({ type: "ManoeuvreCompleted", kind: m.kind });
      }
      break;
    case "hove to":
      keepHerQuiet(ship, m, twa, awa, dt);
      break;
  }
  return events;
}

/**
 * Hove to: the main topsail aback holds her nearly still, and the head yards keep her lying as
 * close to the wind as she would sail. She comes up too far: fill the fore topsail, and its push
 * on the bow pays her head off. She falls off: shiver it, and the spanker brings her head up.
 * The yards stay between shivering and full: braced on past shivering the fore topsail comes
 * aback, and with the main topsail aback too that pays her off until the wind is on her quarter.
 */
function keepHerQuiet(ship: ShipState, m: ManoeuvreState, twa: number, awa: number, dt: number): void {
  const s = m.side;
  const off = s * twa - Math.abs(m.targetTwa); // + when she lies further off the wind than her mark
  const fallingOff = -toDeg(ship.r) * s; // deg/s, + when her head is going away from the wind
  // The yard line along the apparent wind (no angle of attack): on the 0..180 scale, the wind's
  // own angle on the starboard side, and that angle plus 180 on the larboard side.
  const shiver = s > 0 ? awa : awa + 180;
  const [lo, hi] = s > 0 ? [shiver - HEAD_YARD_FULL, shiver] : [shiver, shiver + HEAD_YARD_FULL];
  ship.trim.fore.mode = "hold";
  const rate = s * (HEAD_YARD_GAIN * off + HEAD_YARD_DAMP * fallingOff);
  ship.trim.fore.brace = Math.min(hi, Math.max(lo, ship.trim.fore.brace + rate * dt));
  // The main yards hold her still: forging ahead, brace them further aback; gathering sternway,
  // ease them toward shivering. (The rig's stops clamp them as the yards are braced.)
  const [mlo, mhi] = s > 0 ? [shiver, shiver + MAIN_YARD_ABACK] : [shiver - MAIN_YARD_ABACK, shiver];
  ship.trim.main.mode = "hold";
  ship.trim.main.brace = Math.min(mhi, Math.max(mlo, ship.trim.main.brace + s * MAIN_YARD_GAIN * ship.u * dt));
}

/**
 * Hove to, whether a sail plan means getting under way. Leaving the courses aside (heaving to
 * hauls them up), a plan that sets a sail she does not carry or shakes out a reef is making sail,
 * and so is one whose only change is to set the courses again. A plan that only takes in sail or
 * reefs is the work done hove to, as when she heaves to to reef topsails.
 */
export function makingSail(ship: ShipState, cls: ShipClass, preset: string): boolean {
  const plan = resolvePreset(cls, preset);
  let adds = false, takesIn = false;
  for (const spec of cls.sails) {
    const now = ship.sails[spec.id]!, want = plan[spec.id]!;
    if (now.lost || COURSES.includes(spec.id)) continue;
    const set = isSet(now);
    if (want.set && (!set || want.reef < now.reef)) adds = true;
    if (set && (!want.set || want.reef > now.reef)) takesIn = true;
  }
  return adds || (!takesIn && COURSES.some((id) => plan[id]?.set));
}

function finish(m: ManoeuvreState, events: CrewEvent[]): void {
  m.done = true;
  events.push({ type: "ManoeuvreCompleted", kind: m.kind });
}

/** What the crew does on entering a phase. */
function enter(m: ManoeuvreState, ship: ShipState, helm: HelmState): void {
  const s = m.side;
  switch (m.phase) {
    case "ready about":
      break;
    case "helm's a-lee":
      if (m.boat) {
        // The fore sheet is held: as she passes the wind the fore lug comes aback and pushes
        // her bow round. The main lug is left to follow the wind across.
        setHelmOrder(helm, { kind: "rudder", angle: s * BOAT_HELM_ALEE });
        trim(ship, ["head"], "hold");
        break;
      }
      setHelmOrder(helm, { kind: "rudder", angle: s * HELM_ALEE });
      trim(ship, ["head"], "luff");
      break;
    case "mainsail haul":
      trim(ship, ["main", "mizzen", "stay", "spanker"], "auto");
      trim(ship, ["fore"], "hold");
      break;
    case "let go and haul":
    case "let draw":
      trim(ship, ALL, "auto");
      setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
      break;
    case "pay off":
      trim(ship, ["fore", "head"], "aback");
      trim(ship, ["main", "stay"], "auto");
      trim(ship, ["spanker", "mizzen"], "luff"); // spill the after sails so her head pays off
      // Steer to put the wind well on the old side again (the helmsman shifts the helm if she
      // goes astern).
      setHelmOrder(helm, { kind: "wind", twa: s * (Math.abs(m.targetTwa) + 25) });
      break;
    case "up helm":
      trim(ship, ALL, "auto");
      // A ship spills her after sails so that her head pays off. A boat's rudder turns her
      // without that, and her main lug goes on driving her through the turn.
      if (!m.boat) trim(ship, ["spanker", "mizzen"], "luff");
      setHelmOrder(helm, { kind: "turn", rate: -s * (m.boat ? BOAT_WEAR_RATE : WEAR_RATE) });
      break;
    case "gybe":
      trim(ship, ALL, "auto");
      break;
    case "come to":
      setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
      break;
    case "haul up the courses":
      break;
    case "back the main topsail":
      trim(ship, ALL, "auto");
      trim(ship, ["main"], "aback");
      trim(ship, ["stay"], "luff");
      // Spanker hauled flat aft to keep her head up.
      ship.trim.spanker.mode = "hold";
      ship.trim.spanker.brace = s * SPANKER_FLAT;
      // Full and by while her way comes off; the helm goes a-lee once she has almost none (below).
      setHelmOrder(helm, { kind: "wind", twa: m.targetTwa });
      break;
  }
}
