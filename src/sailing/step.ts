/**
 * One fixed step of the sailing model for one ship: a rigid body in the horizontal plane with
 * three degrees of freedom (surge u, sway v, yaw r). See docs/design/milestone-1-a-ship-that-sails.md.
 */
import * as Maths from "../core/maths.ts";
import { pitchDriveLoss } from "./pitch.ts";
import { norm360, toDeg, toRad } from "../core/angles.ts";
import type { Rng } from "../core/rng.ts";
import { G, knots, RHO_AIR, RHO_SEA, toKnots } from "../core/units.ts";
import { addedResistanceFactor, seaYawSpectrum, type Current } from "../sea/effects.ts";
import { effectiveSailArea, planSailArea } from "../ship/ship.ts";
import type { SailKind, SailSpec, SailState, ShipClass, ShipState, TrimGroupId } from "../ship/types.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { STORM_HAZARD } from "../ship/storm.ts";
import { apparentIn, groundVelocity, windFrame } from "./apparent.ts";
import { CN_RATING, sectionStressOf, strengthLeft } from "./rig-loads.ts";
import { FLOGGING_LOAD, floggingLimit, floggingLoadShare, floggingOf, floggingRate, holedStrength, pressureRate, type CanvasStrain } from "./canvas.ts";
import { handlingModifiers } from "./modifiers.ts";
import { abackBrace, bestBrace, braceSide, clampBrace, cn, easedBrace, GROUP_KIND, LIFTED_DEG, liftBrace, sailNormal, WING_TURN, wingBrace } from "./trim.ts";

export interface Env {
  wind: { dir: number; speed: number };
  waveHeight: number;
  current: Current;
}

export interface Telemetry {
  speedKn: number; // through the water, + ahead
  sogKn: number;
  cogDeg: number;
  leewayDeg: number; // + = drifting to leeward
  heelDeg: number;
  awa: number;
  aws: number;
  twa: number;
  tws: number;
  yawRateDegS: number;
  drive: number; // N
  /** Drive (N) of the canvas drawing, leaving out canvas shivering, flogging or coming in: below zero, she is aback. */
  drawingDrive: number;
  side: number; // N
  sectionStress: Record<string, number>;
  /** The square sails aback, pressing their masts from ahead (by sail id); absent when none is. */
  aback?: Record<string, boolean>;
  /** Forces (N) and yaw moments (N·m) in body axes by source, and their total. */
  forces: Record<ForceSource | "total", Force>;
  /** Each set sail's force in body axes (N). */
  sailForces: Record<string, { x: number; y: number }>;
  /** Each sail out of its furl, whole: how near its canvas is to splitting (sailing/canvas.ts). */
  canvas: Record<string, CanvasStrain>;
}

/** Body axes: x forward, y to starboard; n is the yaw moment, + turning her to starboard. */
export interface Force { x: number; y: number; n: number }
export type ForceSource = "sails" | "windage" | "resistance" | "hullLift" | "crossflow" | "inducedDrag" | "rudder" | "yawDamping";

const PARASITE_CD = 0.05;
const FLOGGING_CD = 0.15;
// Canvas out but not set (docs/design/working-the-sails.md): drag along the wind on a share of
// the sail's area. In its gear it is gathered close under the yard; split, rags blow from it.
const GEAR_CD = 0.05, GEAR_SHARE = 0.25;
const SPLIT_CD = 0.05, SPLIT_SHARE = 0.5;

