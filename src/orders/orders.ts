/**
 * Issuing orders: the captain's intent becomes work for the sailing master and crew.
 * A helm or manoeuvre order replaces the one in force; a sail order runs alongside it.
 * "Belay" cancels the order in force and steadies her on her present heading.
 */
import * as Maths from "../core/maths.ts";
import { keepTurning } from "./moor.ts";
import { giveWayTogether, lieOnOars, lyingOnOars, setPace, turnsAtAnchor, turnSide, underSweeps } from "./sweeps.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { fireSignalGun } from "./signal-gun.ts";
import { orderRally } from "./remedies.ts";
import { sailEndsSlack } from "./disguise.ts";
import { orderSweeps, sweepsOut } from "./sweeps.ts";
import { orderedPlace, placeTarget } from "./level-orders.ts";
import { leeRoomPoint } from "./pilotage.ts";
import { wayLaid } from "./tide-set.ts";
import { CROSS_ASTERN, layAboard, boardAbaft, type AlongsideTask } from "../crew/alongside.ts";
import type { Hand } from "../core/marks.ts";
import type { SeaObject } from "../objects/objects.ts";
import { norm180, toDeg, toRad } from "../core/angles.ts";
import { KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { chooseCourse, inIrons, startUnderWay, UNDER_COMMAND } from "../crew/under-way.ts";
import type { ShipClass } from "../ship/types.ts";
import { bestUpwind, measurePolar } from "../trials/sea-trials.ts";
import { beatTo, endSpeed, HELM_AMIDSHIPS_KN, holdSpeed, makeSail, orderHelm, orderHelmRound, orderManoeuvre, tellSpeed, type Weatherliness } from "../crew/master.ts";
import { endStation, keepStation, type StationOrder } from "../crew/station.ts";
import { closeQuarter } from "./enemies.ts";
import { askAnew, release, type SpeedKeeper } from "../crew/speed-keeper.ts";
import { matchCourse } from "../crew/match-course.ts";
import { trackedVessel, weatherSide } from "./tracked.ts";
import { recommendSail, stationLimits } from "./judgement.ts";
import { followRoute, type RouteLeg } from "../crew/pilot.ts";
import { NoWater, shoalRoute } from "./shoal-route.ts";
import { chaseLeg, fromHer, quarryOf } from "./chase.ts";
import { orderRepair } from "./repairs.ts";
import { boardingQuarry, hailToSteady, struckVessel } from "./board-prize.ts";
import { openEnemy } from "./laying-on.ts";
import { COURSES, makingSail, type ManoeuvreState } from "../crew/manoeuvres.ts";
import { easySail, effectiveSailArea, isSet, isSpilled } from "../ship/ship.ts";
/** Standing off a danger, he makes sail when the plan she will bear spreads this much more than she has. */
const STAND_OFF_MORE = 1.1;
import { leaveSails, orderSailWork, sailsInHand } from "../crew/sail-handling.ts";
import { roundingRay } from "../core/marks.ts";
import { legRay } from "../exercise/course.ts";
import { routeFor, stationLeg } from "../exercise/exercise.ts";
import { CABLE } from "../core/units.ts";
import { TRIM_GROUPS } from "../ship/types.ts";
import { repelBoarders } from "./repel.ts";
import { helmOrdered } from "./course-again.ts";
import { envOf, isOurs, ours, type Vessel, type World } from "./world.ts";
import { startCarrying } from "./officers.ts";
import { planNamed, sailsOrdered } from "./sails-kept.ts";
import { beatRetreat, beatToQuarters } from "./quarters.ts";
import { back, shiver, type BackGroup } from "./deck.ts";
import { noTimeToShorten } from "./reckoning.ts";
import { ceaseFiring, fireAsTheyBear, fireBroadside, fireByBroadside, holdForWord, fireWarningShot, runOutAndFire, setGunTarget } from "./firing.ts";
import { possess } from "./boat-officer.ts";
import { colours, nationOf, showColours } from "./colours.ts";
import { runOut } from "./guns.ts";
import { recallBoat } from "./boat-officer.ts";
import { hookOnWhen } from "../crew/boats.ts";
import type { Order, OrderSpec } from "./types.ts";
import { manPumps, stopPumps } from "./water.ts";
import { bendSails, bendStorm, rouseSpares, strikeSpares } from "./spares.ts";
import { beginRefit } from "./refit.ts";
import { beginRoundUp } from "./round-up.ts";
import { enforce } from "./rulings.ts";

/**
 * Give an order to a ship: ours unless another is named. The captain's own sail orders and the
 * master's standing order to carry sail are ours alone; another ship's commander gives his own.
 */
/** What the captain may order without taking her out of the master's hands there: the sail he orders then stands. */
const NOT_THE_HELM: readonly OrderSpec["kind"][] = ["quarters", "guns", "colours", "cease-fire", "pumps", "sweeps", "repair", "bend", "hook-on", "recall-boat", "signal-gun", "repel-boarders"];
function endsBetween(world: World, kind: OrderSpec["kind"]): void {
  const n = world.nightFleet!;
  if (n.between!.masters || NOT_THE_HELM.includes(kind)) return;
  if (kind === "make-sail" || kind === "carry-sail" || kind === "handle-sail") n.between!.captains = true;
  else delete n.between;
}

export function issueOrder(world: World, spec: OrderSpec, v: Vessel = ours(world)): Order {
  const order: Order = { id: world.nextOrderId++, spec, issuedAt: world.t, status: "active" };
  v.ordered = (v.ordered ?? 0) + 1;
  // Sail made that a merchantman would not show ends a slack ship's disguise (T120).
  if (v.disguise?.slack) sailEndsSlack(v, spec);
  const { crew, ship, cls } = v;
  const mine = isOurs(world, v);
  const env = envOf(world);
  if (spec.kind === "keep-on") {
    // Another distance takes an earlier one's place, and what was to follow that follows this.
    const o = v.order, had = v.keepOn?.order ?? (o && (o.spec.kind === "full-and-by" || (o.spec.kind === "steer" && !o.spec.seaward)) && endsDefinitely(o.spec) ? o : null);
    if (had) { had.status = "belayed"; if (o === had) v.order = null; if (v.queue?.after === had.id) v.queue.after = order.id; }
    v.keepOn = { order, run: 0 };
    return order;
  }
  if (spec.kind === "signal-gun") {
    // At once, beside the orders in force: the gunner sees to it.
    fireSignalGun(world, spec.to);
    order.status = "completed";
    return order;
  }
  // Any order for the helm takes her from the master where he works her in between the French and their admiral (night-signals.ts).
  if (mine && world.nightFleet?.between) endsBetween(world, spec.kind);
  if (spec.kind === "repel-boarders") {
    // At once, alongside the orders in force, as the drum is.
    repelBoarders(world, v);
    order.status = "completed";
    return order;
  }
  // Getting her under way, any order of the captain's but the drum, the guns and the boat's falls takes the ship back from the master.
  if (crew.underWay && spec.kind !== "quarters" && spec.kind !== "guns" && spec.kind !== "colours" && spec.kind !== "cease-fire" && spec.kind !== "hook-on" && spec.kind !== "recall-boat" && spec.kind !== "pumps" && spec.kind !== "sweeps" && spec.kind !== "repair" && spec.kind !== "bend") crew.underWay = null;
  // One speed order after another (a speed of our own, or matching a vessel's): the master's sail work passes from the
  // one to the next, the sails as he has them spilled, and he judges the new speed at once (the-watch-on-vessels.md, V4).
  const carried = isSpeedOrder(spec) ? takeKeeper(world, v, spec) : null;
  // A speed of our own ends with any sail order, and with whatever works the sails itself (a station, laying aboard, heaving to).
  const endsSpeed = isSailOrder(spec) || spec.kind === "keep-station" || spec.kind === "lay-aboard" || spec.kind === "heave-to" || spec.kind === "round-up" || spec.kind === "under-way";
  if (spec.kind === "under-way" && isOurs(world, v)) helmOrdered(world, spec);
  if (spec.kind === "under-way") return underWayOrder(world, v, order, spec);
  // Under her sweeps alone a speed is what the men are to pull for, and no sail is made for it (the user's UAT, 2026-12-28).
  if (spec.kind === "keep-speed" && underSweeps(v)) {
    if (crew.speed) stopSpeed(v);
    setPace(world, v, spec.kn);
    // Hove to, or lying on their oars: they give way, on the heading she has.
    if (mine && lyingOnOars(v)) {
      if (crew.manoeuvre) { if (v.order) v.order.status = "belayed"; v.order = null; orderHelm(crew, headsAsSheLies(v)); }
      giveWayTogether(v);
    }
    order.status = "completed";
    return order;
  }
  if (crew.speed && endsSpeed) stopSpeed(v);
  if (spec.kind === "keep-station") return keepStationOrder(world, v, order, spec, carried);
  // Any sail order ends a station (filling or shivering a sail by hand too): the sail is the captain's again. A helm
  // order ends one the master cons; laying aboard and heaving to end any, for they work the sails themselves. The
  // drum beating to quarters or the retreat leaves it be.
  const endsStation = spec.kind !== "quarters" && spec.kind !== "guns" && spec.kind !== "colours" && spec.kind !== "cease-fire" && spec.kind !== "pumps" && spec.kind !== "sweeps" && spec.kind !== "repair" && spec.kind !== "bend" && spec.kind !== "hook-on" && spec.kind !== "recall-boat" && spec.kind !== "back-sails" && (isSailOrder(spec) || crew.station?.conned || spec.kind === "lay-aboard" || spec.kind === "heave-to");
  // Closing on her, a sail order is the captain's sail and the close goes on under it (overnight question 9; the user,
  // 2026-12-11: "a sail order keeps the close or chase and changes the sail"). The sails he spilled are filled.
  // So with any station when the sail worked is an officer's offer the captain took (21's nerve playtest, 2026-12-19:
  // "Shall we clew up the main topgallant?" answered yes ended the station on the Furet).
  const keepsClose = !!crew.station?.conned && ((crew.station.mode === "close" && (spec.kind === "make-sail" || spec.kind === "carry-sail" || spec.kind === "handle-sail"))
    || (spec.kind === "handle-sail" && !!spec.byOfficer));
  if (keepsClose) { crew.station!.captains = true; release(ship, crew.station!.keeper); }
  if (crew.station && endsStation && !keepsClose) stopStation(world, v);
  // Laying her aboard, the sail is the master's: a sail order from the captain takes it back, and ends his work.
  if (crew.task?.kind === "alongside" && isSailOrder(spec)) stopAlongside(v);
  if (spec.kind === "keep-speed") {
    // The helm stays as it is; the sail is the master's until another sail order.
    if (v.sailOrder) v.sailOrder.status = "belayed";
    v.sailOrder = order;
    holdSpeed(crew, spec.kn, stationLimits(world, v), carried);
    if (v === ours(world)) tellSpeed(crew, ship);
    // Hove to, no sail he sets would give her a knot: he fills away first, as for a sail order (T247: he took the order, and she lay there).
    if (crew.manoeuvre?.kind === "heave-to" && v === ours(world)) { const lying = crew.manoeuvre; delete lying.sailAfter; fillAway(world, v, lying); }
    return order;
  }
  if (spec.kind === "fill") {
    // Done as soon as said: the yards are trimmed to draw, whatever else is in hand.
    for (const g of spec.groups) if (isSpilled(ship, g)) ship.trim[g].mode = "auto";
    order.status = "completed";
    return order;
  }
  if (spec.kind === "shiver") {
    // Done as soon as said, like filling them.
    for (const g of spec.groups) shiver(world, g, true);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "quarters") {
    // The drum beats, at once: the helm and sail orders go on as they were.
    if (spec.beat === "to") { beatToQuarters(world); if (spec.then && v.quarters) v.quarters.then = spec.then; }
    else beatRetreat(world);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "hook-on") {
    hookOnWhen(v.boats, spec.when);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "recall-boat") {
    recallBoat(world, spec.boat);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "back-sails") {
    // "sail-in" and "shiver" are what he is doing already; "now" lays them aback whatever is set.
    if (spec.when === "now") back(world, spec.groups as BackGroup[], true);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "guns") {
    // Done at once, alongside the orders in force, as the drum is.
    if (spec.then) runOutAndFire(world, spec.side, spec.then, v);
    else runOut(world, spec.side, v);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "cease-fire") {
    ceaseFiring(world, v);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "bend") {
    if (spec.up) rouseSpares(world, v); else if (spec.down) strikeSpares(world, v); else if (spec.storm !== undefined) bendStorm(world, v, spec.storm); else bendSails(world, v, spec.sails);
    enforce(world, v);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "rally") {
    orderRally(world, spec.deck, v);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "repair") {
    orderRepair(world, v, spec);
    enforce(world, v);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "pumps") {
    if (spec.stop) stopPumps(world, v); else manPumps(world, v, spec.men, spec.from);
    enforce(world, v);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "sweeps") {
    orderSweeps(world, v, spec.work);
    enforce(world, v);
    // Water backed: whatever course or distance was in hand is ended, and she is held where she lies.
    if (spec.work === "stop" && underSweeps(v)) {
      if (v.order) v.order.status = "belayed";
      v.order = null; v.queue = null;
      if (!crew.moored) orderHelm(crew, headsAsSheLies(v));
    }
    // Got out to turn her where she lies: the course goes with them, an order of its own to the helm (the-pilots-channel.md, PC6).
    const turn: OrderSpec | null = spec.turn === undefined ? null : { kind: "steer", heading: spec.turn };
    if (turn && turnsAtAnchor(v, turn)) { issueOrder(world, turn, v); if (spec.guns && v.sweeps) v.sweeps.forGuns = spec.turn!; }
    order.status = "completed";
    return order;
  }
  if (spec.kind === "colours") {
    showColours(v, spec.show);
    if (spec.then?.how === "broadside") fireBroadside(world, spec.then.side, v);
    else if (spec.then?.how === "warning") { if (spec.then.target) fireWarningShot(world, spec.then.target, v); }
    else if (spec.then?.how === "by-broadside") fireByBroadside(world, v);
    else if (spec.then?.how === "held") holdForWord(world, v);
    else if (spec.then?.how === "possess") possess(world, spec.then.target, spec.then.boat);
    else if (spec.then) fireAsTheyBear(world, v);
    order.status = "completed";
    return order;
  }
  if (spec.kind === "handle-sail") {
    // Named sails are worked as ordered, hove to or not; the rest go on as they were going.
    if (mine) sailsOrdered(world, v, spec); // the master's ceiling narrowed, or the sail the captain's (T160)
    if (v.sailOrder) v.sailOrder.status = "belayed";
    v.sailOrder = order;
    if (mine) world.officers.captainSailAt = world.t;
    const target = sailsInHand(crew.sails, ship, cls);
    for (const id of spec.sails) {
      const now = target[id]!;
      target[id] = spec.work === "set" ? { stage: "set", reef: now.reef }
        : spec.work === "furl" ? { stage: "furled", reef: now.reef }
        : spec.work === "reef" ? { stage: "set", reef: Math.max(now.reef, ship.sails[id]!.reef) + 1 }
        : spec.work === "shake-out" ? { stage: "set", reef: Math.max(0, now.reef - 1) }
        : spec.work === "let-fly" ? { stage: "gear", reef: now.reef, letFly: true }
        : { stage: "gear", reef: now.reef };
    }
    orderSailWork(crew.sails, ship, cls, target, toKnots(env.wind.speed));
    return order;
  }
  if (spec.kind === "make-sail" || spec.kind === "carry-sail") {
    // Heaving to or hove to, making sail means getting under way; shortening is done as she lies.
    const lying = crew.manoeuvre?.kind === "heave-to" ? crew.manoeuvre : null;
    const fill = lying && (spec.kind === "carry-sail" || makingSail(ship, cls, spec.preset));
    if (v.sailOrder) v.sailOrder.status = "belayed";
    v.sailOrder = order;
    if (mine) world.officers.captainSailAt = world.t;
    if (spec.kind === "make-sail") {
      makeSail(crew, ship, cls, spec.preset, toKnots(env.wind.speed));
      // The captain's plan the master keeps under it (T160); his own work on the ship ends any plan the captain named. A
      // coded commander of ours (a match, match.ts) chooses her sail at each decision, as other ships' do: no plan.
      if (mine && spec.own) world.officers.carrying = null;
      else if (mine && !v.officer) planNamed(world, v, spec.preset);
    }
    else if (mine) startCarrying(world); // the master sets what he judges best, now and as things change
    else throw new Error("only our own master carries sail by his judgement");
    // The plan she fills away under is this one: a plan kept from an order given as she lay is not set over it (T174,
    // item 3: a prize hove to, told to lie to and then to follow, filled away under bare poles and never followed).
    if (fill) { delete lying.sailAfter; fillAway(world, v, lying); }
    else if (lying) {
      leaveSails(crew.sails, COURSES); // the courses stay hauled up while she lies to
      if (spec.kind === "make-sail") lying.sailAfter = spec.preset; // and are set with the rest when she fills away (T80)
    }
    return order;
  }
  // Heave to again while she is heaving to, or hove to: she carries on as she is, not starting over.
  const heaving = crew.manoeuvre?.kind === "heave-to" ? crew.manoeuvre : null;
  if (mine && world.levelOrders) world.levelOrders.sent = true;
  if (mine) helmOrdered(world, spec);
  if (mine) delete world.keepOff; // sent elsewhere, or hove to by the captain's own word (keep-off.ts)
  if (spec.kind === "heave-to" && mine) world.officers.hoveByOrder = true; // the master may offer to anchor (T178, anchor-watch.ts)
  if (spec.kind === "heave-to" && heaving) {
    if (heaving.done) {
      order.status = "completed";
      return order;
    }
    if (v.order) v.order.status = "belayed";
    v.order = order;
    return order;
  }
  const herCourse = spec.kind === "match-course" ? trackedVessel(world, spec.target, v) : null;
  if (spec.kind === "match-course" && !herCourse) throw new Error(`${spec.target} is no vessel to steer the course of`);
  if (v.order) v.order.status = "belayed";
  v.order = order;
  v.steadyFor = 0;
  v.run = 0;
  crew.herCourse = null; // every order from here on takes the helm: steering a vessel's course ends
  if (mine) giveWayTogether(v); // the sweeps' men, lying on their oars
  const close = crew.weatherliness.closeHauledTwa;
  const side = norm180(env.wind.dir - ship.heading) >= 0 ? 1 : -1;
  // A helm order ends any manoeuvre (hove to included): the yards go back to normal trimming.
  // So does any other order while he is laying her aboard: the sails he spilled to keep her speed are filled.
  const wasAlongside = crew.task?.kind === "alongside";
  // Filling away from lying to under a plan ordered as she lay (T80, 4: "make all plain sail" hove to, then a course):
  // the plan in full, the courses she kept hauled up with it.
  const sailAfter = spec.kind !== "tack" && spec.kind !== "wear" && spec.kind !== "heave-to" && crew.manoeuvre?.kind === "heave-to" ? crew.manoeuvre.sailAfter : undefined;
  if ((crew.manoeuvre && spec.kind !== "tack" && spec.kind !== "wear" && spec.kind !== "heave-to") || wasAlongside) {
    for (const g of TRIM_GROUPS) ship.trim[g].mode = "auto";
  }
  if (sailAfter) makeSail(crew, ship, cls, sailAfter, toKnots(env.wind.speed));
  switch (spec.kind) {
    case "steer":
      if (spec.getOut && !sweepsOut(v)) { orderSweeps(world, v, "out"); enforce(world, v); }
      if (turnsAtAnchor(v, spec)) {
        // Under any sail she sheers about her anchor, and the sweeps cannot hold her: it comes off first.
        if (Object.values(ship.sails).some(isSet) && cls.presets["bare poles"]) makeSail(crew, ship, cls, "bare poles", toKnots(env.wind.speed));
        orderHelm(crew, { kind: "course", heading: spec.heading, ordered: spec.heading });
        if (mine) keepTurning(world, spec.heading);
      }
      // Rowed and not sailed, a course is a turn by the sweeps, whatever the wind: no tack, no wear, and no yards worked (T271).
      else if (mine && underSweeps(v)) orderHelm(crew, { kind: "course", heading: spec.heading, ordered: spec.heading });
      else orderHelmRound(crew, ship, env, { kind: "course", heading: spec.heading, ordered: spec.heading }, cls);
      if (mine && underSweeps(v)) turnSide(world, v, spec.heading);
      if (spec.sweeps === "turn") lieOnOars(v);
      break;
    case "full-and-by": {
      const s = spec.tack === "starboard" ? 1 : spec.tack === "larboard" ? -1 : side;
      orderHelmRound(crew, ship, env, { kind: "wind", twa: s * close, full: true }, cls);
      break;
    }
    case "tack":
    case "wear":
    case "heave-to":
      // The captain's own manoeuvre takes the helm: beating to a mark ends, and so does a course round marks (the-con.md).
      crew.task = null;
      crew.route = null;
      // Heaving to with something close ahead, there is no time to shorten sail first (laying-aback.md, L4).
      orderManoeuvre(crew, ship, env, spec.kind, spec.kind === "heave-to" && (!!spec.atOnce || noTimeToShorten(world, v)));
      break;
    case "sail-course":
    case "round":
    case "make-for":
    case "bring-to":
      crew.manoeuvre = null;
      followRoute(crew, routeLegs(world, v, spec));
      // Where he means to end: kept for the arrival's words, if it is not the place itself (leeRoomPoint).
      if (spec.kind === "make-for") { const end = crew.route?.legs.at(-1); if (end && "point" in end) order.end = { x: end.point.x, y: end.point.y }; }
      if (spec.kind === "make-for" && isOurs(world, v)) wayLaid(world);
      break;
    case "refit":
      beginRefit(world, v);
      break;
    case "round-up":
      beginRoundUp(world, v, order);
      break;
    case "chase": {
      // Steering for her, or for where they will meet: a route of one leg, moved as she moves (make-for-and-intercept.md).
      const q = quarryOf(world, v, spec.target);
      if (!q) throw new Error(`there is no ${spec.target} in sight`);
      crew.manoeuvre = null;
      if (spec.how === "rake") v.order!.rake = { from: fromHer(world, v, spec, q).out >= 0 ? 1 : -1, guns: rakeGuns(world, v, spec.target) };
      followRoute(crew, [chaseLeg(world, v, spec, q)]);
      break;
    }
    case "lay-aboard": {
      const o = boardingQuarry(world, spec.target); // a sea object, or a struck vessel (board-prize.ts)
      if (!o) throw new Error(`there is no ${spec.target} in sight`);
      crew.manoeuvre = null;
      // The sail is his from here: a sail order in force ends (the hands go on with what they are at until he orders otherwise).
      if (v.sailOrder) { v.sailOrder.status = "belayed"; v.sailOrder = null; }
      // A struck vessel is hailed to keep a course under a little sail first, so that she has one (board-prize.ts).
      // Not if she is the one being boarded (hailed already); another prize still lashed or being kept clear of is no
      // reason (T21: unhailed, she lay under bare poles with the wind on her quarter, and the master could not close her).
      const struck = v === ours(world) ? struckVessel(world, o.id) : undefined;
      if (struck && world.boardPrize?.target !== struck.id) hailToSteady(world, struck);
      const q = struck ? boardingQuarry(world, o.id)! : o;
      layAboard(crew, q.id, targetOf(q), spec.side ?? sideToLay(q, env.wind.dir, ship).side, cls.hull.beam / 2, stationLimits(world, v, q.heading), openEnemy(world, o.id) ? { abaft: boardAbaft(spec.at ?? "quarter", o.id === ours(world).id ? ours(world).cls.hull.lwl : cls.hull.lwl) } : undefined);
      break;
    }
    case "match-course":
      // The helm holds as it is until he has her course; a manoeuvre in hand (hove to included) ends, and she fills.
      matchCourse(crew, spec.target, herCourse!);
      break;
    case "beat-to": {
      const d = spec.distanceNm * NAUTICAL_MILE;
      const b = toRad(spec.bearing);
      crew.manoeuvre = null;
      beatTo(crew, spec.at ? { ...spec.at } : { x: ship.x + d * Maths.sin(b), y: ship.y + d * Maths.cos(b) });
      break;
    }
  }
  return order;
}

/** The heading she has, as a course for the helm. */
const headsAsSheLies = (v: Vessel) => ({ kind: "course" as const, heading: Math.round(v.ship.heading) % 360, ordered: Math.round(v.ship.heading) % 360 });

/** Under this much wind (m/s, a knot: Beaufort's calm) there is nothing to fill her (under-way.md, U2). */
export const CALM = KNOT;

/** Whether she is under command now: headway on a course she can lie, nothing aback or lifting, no manoeuvre in hand. */
export function underCommand(v: Vessel, env: ReturnType<typeof envOf>): boolean {
  const { crew, ship } = v;
  const twa = Math.abs(norm180(env.wind.dir - ship.heading));
  const handled = crew.manoeuvre && crew.manoeuvre.kind !== "heave-to" && !crew.manoeuvre.done;
  const lying = crew.manoeuvre?.kind === "heave-to";
  const trimmed = TRIM_GROUPS.every((g) => ship.trim[g].mode !== "aback" && ship.trim[g].mode !== "luff");
  return !handled && !lying && trimmed && ship.u >= UNDER_COMMAND && twa >= crew.weatherliness.closeHauledTwa - 5;
}

/**
 * Get her under way (under-way.md, U1 and U2): the master takes the ship until she is under command.
 * Done at once, with the reason in `why`, where there is nothing to do: she is under command already
 * (with a course given, it is steered as ordered), there is no wind, she is fast to a vessel, or a
 * manoeuvre of his is already getting her out of irons.
 */
function underWayOrder(world: World, v: Vessel, order: Order, spec: Extract<OrderSpec, { kind: "under-way" }>): Order {
  const { crew, ship } = v;
  const env = envOf(world);
  const done = (why: string) => { order.status = "completed"; order.why = why; return order; };
  if (world.wind.meanSpeed < CALM) return done("calm");
  if (world.grapple?.lashed || world.grapple?.phase === "fast" || world.objects.some((o) => o.motion?.state === "lashed")) return done("fast");
  const m = crew.manoeuvre;
  if (m && !m.done && m.inIrons !== undefined) return done("about-it");
  if (underCommand(v, env)) {
    if (spec.heading === undefined) return done("under-command");
    const steer = issueOrder(world, { kind: "steer", heading: spec.heading }, v);
    order.status = "completed";
    order.why = "under-command";
    void steer;
    return order;
  }
  if (crew.speed) stopSpeed(v);
  if (crew.station) stopStation(world, v);
  if (crew.task?.kind === "alongside") stopAlongside(v);
  if (v.order) v.order.status = "belayed";
  v.order = order;
  v.steadyFor = 0;
  crew.task = null;
  crew.route = null;
  crew.herCourse = null;
  // A manoeuvre in hand ends, its yards trimmed to draw; lying hove to, he fills away from there himself.
  if (m && m.kind !== "heave-to") { crew.manoeuvre = null; for (const g of TRIM_GROUPS) ship.trim[g].mode = "auto"; }
  const onto = chooseCourse(ship, crew.helm.order, env, crew.weatherliness.closeHauledTwa, spec.tack, spec.heading);
  crew.underWay = startUnderWay(onto.tack, onto.heading, spec.about === true);
  // No square sail nor lug drawing to drive her: the topsails, or what serves for them, are set first (under-way.md, U2).
  if (!v.cls.sails.some((s) => /-(topsail|course|lug)$/.test(s.id) && isSet(ship.sails[s.id]!))) {
    crew.underWay.madeSail = easySail(v.cls);
    makeSail(crew, ship, v.cls, crew.underWay.madeSail, toKnots(env.wind.speed));
  }
  // Standing off a danger, he makes the sail she will bear to claw off, darkened or not: under the night's topsails she
  // would not come round (the landing at seeds 1, 2 and 7, after the officers stopped offering sail while darkened).
  if (spec.standOff && v === ours(world)) {
    const j = recommendSail(world), rec = j.plans.find((p) => p.preset === j.preset);
    const spread = v.cls.sails.reduce((a, s) => a + effectiveSailArea(s, ship.sails[s.id]!), 0);
    if (rec && rec.area > spread * STAND_OFF_MORE) {
      makeSail(crew, ship, v.cls, rec.preset, toKnots(env.wind.speed));
      crew.underWay.madeSail = rec.preset;
    }
  }
  return order;
}


/**
 * Keep station on a vessel. Matching her speed is a sail order: the helm stays as it is. Keeping
 * station, closing or separating is the master's conning: it replaces the helm order, and takes
 * the sail out of any standing sail order's hands, for he holds her speed himself.
 */
/** Following a vessel's motions, the officer of the watch is this late with the helm (s). */
export const WATCH_LATE = 30;

function keepStationOrder(world: World, v: Vessel, order: Order, spec: Extract<OrderSpec, { kind: "keep-station" }>, carried: SpeedKeeper | null = null): Order {
  const { crew, ship } = v;
  const target = trackedVessel(world, spec.target, v);
  if (!target) throw new Error(`${spec.target} is no vessel to keep station on`);
  const st = crew.station;
  if (spec.mode === "match" && st && !st.conned && st.vessel === spec.target) {
    // A change of the speed asked against the same vessel ("half a knot on her", then "match her
    // speed"): the same work goes on from the sails as he has them. Begun again, every sail he
    // had spilled would fill at once and she would surge half a knot before he spilled them again.
    if (v.sailOrder && v.sailOrder !== order) v.sailOrder.status = "belayed";
    v.sailOrder = order;
    if (spec.gainKn !== undefined) st.gainKn = spec.gainKn;
    else delete st.gainKn;
    askAnew(st.keeper); // and he judges the speed now asked at once, and looks once more at whether her sail suits it
    return order;
  }
  if (crew.station) stopStation(world, v);
  if (spec.mode === "match") {
    if (v.order?.spec.kind === "keep-station") { v.order.status = "belayed"; v.order = null; orderHelm(crew, { kind: "course", heading: Math.round(ship.heading) }); }
  } else {
    if (v.order) v.order.status = "belayed";
    v.order = order;
    v.queue = null;
    // Conning her ends any manoeuvre, hove to included: the yards go back to normal trimming, and she fills.
    if (crew.manoeuvre) for (const g of TRIM_GROUPS) ship.trim[g].mode = "auto";
    crew.manoeuvre = null;
  }
  if (v.sailOrder) v.sailOrder.status = "belayed";
  v.sailOrder = spec.mode === "match" ? order : null;
  if (crew.task?.kind === "alongside") {
    if (spec.mode === "match") stopAlongside(v); // the helm order was laying her aboard: it ends, and she holds her head
    else crew.task = null;
  }
  const s: StationOrder = { mode: spec.mode, vessel: spec.target };
  if (spec.at) s.at = spec.at;
  if (spec.follow) s.late = WATCH_LATE;
  if (spec.rateKn !== undefined) s.rateKn = spec.rateKn;
  if (spec.until !== undefined) s.until = spec.until;
  if (spec.gainKn !== undefined && spec.mode === "match") s.gainKn = spec.gainKn;
  if (spec.weather) s.weather = true;
  // Separating with no distance named: as far as her flags can be read by glass (ticket T8, the user 2026-12-11).
  if (spec.mode === "separate" && spec.until === undefined && isOurs(world, v) && v.officer?.kind !== "captain") s.toSignals = true;
  if (spec.engage) s.engage = true;
  if (spec.tackWayKn !== undefined) s.tackWayKn = spec.tackWayKn;
  // Closing an armed enemy he ends on her quarter, out of her broadside; any other vessel on her beam (the user, 2026-12-11).
  const herVessel = spec.mode === "close" ? world.ships.find((x) => x.id === spec.target) : undefined;
  const quarter = herVessel ? closeQuarter(world, v, herVessel) : undefined;
  if (quarter) s.quarter = quarter;
  // The captain's close: his station astern and she coming on, the master lets her come (the user, 2026-12-11, Q6).
  if (spec.mode === "close" && isOurs(world, v) && v.officer?.kind !== "captain") s.letsHerCome = true;
  keepStation(crew, s, target, stationLimits(world, v, undefined, world.ships.find((x) => x.id === spec.target)), carried);
  return order;
}

/**
 * Raking her: the guns laid on her to fire as they bear as we cross (the-masters-close-orders.md), if they are run
 * out and we fly our own colours; else why not, for the master to say.
 */
function rakeGuns(world: World, v: Vessel, target: string): "firing" | "colours" | "not ready" {
  if (colours(v) !== nationOf(v)) return "colours";
  setGunTarget(world, target, v);
  return fireAsTheyBear(world, v).ok ? "firing" : "not ready";
}

/** A speed order: a speed of our own, or matching a vessel's (with so much over or under it). The helm stays the captain's. */
function isSpeedOrder(spec: OrderSpec): boolean {
  return spec.kind === "keep-speed" || (spec.kind === "keep-station" && spec.mode === "match");
}

/**
 * A speed order follows another: the master's speed keeper, taken from the work that is ending
 * (which ends here, its order belayed, with no sail filled), to go on under the new order. Null if
 * no speed order was in force, or if the new one only changes the speed asked of the vessel he is
 * already matching (`keepStationOrder` does that in place).
 */
function takeKeeper(world: World, v: Vessel, spec: OrderSpec): SpeedKeeper | null {
  const { crew } = v;
  if (crew.speed) {
    const keeper = crew.speed.keeper;
    crew.speed = null;
    if (v.sailOrder?.spec.kind === "keep-speed" && v.sailOrder.status === "active") { v.sailOrder.status = "belayed"; v.sailOrder = null; }
    askAnew(keeper);
    return keeper;
  }
  const st = crew.station;
  if (!st || st.conned) return null;
  if (spec.kind === "keep-station" && st.vessel === spec.target) return null;
  const keeper = st.keeper;
  stopStation(world, v, true);
  askAnew(keeper);
  return keeper;
}

/**
 * The master leaves off laying a vessel aboard, or keeping her alongside: the sails he spilled are
 * filled, the order is over with what was to follow it, and she holds her head as it is.
 */
export function stopAlongside(v: Vessel): void {
  const { crew, ship } = v;
  if (crew.task?.kind !== "alongside") return;
  crew.task = null;
  for (const g of TRIM_GROUPS) ship.trim[g].mode = "auto";
  if (v.order?.spec.kind === "lay-aboard") { v.order.status = "belayed"; v.order = null; v.queue = null; }
  orderHelm(crew, { kind: "course", heading: Math.round(ship.heading) });
}

/** The master's holding of a speed of our own ends: the sails he spilled are filled, and the order is over. */
export function stopSpeed(v: Vessel): void {
  if (!v.crew.speed) return;
  endSpeed(v.crew, v.ship);
  if (v.sailOrder?.spec.kind === "keep-speed" && v.sailOrder.status === "active") { v.sailOrder.status = "belayed"; v.sailOrder = null; }
}

/**
 * The master's station ends: the sails he spilled are filled (unless another speed order takes his
 * sail work on, `keep`); if he was conning, she holds her heading.
 */
export function stopStation(world: World, v: Vessel, keep = false): void {
  const st = v.crew.station;
  if (!st) return;
  endStation(v.crew, v.ship, keep);
  const o = st.conned ? v.order : v.sailOrder;
  if (o?.spec.kind === "keep-station" && o.status === "active") {
    o.status = "belayed";
    if (st.conned) { v.order = null; orderHelm(v.crew, { kind: "course", heading: Math.round(v.ship.heading) }); }
    else v.sailOrder = null;
  }
  void world;
}

/**
 * Fill away: the yards are trimmed to sail again and she stands on, full and by on the tack she
 * lies on. Still hauling up the courses, the helm has not been put over yet: she holds her heading.
 * Any sequence after the heave to is overtaken.
 */
function fillAway(world: World, v: Vessel, m: ManoeuvreState): void {
  v.queue = null;
  const heading = v.ship.heading;
  const side = norm180(envOf(world).wind.dir - heading) >= 0 ? "starboard" : "larboard";
  issueOrder(world, m.phase === "haul up the courses"
    ? { kind: "steer", heading: Math.round(heading) }
    : { kind: "full-and-by", tack: side }, v);
}

/** A vessel as the master sees her to lay her aboard: where she is, her heading and speed, half her beam. */
export function targetOf(o: SeaObject): AlongsideTask["target"] {
  return { x: o.x, y: o.y, heading: o.heading, speed: o.motion?.state === "under way" ? o.motion.speed : 0, halfBeam: o.footprint.radius };
}

/** Within this of her on her lee hand, he takes her lee side and does not work round her to windward (m). */
export const TAKE_LEE_WITHIN = 2 * CABLE;

/**
 * The side of her he lays the frigate on, when the captain names none (alongside-by-hand.md, A3,
 * the user's decision): her weather side, Steel's approach to windward (Seamanship, 1794, p. 340),
 * where the wind sets the frigate down on her and she cannot run off to leeward. Over ten seeds
 * and twelve courses it is also the quicker and the gentler here (the plan's As built).
 *
 * The one exception: the frigate (`from`) already within two cables of her on her lee hand, and
 * abreast or ahead of her. To reach her weather side from there he would have to drop astern and
 * work up across her wake, a quarter of an hour's work, so he takes the side he is on (`close`),
 * and says so. On her lee quarter he is astern of her already and the crossing costs little:
 * measured from four places and five courses, the weather side is then as quick or quicker.
 */
export function sideToLay(o: SeaObject, windFrom: number, from?: { x: number; y: number }): { side: Hand; close?: true } {
  const course = o.motion?.state === "under way" ? o.motion.course : o.heading;
  const weather = weatherSide(o, windFrom);
  if (!from) return { side: weather };
  const C = toRad(course), dx = from.x - o.x, dy = from.y - o.y;
  const ahead = dx * Maths.sin(C) + dy * Maths.cos(C), toStarboard = dx * Maths.cos(C) - dy * Maths.sin(C);
  const on: Hand = toStarboard > 0 ? "starboard" : "larboard";
  return on !== weather && ahead > -CROSS_ASTERN && Maths.hypot(dx, dy) <= TAKE_LEE_WITHIN ? { side: on, close: true } : { side: weather };
}

/**
 * The captain's orders, in sequence: the first now, each of the rest when the one before is done
 * (`world.queue`). A sail order runs alongside the order after it, as sail orders always do: "make
 * all plain sail and steer east" sets the sail and puts the helm over at once (see `issueSteps`).
 * A new order ends any sequence in hand, except a sail order alone, which runs alongside it; but
 * a sail order that replaces the one a sequence waits on ends that sequence too, since the order
 * it waited on will never be done.
 */
export function issueOrders(world: World, specs: OrderSpec[], v: Vessel = ours(world)): Order {
  const [first, ...rest] = specs;
  if (!first) throw new Error("no orders");
  const waitsOnSail = v.sailOrder !== null && v.queue?.after === v.sailOrder.id;
  if (rest.length || !(isSailOrder(first) || first.kind === "keep-on") || waitsOnSail) v.queue = null;
  const run = v.keepOn, was = v.order, order = issueSteps(world, specs, v);
  // Another order for the helm ends a run in hand (T266); a turn for the minute, from a rake or to fire, does not.
  if (run && v.keepOn === run && v.order && v.order !== was && !(first.kind === "steer" && first.forS !== undefined)) endKeepOn(v);
  return order;
}

/** The distance or the time to be run as she is (T266) is given up, and what was to follow it. */
export function endKeepOn(v: Vessel): void {
  if (!v.keepOn) return;
  v.keepOn.order.status = "belayed";
  if (v.queue?.after === v.keepOn.order.id) v.queue = null;
  delete v.keepOn;
}

/**
 * Issue the next step of a sequence, and queue the rest after it. A step that is a sail order
 * brings the order after it along (unless that is another sail order), so the rest waits on that
 * order, never on the sail: making sail takes minutes, and the captain who says "and steer east"
 * does not mean "once the sail is set". Returns the last order issued.
 */
export function issueSteps(world: World, specs: OrderSpec[], v: Vessel = ours(world), sail = true): Order {
  specs = underWayOnto(world, specs, v);
  if (sail) specs = withSail(world, sail && spilledStill(v) ? filledFor(world, specs, v) : specs, v);
  // Told to go on as she is, and she lies in irons (T266): he gets her under way for it.
  if (sail && specs[0]?.kind === "keep-on" && isOurs(world, v) && !v.ship.aground && !underSweeps(v) && stalled(v, envOf(world))) specs = [{ kind: "under-way" }, ...specs];
  const together = stepsTogether(specs);
  let order: Order | undefined;
  for (const spec of specs.slice(0, together)) order = issueOrder(world, spec, v);
  if (!order) throw new Error("no orders");
  const rest = specs.slice(together);
  // Getting her under way with nothing to do (she is under command already, or cannot be, or he is about it), what follows is put in hand at once, and
  // is not got under way for again: under bare poles, he casting her already, it went round for ever (off the pilot's entry, 2026-12-28).
  if (rest.length && order.spec.kind === "under-way" && order.status === "completed") return issueSteps(world, rest, v, false);
  if (rest.length) v.queue = { after: order.id, specs: rest };
  return order;
}

/** Orders that take her somewhere, which need sail on her: under bare poles the master gets her under way first. (Keeping station or laying aboard, he makes what sail he wants himself.) */
const PASSAGES: readonly OrderSpec["kind"][] = ["make-for", "chase", "sail-course", "round", "beat-to", "bring-to"];

/**
 * A passage ordered with no sail on her at all and her anchors up (T218: the anchor weighed to make for the cove, she lay
 * eight hours under bare poles, the master at the helm): our own ship is got under way first. Not in a gale, scudding, where
 * it is the captain's to say; nor becalmed, or aground.
 */
function withSail(world: World, specs: OrderSpec[], v: Vessel): OrderSpec[] {
  const first = specs[0];
  if (!first || !PASSAGES.includes(first.kind) || !isOurs(world, v) || v.ship.aground || v.sailOrder?.status === "active") return specs;
  if (v.anchors?.some((x) => x.where === "down" && !x.lead)) return specs;
  if (underSweeps(v)) return specs; // rowed there (T271): no sail nobody ordered
  if (Object.values(v.ship.sails).some((s) => isSet(s)) || beaufortForce(toKnots(world.wind.meanSpeed)) >= 8) return specs;
  return [{ kind: "under-way" }, ...specs];
}

/** Every sail spilled, by "stop the ship" or by order, and the way off her. */
const spilledStill = (v: Vessel): boolean => (!!v.stopping || TRIM_GROUPS.every((g) => v.ship.trim[g].mode === "luff")) && !v.crew.manoeuvre && v.ship.u < 1.5 * KNOT;

/**
 * A course or a passage ordered as she lies stopped with every sail spilled (found writing the lessons, 2026-12-30: "stop the ship", then "make for the
 * buoy", and she lay there for good, the helm his and nobody saying that nothing drew): our own ship is got under way for it.
 */
function filledFor(world: World, specs: OrderSpec[], v: Vessel): OrderSpec[] {
  const first = specs[0];
  if (!first || !isOurs(world, v) || v.ship.aground || underSweeps(v) || v.anchors?.some((x) => x.where === "down" && !x.lead)) return specs;
  return PASSAGES.includes(first.kind) || first.kind === "steer" || first.kind === "full-and-by" ? [{ kind: "under-way" }, ...specs] : specs;
}

/**
 * Getting her under way onto a course (under-way.md, U1; the user, 2026-12-08): "get her under way,
 * then steer west" is one order, the master getting her onto west; and a course ordered while she
 * lies in irons, or goes astern, is the same, the master taking the ship to put her on it. Only a
 * course she can lie, and only our own ship.
 */
function underWayOnto(world: World, specs: OrderSpec[], v: Vessel): OrderSpec[] {
  const [first, second, ...rest] = specs;
  const env = envOf(world), close = v.crew.weatherliness.closeHauledTwa;
  const lies = (heading: number) => Math.abs(norm180(env.wind.dir - heading)) >= close;
  if (first?.kind === "under-way" && first.heading === undefined && first.tack === undefined && second?.kind === "steer" && second.distanceNm === undefined && lies(second.heading)) {
    return [{ kind: "under-way", heading: second.heading }, ...rest];
  }
  if (first?.kind === "steer" && first.distanceNm === undefined && isOurs(world, v) && !v.ship.aground && !turnsAtAnchor(v, first) && !underSweeps(v) && lies(first.heading) && stalled(v, env)) { // pulled round by her sweeps, she wants no sail
    return [{ kind: "under-way", heading: first.heading }, ...specs.slice(1)];
  }
  return specs;
}

/** She lies in irons, or goes astern, with no manoeuvre in hand and wind to fill her: the helm alone will not answer. */
function stalled(v: Vessel, env: ReturnType<typeof envOf>): boolean {
  const { crew, ship } = v;
  if (crew.manoeuvre && !crew.manoeuvre.done) return false;
  if (crew.manoeuvre?.kind === "heave-to" || env.wind.speed < CALM) return false;
  return inIrons(ship, env, crew.weatherliness.closeHauledTwa) || ship.u < -HELM_AMIDSHIPS_KN * KNOT;
}

/** How many orders at the head of a sequence are issued together: a sail order brings the next with it. */
export function stepsTogether(specs: OrderSpec[]): 1 | 2 {
  return specs.length > 1 && isSailOrder(specs[0]!) && !isSailOrder(specs[1]!) ? 2 : 1;
}

/** Whether the order is a sail order, which runs alongside the helm or manoeuvre order in force. */
export function isSailOrder(spec: OrderSpec): boolean {
  return spec.kind === "make-sail" || spec.kind === "carry-sail" || spec.kind === "handle-sail" || spec.kind === "fill" || spec.kind === "shiver"
    || spec.kind === "keep-speed" || (spec.kind === "keep-station" && spec.mode === "match");
}

function objectAt(world: World, id: string): { x: number; y: number } {
  const o = world.objects.find((x) => x.id === id);
  // The pilotage trial's berth is a place in the captain's orders, not an object (the-coast.md, CS12).
  const berth = world.exercise?.kind === "pilotage" && world.exercise.pilotage.berth.id === id ? world.exercise.pilotage.berth : null;
  if (berth) return { x: berth.x, y: berth.y };
  // A place in the level's written orders: where his reckoning puts it (T93; the user's E2).
  const place = o ? null : placeTarget(world, id);
  if (place) return place;
  if (!o) throw new Error(`there is no ${id} in sight`);
  return { x: o.x, y: o.y };
}

/** A turning point of his way among the shoals is reached within this (m): the next leg is laid from there. */
const TURNING_POINT = 60;

/** The point "make for" steers for: the place, or the point given from it by bearing and distance (place-offset). */
export function madeForPoint(world: World, spec: { target: string; off?: { bearing: number; nm: number } }): { x: number; y: number } {
  const at = objectAt(world, spec.target), rad = ((spec.off?.bearing ?? 0) * Math.PI) / 180, off = (spec.off?.nm ?? 0) * NAUTICAL_MILE;
  return { x: at.x + Maths.sin(rad) * off, y: at.y + Maths.cos(rad) * off };
}

/** The master's route for a sea-trials order. */
function routeLegs(world: World, v: Vessel, spec: Extract<OrderSpec, { kind: "sail-course" | "round" | "make-for" | "bring-to" }>): RouteLeg[] {
  // The trial's course is laid for our ship; another sails only to marks and buoys.
  const ex = isOurs(world, v) ? world.exercise : null;
  const windDir = envOf(world).wind.dir;
  switch (spec.kind) {
    case "sail-course":
      if (!ex) throw new Error("there is no course laid out");
      // The pilotage trial: his way among the shoals to the berth, as "make for" it.
      if (ex.kind === "pilotage") return routeLegs(world, v, { kind: "make-for", target: ex.pilotage.berth.id, name: ex.pilotage.berth.name });
      return routeFor(ex, world.objects, windDir, v.ship);
    case "make-for": {
      // On a coast the master lays her way among the shoals (shoal-route.ts, the-coast.md CS8): a reach to each
      // turning point, then to the place itself (or the nearest water that floats her, if it does not).
      // A point given from the place ("a mile north of the cove"), or the place; and if it is a place in the written
      // orders, where he will heave her to: short of it, to windward, if its lee is not clear (leeRoomPoint).
      const at = madeForPoint(world, spec);
      const point = isOurs(world, v) && world.coast && !world.objects.some((o) => o.id === spec.target) && placeTarget(world, spec.target) && orderedPlace(world, spec.target)?.through === undefined
        ? leeRoomPoint(world, v, at, !spec.off && !!orderedPlace(world, spec.target)?.anchor) : at;
      if (!world.coast) return [{ kind: "reach", point, arrival: CABLE }];
      const way = shoalRoute(world, v, v.ship, point);
      if (!way) throw new NoWater();
      return way.points.map((p, i): RouteLeg => {
        const last = i === way.points.length - 1, channel = way.channels[i];
        return { kind: "reach", point: p, arrival: last ? CABLE : TURNING_POINT, from: i ? way.points[i - 1]! : { x: v.ship.x, y: v.ship.y }, ...(last ? {} : { turning: true as const }), ...(channel !== undefined ? { channel } : {}) };
      });
    }
    case "bring-to":
      // The trial's own station: across the start line first, if she has not crossed it yet.
      if (ex?.kind === "station" && ex.station.object === spec.target) return routeFor(ex, world.objects, windDir);
      // The mark's own firing station: hove to with the cask on her lee beam.
      if (ex?.kind === "mark" && ex.mark.target === spec.target) return routeFor(ex, world.objects, windDir, v.ship);
      // Or beside a ship that lies stopped, a prize that has struck: where she lies now.
      return [stationLeg({ object: spec.target, within: CABLE, hold: 0, maxSpeed: 1, upwind: 90 }, [...world.objects, ...world.ships.filter((x) => x.id === spec.target).map((x) => ({ id: x.id, x: x.ship.x, y: x.ship.y }))], windDir)];
    case "round": {
      const mark = objectAt(world, spec.mark);
      const i = ex?.kind === "course" ? ex.course.legs.findIndex((l) => l.kind === "mark" && l.mark === spec.mark) : -1;
      const leg = i >= 0 && ex?.kind === "course" ? ex.course.legs[i] : undefined;
      const courseLeg = leg?.kind === "mark" ? leg : undefined;
      const side = spec.side ?? courseLeg?.side ?? "larboard";
      const clearance = ex?.kind === "course" ? ex.course.clearance : 150;
      // A course mark rounds by the course; any other buoy is passed, from where she is to beyond it.
      const ray = courseLeg && ex?.kind === "course" && side === courseLeg.side
        ? legRay(ex.course, world.objects, i)
        : roundingRay(mark, v.ship, { x: 2 * mark.x - v.ship.x, y: 2 * mark.y - v.ship.y }, side);
      // Rounding the course's next mark, he counts any wrong-way crossings still to be unwound.
      const net = courseLeg && ex?.kind === "course" && side === courseLeg.side && i === ex.progress.leg ? ex.progress.net : 0;
      return [{ kind: "round", mark, side, ray, clearance, net }];
    }
  }
}

/**
 * Whether an order ends at a definite point the captain can wait for ("next"): a manoeuvre done,
 * a sail plan set, a distance run, a mark fetched, a route sailed. A course with no distance and
 * full and by have no end: once she is steady on them she holds on until told otherwise, and close
 * to the wind she may never settle at all. Every order kind must be classed here.
 */
export function endsDefinitely(spec: OrderSpec): boolean {
  switch (spec.kind) {
    case "tow":
    case "anchor":
    case "rally":
    case "deep-sea-lead":
    case "leadsman-out":
    case "sound-in":
    case "leave-the-day":
    case "go-for":
    case "make-for-port":
    case "risk-boat":
    case "wait-for-light":
    case "send-early":
    case "take-his-men":
    case "four-in":
    case "call-for-light":
    case "boats-ready":
    case "embark":
    case "tell-tomorrow":
    case "darken":
    case "answer-light":
    case "guide":
    case "morning-tide":
    case "another-night":
    case "yaw-beyond":
    case "hail-boat":
    case "signal-gun":
    case "draw":
    case "repel-boarders":
    case "tack":
    case "wear":
    case "heave-to":
    case "make-sail":
    case "handle-sail":
    case "fill": // done as soon as given
    case "quarters":
    case "guns":
    case "cease-fire":
    case "pumps":
    case "sweeps":
    case "repair":
    case "bend":
    case "colours":
    case "hook-on":
    case "recall-boat":
    case "back-sails":
    case "shiver":
    case "beat-to":
    case "sail-course":
    case "round":
    case "make-for":
    case "bring-to":
    case "round-up": // when her way is off her
    case "refit": // when the rig is put right
    case "chase": // when she is up with her
    case "lay-aboard": // when she lies alongside
    case "under-way": // when she is under command, or he gives up
      return true;
    case "steer":
      return spec.distanceNm !== undefined;
    case "full-and-by":
    case "keep-on":
      return spec.distanceNm !== undefined || spec.forS !== undefined;
    case "carry-sail": // a standing order: it holds until another sail order replaces it
    case "keep-station": // standing, too: on station, he keeps it
    case "keep-speed": // and a speed of our own
    case "match-course": // and her course, as long as she steers one
      return false;
  }
}

/**
 * The order whose end "next" can wait for: the helm or manoeuvre order in force if it ends
 * definitely, else the sail order in hand; null if neither. A sequence counts only by the step in
 * force, since a later step never comes if an open course before it never ends.
 */
export function objectiveInHand(world: World, v: Vessel = ours(world)): Order | null {
  if (v.order && endsDefinitely(v.order.spec)) return v.order;
  if (v.keepOn) return v.keepOn.order;
  return v.sailOrder && endsDefinitely(v.sailOrder.spec) ? v.sailOrder : null;
}

/** Belay the order in force: cancel it and steady her on her present heading. */
export function belay(world: World, v: Vessel = ours(world)): Order | null {
  const o = v.order;
  v.queue = null;
  endKeepOn(v);
  if (o) o.status = "belayed";
  v.order = null;
  for (const g of TRIM_GROUPS) v.ship.trim[g].mode = "auto";
  orderHelm(v.crew, { kind: "course", heading: v.ship.heading });
  if (o && isOurs(world, v) && underSweeps(v)) lieOnOars(v); // rowed, she is not pulled on toward nothing (T271)
  return o;
}

const cache = new WeakMap<ShipClass, Map<string, Weatherliness>>();

/**
 * How close she lies and what she makes good, from a slice of her polar (memoised for the class, the object and not its
 * name): where she makes most ground to windward, and no closer than her class is sailed full and by (`fullAndBy`).
 */
export function estimateWeatherliness(cls: ShipClass, preset: string, windKn: number): Weatherliness {
  // Measured at the wind it is kept by: at the exact one, the figure hung on which game the process had played before (2026-12-28).
  const kn = Math.round(windKn), key = `${preset}|${kn}`;
  let measured = cache.get(cls);
  if (!measured) cache.set(cls, (measured = new Map()));
  let w = measured.get(key);
  if (!w) {
    const twas = [50.625, 56.25, 61.875, 67.5, 73.125, 78.75, 84.375];
    const best = bestUpwind(measurePolar(cls, { windKn: kn, preset, twas: twas.filter((t) => t >= (cls.fullAndBy ?? 0)) }));
    w = Object.freeze({ closeHauledTwa: best.twa, madeGoodTwa: best.madeGoodAngle });
    measured.set(key, w);
  }
  return w;
}