/** Drag area (m² × Cd) of canvas that is out but not set: in its gear, let fly, or split. */
function looseCanvas(spec: SailSpec, st: SailState): number {
  if (st.lost || st.stage === "furled") return 0;
  if (st.split) return spec.area * SPLIT_SHARE * SPLIT_CD;
  if (st.stage === "gear") return spec.area * GEAR_SHARE * GEAR_CD;
  if (st.stage === "flying") return spec.area * FLOGGING_CD;
  return 0;
}
const HEEL_TAU = 4; // s
const SEA_YAW_AMP_PERIODS = 4; // the sea's yaw amplitude changes over a few wave periods
// Going astern the hull resists more than going ahead, and the more the faster she goes: a bluff
// stern and the rudder go first. Twice as much with bare sternway, 4 times at one knot, 10 at
// two and 20 at three, so that no sail she could carry aback sends her astern at much over
// three knots, and under half her speed close-hauled (laying-aback.md, L7; the user, 2026-12-08).
const STERN_RESISTANCE = 2;
const STERN_KNEE = knots(1); // m/s
const BLANKETING = 1.0; // fraction of a sail's drive lost when fully in the lee of the sails abaft it
export const YAW_DAMPING_SPEED_FLOOR = 0.3; // m/s: the hull still resists turning at rest

/**
 * The rudder's lift, as an angle's worth (rad): the angle itself up to 35 degrees, falling away past 35 as it
 * stalls (docs/design/rudder-and-pitch.md; an ESTIMATE shaped to a plate's stall).
 */
const STALL = 35;
export function rudderLift(deg: number): number {
  const a = Math.abs(deg);
  const lift = toRad(Math.min(a, STALL)) - 2 * toRad(Math.max(0, a - STALL));
  return Math.sign(deg) * Math.max(0, lift);
}

/**
 * The rudder's drag along her (N, always against her way). The lift is the turning moment over the arm, half her
 * waterline length. Below its stall the rudder is a foil, and its drag is the induced drag of its lift: the lift
 * times C_L / (π·AR), which for a lift slope of about 2π·AR/(AR+2) is about INDUCED × δ (radians) times the lift. Stalled, past 35 degrees, it is a plate in the
 * stream, the force square to it: the lift times tan δ. (The hull's own resistance holds the rudder's drag at
 * the helm amidships.)
 */
export function rudderDrag(cls: ShipClass, u: number, deg: number): number {
  if (deg === 0 || u === 0) return 0;
  const a = Math.abs(deg);
  const lift = (cls.rudder.coeff * u * u * Math.abs(rudderLift(deg))) / (cls.hull.lwl / 2);
  return lift * (a <= STALL ? INDUCED * toRad(a) : Maths.tan(toRad(Math.min(a, 60))));
}
/** The rudder's induced drag over its lift, for each radian of helm: 2/(AR+2), AR about 6 for a narrow, deep rudder (5.5 by 1.5 m) with the hull above it as an end plate (an ESTIMATE). */
const INDUCED = 0.25;


export function stepShip(ship: ShipState, cls: ShipClass, env: Env, dt: number, rng: Rng): Telemetry {
  const { hull, rudder } = cls;
  const mods = handlingModifiers(ship.crew);
  const rig = mods.squareLimitDelta === 0 && mods.efficiency === 1
    ? cls.rig
    : { ...cls.rig, squareLimit: cls.rig.squareLimit + mods.squareLimitDelta, efficiency: cls.rig.efficiency * mods.efficiency };

  // Helm: the rudder follows the order at a finite rate.
  const cmd = Math.max(-rudder.maxAngle, Math.min(rudder.maxAngle, ship.rudderCmd));
  const maxMove = rudder.rate * (ship.steering ?? 1) * dt;
  ship.rudder += Math.max(-maxMove, Math.min(maxMove, cmd - ship.rudder));

  // Bracing and sheeting toward the trim each group's mode calls for.
  // Her motion and the wind's direction are the same at every height: worked once, and each sail's apparent wind
  // read from them (T173 part 5). Nothing below changes her heading or her way until the step is integrated.
  const frame = windFrame(ship, env.wind, env.current);
  const ref = apparentIn(frame);
  const handling = mods.handling;
  const leadCos = Maths.cos(toRad(mods.forceLead)), leadSin = Maths.sin(toRad(mods.forceLead));
  const lifted = {} as Record<TrimGroupId, boolean>;
  const bests: Record<string, number> = {};
  for (const g of TRIM_GROUPS) {
    const kind = GROUP_KIND[g];
    const t = ship.trim[g];
    let target = t.brace;
    if (t.mode === "auto" || t.mode === "eased") {
      // Running, a goose-winged group is set out on the side away from the other (T51): only with the other's sail
      // set, and not while she turns, as in wearing.
      const gw = rig.gooseWing;
      const wing = gw?.group === g && Math.abs(toDeg(ship.r)) < WING_TURN && cls.sails.some((s) => s.trim === gw.of && effectiveSailArea(s, ship.sails[s.id]!) > 0)
        ? wingBrace(rig, ref.awa, t.brace, ship.trim[gw.of].brace) : null;
      // The search is the same for every group of a kind on the same side: made once a step for each.
      const key = `${kind}${braceSide(rig, kind, ref.awa, t.brace)}`;
      const best = wing ?? (bests[key] ??= bestBrace(rig, kind, ref.awa, t.brace));
      target = best + Math.sign(ref.awa || 1) * mods.trimError;
      if (t.mode === "eased") target = easedBrace(rig, kind, ref.awa, target, t.ease ?? 0);
    }
    else if (t.mode === "aback") target = abackBrace(rig, kind, ref.awa);
    // Shivering: the yard braced to the wind until the sail lifts (keeping-station.md, K1).
    else if (t.mode === "luff") target = liftBrace(rig, kind, ref.awa, t.brace);
    if (t.mode === "amidships") target = 0; // a boom on the centreline, inside the headsails' limit
    else target = clampBrace(rig, kind, target);
    const rate = ship.fouled?.[g] ? 0 : (kind === "square" ? rig.braceRate : rig.sheetRate) * handling * dt;
    t.brace += Math.max(-rate, Math.min(rate, target - t.brace));
    // Square yards cannot pass their stops (fore-and-aft sheets cross the gap between tacks).
    if (kind === "square") t.brace = clampBrace(rig, kind, t.brace);
    // Square yards are braced round in time; a fore-and-aft sail's sheet is let go, and it lifts at once.
    lifted[g] = t.mode === "luff" && (kind !== "square" || Math.abs(t.brace - target) <= LIFTED_DEG);
  }

  // Sail forces.
  // Each sail's force (N) and whether it is aback, by its place in the class's list: what the spars' stress is reckoned from.
  const sailForce = new Float64Array(cls.sails.length), abackAt = new Uint8Array(cls.sails.length);
  const sailForces: Record<string, { x: number; y: number }> = {};
  const aback: Record<string, boolean> = {};
  let anyAback = false;
  const canvas: Record<string, CanvasStrain> = {};
  let X = 0, Y = 0, N = 0, heelMoment = 0, drawingDrive = 0;
  const cosHeel = Maths.cos(toRad(ship.heel));
  // Each sail's canvas spread, reckoned once: for its own force, and for the area set on each mast (the blanketing).
  // That is kept in two layers. Studding sails stand outboard of the yardarms: the plain sail neither takes their
  // wind nor has its own taken by them, but the main's studding sails, on longer yards, reach out behind the fore's
  // and take theirs.
  const count = cls.sails.length, heights = windHeights(cls);
  const areas: number[] = new Array(count);
  const masts: Record<string, number> = { bowsprit: 0, fore: 0, main: 0, mizzen: 0 };
  const studdingMasts: Record<string, number> = { bowsprit: 0, fore: 0, main: 0, mizzen: 0 };
  for (let i = 0; i < count; i++) {
    const spec = cls.sails[i]!;
    const a = areas[i] = effectiveSailArea(spec, ship.sails[spec.id]!);
    if (spec.studding) studdingMasts[spec.mast]! += a; else masts[spec.mast]! += a;
  }
  for (let i = 0; i < count; i++) {
    const spec = cls.sails[i]!;
    const st = ship.sails[spec.id]!;
    let area = areas[i]!;
    const loose = area > 0 ? 0 : looseCanvas(spec, st);
    if (area <= 0 && loose <= 0) continue;
    const aw = apparentIn(frame, heights[i]!);
    if (spec.studding && loose <= 0) area *= studdingDraw(aw.awa);
    if (area <= 0 && loose <= 0) continue;
    const q = 0.5 * RHO_AIR * aw.aws * aw.aws;
    const trim = ship.trim[spec.trim];
    const table = spec.kind === "square" ? rig.cnSquare : rig.cnForeAft;
    // Goose-winged, out on the side away from the sails abaft it, it is not in their lee (T51).
    const winged = rig.gooseWing?.group === spec.trim && Math.sign(trim.brace) === -Math.sign(ship.trim[rig.gooseWing.of].brace);
    const blanket = winged ? 1 : blanketFactor(spec.mast, aw.awa, spec.studding ? studdingMasts : masts);
    const flowX = aw.aws > 1e-9 ? aw.bodyX / aw.aws : 0;
    const flowY = aw.aws > 1e-9 ? aw.bodyY / aw.aws : 0;
    let fx: number, fy: number;
    if (loose > 0) {
      fx = q * loose * flowX;
      fy = q * loose * flowY;
    } else if (lifted[spec.trim]) {
      const d = q * area * FLOGGING_CD;
      fx = d * flowX;
      fy = d * flowY;
    } else {
      const n = sailNormal(trim.brace);
      const fn = q * area * cn(table, aw.awa - trim.brace) * rig.efficiency * blanket * cosHeel;
      const d = q * area * PARASITE_CD;
      // Lean the normal force forward by the crew's lead angle (magnitude unchanged).
      const nx = n.x * leadCos + Math.abs(n.y) * leadSin;
      const ny = Math.sign(n.y) * (Math.abs(n.y) * leadCos - n.x * leadSin);
      fx = fn * nx + d * flowX;
      fy = fn * ny + d * flowY;
      // A square sail whose own force is sternward is aback: it presses its mast from ahead.
      // Aback, and not merely caught aback in stays: it presses the mast from ahead, where the mast is weaker.
      if (spec.kind === "square" && fn * nx < 0 && !ship.inStays) { aback[spec.id] = true; abackAt[i] = 1; anyAback = true; }
    }
    X += fx;
    Y += fy;
    if (loose <= 0 && !lifted[spec.trim]) drawingDrive += fx;
    N += (spec.ceX + (spec.reefCeX?.[ship.sails[spec.id]!.reef] ?? 0)) * fy;
    heelMoment += fy * (spec.ceZ + hull.draught / 2);
    sailForce[i] = Maths.hypot(fx, fy);
    sailForces[spec.id] = { x: fx, y: fy };
    // Canvas flogging: near its limit it may split, and above it, it jerks at its spar.
    const how = floggingOf(st, lifted[spec.trim] ? "luff" : "auto");
    if (how) {
      const ratio = toKnots(aw.aws) / floggingLimit(spec, cls, how, ship.crew);
      // Holed canvas splits at less wind (T105 item 4): the wind's force goes as its square.
      const weak = ratio / Math.sqrt(holedStrength(st.holes ?? 0));
      canvas[spec.id] = { flogging: how, ratio: weak, rate: floggingRate(weak) * (st.storm ? STORM_HAZARD : 1) };
      const full = q * planSailArea(spec, { set: true, reef: st.reef }) * CN_RATING * rig.efficiency;
      sailForce[i] = sailForce[i]! + FLOGGING_LOAD * full * floggingLoadShare(ratio);
    }
  }
  // Pitching in a head sea shakes the wind out of her sails: part of their drive is lost (the user, 2026-12-11).
  if (X > 0) X *= 1 - pitchDriveLoss(cls, ship, env);
  const sails: Force = { x: X, y: Y, n: N };
  const windage: Force = { x: 0, y: 0, n: 0 };
  // Windage of hull, spars and rigging: drag along the apparent wind.
  {
    const aw = apparentIn(frame, Maths.pow(rig.windageHeight / 10, 1 / 7));
    if (aw.aws > 1e-9) {
      const d = 0.5 * RHO_AIR * aw.aws * rig.windageArea;
      X += d * aw.bodyX;
      Y += d * aw.bodyY;
      windage.x = d * aw.bodyX;
      windage.y = d * aw.bodyY;
      heelMoment += d * aw.bodyY * (rig.windageHeight + hull.draught / 2);
    }
  }
  const drive = X, side = Y;

  // Hull resistance (surge), lateral resistance (sway) and the moments they make.
  const u = ship.u, v = ship.v;
  const fn = Math.abs(u) / Math.sqrt(G * hull.lwl);
  const headSea = 0.3 + 0.7 * Math.max(0, Maths.cos(toRad(ref.twa)));
  const heelRad = toRad(ship.heel);
  // Water in her hold (real damage) adds to her weight, and she floats deeper: more hull in the water.
  const water = ship.water ?? 0;
  const m = hull.displacement + water;
  const deeper = water ? Maths.pow(m / hull.displacement, 2 / 3) : 1;
  const mx = m * (1 + hull.addedMassSurge);
  const my = m * (1 + hull.addedMassSway);
  const resistance = toRest(
    hull.resistanceCoeff * deeper * u * u *
    (1 + hull.waveCoeff * Math.max(0, fn - 0.25) ** 2) *
    (1 + (hull.foulFactor - 1) * ship.fouling) *
    addedResistanceFactor(env.waveHeight, hull.lwl, headSea, hull.seawayCoeff) *
    (1 + 1.5 * Maths.sin(heelRad) ** 2) *
    (u < 0 ? STERN_RESISTANCE * (1 + (u / STERN_KNEE) ** 2) : 1),
    mx, u, dt);
  X -= Math.sign(u) * resistance;
  const resist: Force = { x: -Math.sign(u) * resistance, y: 0, n: 0 };
  // The hull as a (very) low-aspect wing: lift ≈ k·u·v at small leeway, falling away to nothing
  // when the hull moves broadside (where cross-flow drag takes over).
  const flow2 = u * u + v * v;
  const beta = Maths.atan2(v, Math.abs(u) + 1e-9);
  const yLift = -hull.lateralCoeff * flow2 * hullLiftShape(beta);
  const yCross = -Math.sign(v) * toRest(hull.crossflowCoeff * v * v, my, v, dt);
  Y += yLift + yCross;
  const crossflow: Force = { x: 0, y: yCross, n: 0 };
  // Lift acts well forward (toward whichever end leads); cross-flow drag acts amidships. So the
  // centre of lateral resistance moves aft as leeway grows and a drifting ship pays off.
  N += (u < 0 ? -hull.clrX : hull.clrX) * yLift;
  const hullLift: Force = { x: 0, y: yLift, n: (u < 0 ? -hull.clrX : hull.clrX) * yLift };
  // That lift acts square to the flow, which meets the hull at the leeway angle: induced drag.
  const induced: Force = { x: -Math.sign(u) * hull.inducedDrag * Math.abs(yLift) * Maths.sin(Math.min(Math.abs(beta), HULL_STALL)), y: 0, n: 0 };
  X += induced.x;
  // Things dragging over the side (the wreck of a fallen mast): each against the water's flow past
  // its point of her hull, and the moment that makes about her centre. Counted with her resistance.
  for (const d of ship.dragging ?? []) {
    const wx = u - ship.r * d.y, wy = d.keel ? 0 : v + ship.r * d.x, w = Maths.hypot(wx, wy);
    if (w < 1e-9) continue;
    const f = toRest(0.5 * RHO_SEA * d.cdA * w * w, Math.min(mx, my), w, dt);
    const fx = -f * wx / w, fy = -f * wy / w;
    X += fx; Y += fy; N += d.x * fy - d.y * fx;
    resist.x += fx; resist.y += fy; resist.n += d.x * fy - d.y * fx;
  }
  // The pulls from outside her (a tow line, a cable), each turned into her own frame, with its moment about her centre.
  if (ship.pulls?.length) {
    const h = toRad(ship.heading), sh = Maths.sin(h), ch = Maths.cos(h);
    for (const p of ship.pulls) {
      const fx = p.fx * sh + p.fy * ch, fy = p.fx * ch - p.fy * sh;
      X += fx; Y += fy; N += p.x * fy - p.y * fx;
    }
  }

  // Rudder, yaw damping, sea disturbance.
  const iz = m * hull.yawGyration ** 2;
  // The rudder turns her by its lift, and drags her back by it (the user, 2026-12-11: "charge for helm").
  const rudderForce: Force = { x: -Math.sign(u) * toRest(rudderDrag(cls, u, ship.rudder), mx, u, dt), y: 0, n: rudder.coeff * u * Math.abs(u) * rudderLift(ship.rudder) };
  X += rudderForce.x;
  const turn = Math.abs(ship.r);
  const damping: Force = {
    x: 0, y: 0,
    n: -Math.sign(ship.r) * toRest(rudder.yawDamping * (Math.abs(u) + YAW_DAMPING_SPEED_FLOOR) * turn + rudder.yawDampingQuad * turn * turn, iz, ship.r, dt),
  };
  N += rudderForce.n + damping.n;
  // Sea: her head is knocked about in an oscillation near the wave period, with an amplitude
  // that wanders slowly. Applied to the heading directly (a yaw rate added to her own), so it
  // swings her head without leaving her turning: the helmsman sees it and answers it.
  let seaYawRate = 0;
  {
    const { headingSd, period } = seaYawSpectrum(env.waveHeight);
    const w = (2 * Math.PI) / period;
    const meanAmp = Math.SQRT2 * toRad(headingSd) * w; // yaw-rate amplitude, rad/s
    const a = Maths.exp(-dt / (SEA_YAW_AMP_PERIODS * period));
    ship.seaYawAmp = Math.max(0, meanAmp + (ship.seaYawAmp - meanAmp) * a + 0.5 * meanAmp * Math.sqrt(1 - a * a) * rng.normal());
    ship.seaYawPhase = (ship.seaYawPhase + w * dt) % (2 * Math.PI);
    seaYawRate = ship.seaYawAmp * Maths.cos(ship.seaYawPhase);
  }

  // Integrate (semi-implicit Euler).
  const du = (X + my * v * ship.r) / mx;
  const dv = (Y - mx * u * ship.r) / my;
  const dr = N / iz;
  ship.u += du * dt;
  ship.v += dv * dt;
  ship.r += dr * dt;
  ship.heading = norm360(ship.heading + toDeg(ship.r + seaYawRate) * dt);
  const gv = groundVelocity(ship, env.current);
  ship.x += gv.east * dt;
  ship.y += gv.north * dt;

  // Heel: static balance of heeling and righting moments, with a short lag.
  const ratio = heelMoment / (m * G * hull.gm);
  const heelTarget = toDeg(Maths.asin(Math.max(-1, Math.min(1, ratio))));
  ship.heel += (heelTarget - ship.heel) * (1 - Maths.exp(-dt / HEEL_TAU));

  // Drawing canvas: rated at its spar section, it splits when the section is overpressed. The canvas
  // is judged against the spar whole: a wounded mast, or one with a stay cut, or one pressed from
  // ahead by a sail aback, is weaker; its sails are not.
  const left = strengthLeft(cls, ship);
  const stress = sectionStressOf(cls, sailForce, ship.sectionsLost, left, anyAback ? abackAt : undefined);
  const canvasStress = left || anyAback ? sectionStressOf(cls, sailForce, ship.sectionsLost) : stress;
  for (const spec of cls.sails) {
    const st = ship.sails[spec.id]!;
    if (canvas[spec.id] || st.lost || st.split || st.stage === "furled") continue;
    // Holed canvas is weaker than its spar (T105 item 4): it splits at less of the spar's stress.
    const ratio = (canvasStress[spec.section] ?? 0) / holedStrength(st.holes ?? 0);
    canvas[spec.id] = { flogging: null, ratio, rate: pressureRate(ratio) * (st.storm ? STORM_HAZARD : 1) };
  }

  const leeSign = ref.twa >= 0 ? -1 : 1; // wind from starboard: leeward is larboard (−y)
  return {
    speedKn: toKnots(ship.u),
    sogKn: toKnots(Maths.hypot(gv.east, gv.north)),
    cogDeg: norm360(toDeg(Maths.atan2(gv.east, gv.north))),
    leewayDeg: toDeg(Maths.atan2(leeSign * ship.v, Math.max(Math.abs(ship.u), 0.05))),
    heelDeg: ship.heel,
    awa: ref.awa,
    aws: ref.aws,
    twa: ref.twa,
    tws: ref.tws,
    yawRateDegS: toDeg(ship.r),
    drive,
    drawingDrive,
    side,
    sectionStress: stress,
    ...(anyAback ? { aback } : {}),
    forces: {
      sails, windage, resistance: resist, hullLift, crossflow, inducedDrag: induced,
      rudder: rudderForce, yawDamping: damping, total: { x: X, y: Y, n: N },
    },
    sailForces,
    canvas,
  };
}

/**
 * A drag held to the most that brings the motion it opposes to rest in one step: a force (N)
 * against a way through the water (m/s) with the mass moved, or a moment (N·m) against a rate of
 * turn (rad/s) with the moment of inertia. The step is explicit, so a drag that grows with the
 * square of the speed could otherwise throw a light hull astern within one step, and then grow
 * without limit. The frigate never comes near the limit: her games replay to the same hashes
 * with and without it (`./scripts/test.sh golden`).
 */
function toRest(drag: number, mass: number, speed: number, dt: number): number {
  return Math.min(drag, (mass * Math.abs(speed)) / dt);
}

const HULL_STALL = toRad(20); // leeway angle of peak hull lift
const HULL_LIFT_ZERO = toRad(40); // no lift left at this angle (broadside)

/** Hull lift vs leeway angle: sinβ·cosβ (≈ β) up to the stall, then falling to zero. */
function hullLiftShape(beta: number): number {
  const b = Math.abs(beta);
  const f = b <= HULL_STALL
    ? Maths.sin(b) * Maths.cos(b)
    : Maths.sin(HULL_STALL) * Maths.cos(HULL_STALL) * Math.max(0, (HULL_LIFT_ZERO - b) / (HULL_LIFT_ZERO - HULL_STALL));
  return Math.sign(beta) * f;
}

/**
 * The fraction of a studding-sail pair that draws at an apparent wind angle (deg, either sign).
 * Forward of the beam they cannot be carried; with the wind abeam or on the quarter only the
 * weather side draws, the lee one being becalmed by the plain sail; running, both draw.
 */
export function studdingDraw(awa: number): number {
  const a = Math.abs(awa);
  const ramp = (lo: number, hi: number) => Math.max(0, Math.min(1, (a - lo) / (hi - lo)));
  return 0.5 * ramp(75, 95) + 0.5 * ramp(125, 155);
}

const MAST_ORDER = ["bowsprit", "fore", "main", "mizzen"] as const;

/**
 * How much stronger the wind is at each sail's height than at ten metres (the seventh-root law), in the class's
 * order of sails. A class's figures do not change, so it is worked once for each class.
 */
function windHeights(cls: ShipClass): Float64Array {
  let out = heightsOf.get(cls);
  if (!out) heightsOf.set(cls, out = Float64Array.from(cls.sails, (spec) => Maths.pow(Math.max(spec.ceZ, 1) / 10, 1 / 7)));
  return out;
}
const heightsOf = new WeakMap<ShipClass, Float64Array>();

/** Running before the wind, sails on the after masts take the wind from those forward of them. */
function blanketFactor(mast: (typeof MAST_ORDER)[number], awa: number, areaByMast: Record<string, number>): number {
  const w = Math.max(0, Math.min(1, (Math.abs(awa) - 140) / 30));
  if (w === 0) return 1;
  const idx = MAST_ORDER.indexOf(mast);
  const aft = MAST_ORDER.slice(idx + 1).reduce((s, m2) => s + areaByMast[m2]!, 0);
  const own = areaByMast[mast]!;
  if (aft + own <= 0) return 1;
  return 1 - BLANKETING * w * (aft / (aft + own));
}
