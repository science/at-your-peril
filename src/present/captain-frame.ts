/**
 * The captain's frame (docs/design/the-captains-view.md, model 5; requirement R6 of
 * first-person-view.md): what the deck view draws, built from the world for one ship, holding no
 * truth the captain could not have.
 *
 * - **His own ship as she is:** he stands on her. Her heading by the compass, her speed through the
 *   water, her heel and roll, the helm, every sail and how it stands, the yards' angles, what has
 *   carried away, her flags.
 * - **The wind as it is felt on deck, the sea, and how far one can see** in each direction.
 * - **What is in sight from the deck,** each thing as an offset from the ship (east and north, in
 *   metres), with how clearly it is seen and how much of it is below the horizon. A sail not known
 *   by name comes as a plain shape with no name and no rig until her rig is made out, then as her
 *   class's shape, still with no name; her colours once they are read.
 * - **What the masthead reports** that the deck cannot see: a bearing.
 * - **What was seen and is not now** (ghosts): where it was last seen, as an offset from where the
 *   master reckons the ship is now (the-chart-table.md, decision 4), how long ago, and the region she
 *   may now be in (first-person-view.md's σ formula).
 * - **Shot in flight and its fall,** where seen.
 * - **What the captain is told** (`perceive()`): the same beliefs the text game shows.
 *
 * Never in it: the ship's position on the earth, the current, anything out of sight and not
 * remembered, another captain's mind. Moving, adding or removing anything the ship neither sees
 * nor has seen leaves the frame the same, byte for byte (test/present/captain-frame.test.ts).
 */
// The world first: its modules load in the order the game itself loads them (signals before the officers who read them).
import { seenInTheGlass } from "./picket-words.ts";
import { ropeOf } from "../orders/berths.ts";
import * as Maths from "../core/maths.ts";
import { soundingLines } from "./soundings.ts";
import { holesSeenWithin } from "../orders/seen.ts";
import { anchorsSeen, type AnchorsSeen } from "./anchors-seen.ts";
import { deckSeen, type DeckSeen } from "./deck-seen.ts";
import { ropesSeen, type RopesSeen } from "./ropes-seen.ts";
import { landPlace, type LandPlace } from "./land.ts";
import { landmarksSeen, landShapes, type LandmarkSeen } from "./landmarks.ts";
import { envOf, ours, type Vessel, type World } from "../orders/world.ts";
import { lyingFast } from "../orders/anchor-watch.ts";
import { inIrons } from "../crew/under-way.ts";
import { rangeTo } from "../core/relative.ts";
import { compassName, norm180, norm360, POINT } from "../core/angles.ts";
import { KNOT, toKnots } from "../core/units.ts";
import { boatGoing } from "../orders/boats.ts";
import { heldAtSide } from "../orders/boat-at-work.ts";
import type { Sides } from "../orders/oars.ts";
import { boatOfficerOf } from "../orders/boat-officer.ts";
import { sideWords } from "./boat-now.ts";
import { inHer } from "../orders/in-the-boat.ts";
import { crewOut } from "../orders/dry-boat.ts";
import { inLaunch } from "../orders/launch-full.ts";
import { soldiersOf } from "../orders/ferry.ts";
import { HER_BOAT_OARS, herBoatsSeen } from "../orders/her-boat.ts";
import { byEye } from "../core/distance.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { clarity, eyeOf, judgedRange, LANTERN_RANGE, lightClarity, lightNow, momentOf, POSTS, seeing, showsLights, vesselTarget, objectTarget, type Post, type Target } from "../orders/clarity.ts";
import { carronadeIn } from "../orders/boat-guns.ts";
import { DAYLIGHT_LUX, skyLight } from "../weather/light.ts";
import { numberWords } from "./brief.ts";
import { skyPlace } from "../core/sky.ts";
import { lanternLit } from "../orders/lanterns.ts";
import { knownByLights } from "../orders/patrol-watch.ts";
import { nightSeen, type NightSeen } from "./night-seen.ts";
import { channelLights } from "../orders/channel-lead.ts";
import { cliffLights, cliffLightsSeen } from "../orders/cliff-watch.ts";
import { knownByName, nameOf, tagShown, type Known } from "../orders/known.ts";

/** Her letter for a page (T150), while it is shown; and her stage (T157). */
const tagged = (k: Known | undefined | null): { tag?: string; stage?: string } => {
  if (!k) return {};
  const t = tagShown(k), stage = k.kind === "vessel" ? `${k.named ? "named" : Object.keys(k.made ?? {}).sort().join(",")}|${k.supposed ?? ""}` : undefined;
  return { ...(t ? { tag: t } : {}), ...(stage !== undefined ? { stage } : {}) };
};
import { FLAGS, hoistsFlying } from "../orders/signals.ts";
import { canMakeOut } from "../orders/stages.ts";
import { struckLabel } from "../orders/struck-known.ts";
import { herFireShort } from "./her-fire.ts";
import { colours, type Nation } from "../orders/colours.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { closestToWind } from "../crew/helmsman.ts";
import { rollAt } from "../sailing/roll.ts";
import { pitchAt } from "../sailing/pitch.ts";
import { createShip, isSet } from "../ship/ship.ts";
import { heightsOf } from "../ship/heights.ts";
import { THAMES } from "../ship/classes/thames.ts";
import { TWO_DECKER_ID } from "../ship/two-decker.ts";
import { trimToWind } from "../sailing/trim.ts";
import { fleetKnown, fleetShips } from "../orders/picket-fleet.ts";
import { LOST, veil } from "../weather/visibility.ts";
import type { ObjectKind } from "../objects/objects.ts";
import type { SailStage, TrimGroupId, TrimMode } from "../ship/types.ts";
import { perceive, type CaptainView } from "./view.ts";
import { postOf, stationOf, upTheShrouds, type Where } from "../orders/cabin.ts";
import { doubtOf, reckonedOf } from "../orders/dead-reckoning.ts";
import type { Study } from "../orders/study.ts";
import { harmWords } from "./text.ts";
import { toLatLon } from "../core/geo.ts";
import { spread } from "../core/regions.ts";
import { streamAt } from "../coast/streams.ts";

/** Her guns at the chase ports, from her guns' state. */
function chaseGuns(me: Vessel): OwnShip["chase"] {
  const st = me.guns?.state ?? {};
  return Object.entries(st).filter(([, s]) => s.chase && !s.shifting).map(([gun, s]) => ({ gun, port: s.chase!, out: s.stage === "run-out" }));
}

/** Her guns whose crews are at work on them (T142). */
function gunsWorked(world: World, me: Vessel): string[] {
  const st = me.guns?.state ?? {};
  return Object.entries(st).filter(([, s]) => s.busy || (s.readyAt !== undefined && s.readyAt > world.t)).map(([gun]) => gun);
}

export const POV_VERSION = 1;

export interface PovFrame {
  v: typeof POV_VERSION;
  /** Game time (s). */
  t: number;
  own: OwnShip;
  /**
   * The wind as felt on deck: from (deg true, by the compass), speed (m/s) and force; and over the deck as she moves (deg off the bow, + starboard; m/s);
   * and its mean speed in whole knots, the speed the slate's force is reckoned from (the deck's wind dial). `close`:
   * how close she lies to the true wind (deg off it) under the sail she carries, the master's figure (`closestToWind`),
   * 0 in a calm; the dial's zone of the points she cannot sail (T121). Absent in older recordings.
   */
  wind: { from: number; speed: number; force: number; apparentAngle: number; apparentSpeed: number; kn: number; close?: number };
  /** The sea: wave height (m), period (s), running from (deg true). */
  sea: { waveHeight: number; period: number; from: number };
  /** How far one can see in each of 16 directions from north, clockwise (m): the day's clear distance, or less through fog. */
  seeTo: number[];
  /** What is in sight from the deck, nearest first. */
  things: SeenThing[];
  /** What the masthead reports that the deck cannot see: her bearing (deg true), and how long she has been in sight, since first reported or since seen again (s). */
  reported: { id: string; name: string; bearing: number; ago: number; tag?: string; stage?: string }[];
  /** What was seen and is not now. */
  ghosts: Ghost[];
  /** Shot in flight, where seen: offset (m) and height above the sea (m). */
  shot: { dx: number; dy: number; z: number }[];
  /** Where shot fell or struck in the last seconds, where seen; a strike with what it struck and the ball's height (m), as the eye sees it strike. */
  /** `mark`: a hull strike as ruled, a hole or a scar, within the glass's range of us (T163): beyond it no mark is made out. */
  falls: { dx: number; dy: number; age: number; kind: "graze" | "splash" | "strike" | "earth"; part?: string; z?: number; mark?: "hole" | "scar" }[];
  /**
   * A gun of our boats' fired upon soldiers at a beach in the last seconds (orders/boat-guns.ts, T292): when, and where the boat lies from us (m). `flash`: the flash was in sight, in the dark or because the
   * boat is; heard in any case. And a vessel's gun fired with no ball, to call her friends' eyes to her flags (`signal`, orders/picket.ts): from her lee side forward. Absent when none has.
   */
  boatGuns?: { t: number; gun: "carronade" | "swivel" | "signal"; dx: number; dy: number; heading: number; flash: boolean }[];
  /** What the captain is told: the text game's view of the same beliefs. */
  told: CaptainView;
  /** Where he is (the-chart-table.md, model 1): on deck, below or aloft, and where he is going if he is on the ladder. */
  captain: { at: Where; to: Where | null; /** On the ladder: the game time he gets there (T152). */ arrives?: number; /** How far up the shrouds, 1 at the crosstrees (T312); absent on deck and below. */ up?: number; wounded?: true };
  /**
   * The sky as the deck sees it (night-and-boats.md, model 10): its light (lux), the sun's and the moon's places
   * (deg true, deg above the horizon) and how much of the moon is lit. Only in a level on a real date.
   */
  sky?: { lux: number; sun: { bearing: number; altitude: number }; moon: { bearing: number; altitude: number; lit: number } };
  /**
   * Lights the deck sees in the dark: a vessel's or a lantern's ashore, its offset (m east, m north), its height (m) and
   * how plainly. Named as the ship knows it (the user's UAT, 2026-12-17: knowledge, not sight): a vessel's by her name
   * once the ship's book has her by name, the friends' lantern once our watch has counted its signal; else "a light",
   * with no id. `range`: as the deck judges it (nm, `judgedRange`), or null.
   */
  lights?: { kind: "ship" | "lantern"; dx: number; dy: number; height: number; clarity: number; name: string; id?: string; range?: number | null }[];
  /**
   * A shore light our watch has reported and that does not show now, between its groups of flashes or once it has
   * stopped (the coordinator, 2026-12-18): the true bearing it was reported on (deg), how long since (s), its character
   * as reported ("three flashes") and its name as the ship knows it. For half an hour after it was last seen.
   */
  lightsSeen?: { id: string; name: string; bearing: number; ago: number; character: string }[];
  /** On a coast (the-coast.md, CS11): where the land sheet (sent once, present/land.ts) lies from her, and the tide's height. */
  land?: LandPlace;
  /** The pilot's marks on the land that can be made out now (landmarks.ts): in his channel alone, where the sextant and the chart are on deck too; none in the dark. */
  landmarks?: LandmarkSeen[];
  /** The landmarks are those of a harbour looked into, which is so called: no chart and no sextant are brought on deck for them. */
  harbour?: string;
  /** The same in the dark, to be drawn and nothing else: the page neither names them nor lets the glass or the sextant find them. */
  landShapes?: LandmarkSeen[];
  /**
   * On a coast: where the master reckons she is (lat, lon), for the page to lay off the charted shore from it (the
   * user's UAT, 2026-12-17: at night the coast is drawn as the captain knows it, from the chart and his reckoning).
   * `doubt` is the master's own estimate of how far out he may be (m, to the nearest ten): the bound he says aloud,
   * "within two miles", never worked from the truth (dead-reckoning.ts, `doubtOf`).
   */
  reckoned?: { lat: number; lon: number; doubt?: number };
  /** On a coast: the last cast and when, and the chart's depth where the master has her, for the slate (soundings.ts, T220). */
  soundings?: string[];
  /** Among the French fleet by night (the-false-lights.md): the signals as the deck sees them, and the midshipman's slate. In that level alone. */
  night?: NightSeen;
  /** Her anchors in use as the captain knows them: the slate's lines, and the cables and buoys the deck draws (A11). */
  anchors?: AnchorsSeen;
  /** A painting of what he sees at this moment, for the page to show while the clock stands still, by its name among the stills (picket-words.ts). */
  painting?: string;
  /** With an enemy fast alongside or coming at us to board: the people on both decks, as he sees them (deck-seen.ts, B9). In those levels alone. */
  fight?: DeckSeen;
  /** With `--boarding`: the ropes between us and a ship close aboard, as he sees them (ropes-seen.ts, B9). Absent when there are none. */
  ropes?: RopesSeen;
}

export interface OwnShip {
  /** The shape the page draws her from (`src/ship/shape.ts`): her class. */
  shape: string;
  name: string;
  /** Heading by the compass (deg), speed through the water (m/s), turning (deg/s). */
  heading: number;
  speed: number;
  turning: number;
  /** Heel (deg, + to starboard) and her roll about it in a seaway (deg). */
  heel: number;
  roll: number;
  /** Her pitch in a seaway (deg, + bow up; pitch.md). Absent in older recordings. */
  pitch?: number;
  /** Rudder (deg, + turns her to starboard). */
  rudder: number;
  /** Height of eye on her quarterdeck and at her masthead (m). */
  eye: number;
  masthead: number;
  trim: Record<TrimGroupId, { brace: number; mode: TrimMode }>;
  sails: OwnSail[];
  /** Spars carried away, by section id. */
  lost: string[];
  /** Her own hoists flying: their place and flags. */
  hoists: HoistSeen[];
  /** Her nation, whose pennant she wears at the masthead, and the colours she shows (none, or false ones). */
  nation: Nation;
  colours: Nation | null;
  /**
   * Her guns standing at the chase ports (chasers.md; T17), each with whether it is run out there: what the
   * captain sees of his own deck. A gun being hauled to or from a chase port is in neither list until it is there.
   */
  chase: { gun: string; port: "bow" | "stern"; out: boolean }[];
  /**
   * The guns whose crews are at work on them (T142): casting loose, loading, running out, or laying her (run out
   * loaded and not yet primed and pointed). What the captain sees of his own deck: on the page they stand to the gun.
   */
  working: string[];
  /** Men brought off a beach by loads and aboard now (T252, ferry.ts), as counted up the side. Absent: none. */
  brought?: number;
  /** Her boats that are off her deck, by id: in the water, or stove and gone. Absent: every one is aboard. */
  boatsOut?: string[];
  /**
   * The heading she is steered for (deg, whole), for the ribbon of bearings (the user's UAT, 2026-12-17; T165): the
   * captain's compass course, or the master's aim (full and by, the wind less the angle she lies at; keeping station,
   * chasing, alongside, under way, held off by cut braces). Absent hove to, at anchor, in irons, or with a helm held.
   */
  course?: number;
  /** Whose the course is (T165): the captain's ordered compass course, or the master's own steering. */
  courseBy?: "captain" | "master";
  /** The master's steering in a word, for under his mark on the ribbon (T165): "full and by", "station", "chase"... */
  steering?: string;
}

export interface OwnSail {
  id: string;
  stage: SailStage;
  reef: number;
  lost: boolean;
  split: boolean;
  /** Its sheets let go, or it is shaking: canvas flogging. */
  flogging: boolean;
}

export interface HoistSeen {
  place: string;
  flags: string[];
  /** What each flag looks like, in order from the top. */
  looks: { colors: string[]; pattern: string; pendant?: boolean }[];
}

export interface SeenThing {
  id: string;
  /** A vessel (a ship, or anything under way of her own), a boat of ours, or a mark. */
  kind: "vessel" | "mark";
  /** As our people speak of it; a sail not known by name is "a strange sail". */
  name: string;
  /** One of a number together, whose name is over another of them: none is written for her. */
  mute?: true;
  /** Her letter (T150), while she is a stranger: what the page writes for her name. */
  tag?: string;
  /** How far she is made out (T157): named, the stages made out, the name supposed; the page holds her words until it changes. */
  stage?: string;
  /** Her state if she has struck, as our people know it (T154): "struck", "prize", "ruled beaten". */
  struck?: string;
  /** What to draw: a class's shape, a sea object's kind, or "sail" for a sail not made out. */
  shape: string;
  /** Offset from our ship (m east, m north), and its heading (deg true). */
  dx: number;
  dy: number;
  heading: number;
  /** Its height (m): her truck, or the object's. */
  height: number;
  /** How clearly the deck sees it (0 to 1), how plain through the air (what the picture fades by), and metres of it below the horizon. */
  clarity: number;
  air: number;
  hidden: number;
  /** The range the deck judges it at (nm, rounded the coarser the further off: `judgedRange`), or null when hull down. Never the true range. */
  range: number | null;
  /**
   * A boat of ours lying alongside on her boat rope (T122, the user's UAT): the side of us she lies on. Her people know
   * it; it is not a thing to be made out. She is in the frame however little of her shows over the rail.
   */
  alongside?: "larboard" | "starboard";
  /** A boat of ours in tow astern of us (T289): her people know it, and she is in the frame by night as by day. */
  towed?: true;
  /** Who are in her or getting in, as she lies there: "the four getting in" (seats.ts). */
  doing?: string;
  /**
   * A boat: how she goes, under sail, under oars (pulled), or lying on her oars; and how many oars she pulls, by her crew
   * (T167, the user's UAT: "Jolly boat shows no sail apparently while at sea").
   */
  boat?: { going: "sail" | "oars" | "lying"; oars: number; /** Alongside on the dry sand, her people up out of her (dry-boat.ts). */ empty?: true; /** What each side does, where they are not both pulling (T288). */ sides?: Sides; /** How many are in her beside her crew, and who; whether they are getting in or out; and that she is held at the sand for it (T288, in-the-boat.ts). */ aboard?: number; who?: "soldiers" | "passengers"; getting?: "in" | "out"; held?: true; /** The carronade is in her bow; and how many swivels are on her rails, for a raid (T292). */ carronade?: true; swivels?: number };
  /** The colours she shows, when made out (model 4). */
  colours?: Nation;
  /** A vessel whose rig is made out: her heel, her yards and which sails are set (by sail id); her flags. */
  heel?: number;
  trim?: Partial<Record<TrimGroupId, number>>;
  set?: string[];
  hoists?: HoistSeen[];
  /**
   * What the captain made out of her through the glass, while it holds (orders/study.ts; the user's UAT, 2026-12-17): her
   * course to the nearest point (deg), her speed to the half knot, her sails in words (null too far to tell), her harm in
   * words once held on her long enough, and when the study was made (s).
   */
  study?: { course: number; speedKn: number; sails: string | null; harm?: string; looks?: string; fired?: string; t: number };
}

export interface Ghost {
  id: string;
  name: string;
  /** Her letter (T150), while she is a stranger: what the page writes for her name. */
  tag?: string;
  /** How far she is made out (T157): named, the stages made out, the name supposed; the page holds her words until it changes. */
  stage?: string;
  kind: "vessel" | "mark";
  /** Her state if she had struck when last seen (T154). */
  struck?: string;
  shape: string;
  /** Where it was last seen, from where the ship is now (m east, m north), and how long ago (s). */
  dx: number;
  dy: number;
  ago: number;
  /** The centre of the region she may be in now, by the watch's last figure (m east, m north from the ship), and its spread along and across her course (m, one standard deviation). */
  cx: number;
  cy: number;
  course: number | null;
  along: number;
  across: number;
}

/** Directions in which the frame says how far one can see. */
const RAYS = 16;

const darkShapes = (world: World): Pick<PovFrame, "landShapes"> => { const shapes = landShapes(world); return shapes ? { landShapes: shapes } : {}; };

export function captainFrame(world: World, me: Vessel = ours(world)): PovFrame {
  const env = envOf(world), ship = me.ship, sight = sightOf(world, me), night = nightOf(world, me);
  // The jolly boat's light in sight, that is where she is; and one of our boats that is out of the water is nowhere on it: no mark of where she was "last seen 489 min ago" (the user's play, and an independent player's, 2027-01-01).
  const lit = new Set((night.lights ?? []).map((l) => l.id)), inboard = (id: string) => me === ours(world) && !!me.boats?.boats[id] && !world.ships.some((v) => v.id === id);
  sight.ghosts = sight.ghosts.filter((g) => !lit.has(g.id) && !inboard(g.id));
  const app = apparentWind(ship, env.wind, streamAt(world, ship)); // the wind felt on deck, as she moves over the ground
  return tidy({
    v: POV_VERSION,
    t: world.t,
    own: ownShip(world, me),
    wind: { from: env.wind.dir, speed: env.wind.speed, force: perceive(world).wind.force, apparentAngle: app.awa, apparentSpeed: app.aws, kn: Math.round(toKnots(world.wind.meanSpeed)), close: closestToWind(me.crew.weatherliness.closeHauledTwa, env) },
    sea: { waveHeight: world.sea.waveHeight, period: wavePeriod(world.sea.waveHeight), from: world.wind.meanDir },
    seeTo: Array.from({ length: RAYS }, (_, i) => seeTo(world, me, (i * 360) / RAYS)),
    ...sight,
    told: perceive(world),
    captain: { at: stationOf(world).at, to: stationOf(world).moving?.to ?? null, ...(stationOf(world).moving ? { arrives: stationOf(world).moving!.arrives } : {}), ...(upTheShrouds(world) > 0 ? { up: upTheShrouds(world) } : {}), ...(world.wounded ? { wounded: true as const } : {}) },
    ...night,
    ...(world.coast ? { land: landPlace(world)!, reckoned: reckonedLatLon(world) } : {}),
    ...(world.channel ? { landmarks: landmarksSeen(world)!, ...darkShapes(world) } : world.look ? { landmarks: landmarksSeen(world)!, harbour: world.look.name } : {}),
    ...(world.coast && soundingLines(world).length ? { soundings: soundingLines(world) } : {}),
    anchors: anchorsSeen(world, me),
    ...(world.picket && seenInTheGlass(world).shows ? { painting: seenInTheGlass(world).shows! } : {}),
    ...((world.nightFleet || world.patrol || world.cliff) && me === ours(world) ? { night: nightSeen(world)! } : {}),
    ...fightOf(world, me),
    ...ropesOf(world, me),
  });
}

const fightOf = (world: World, me: Vessel): Pick<PovFrame, "fight"> => { const fight = me === ours(world) ? deckSeen(world) : null; return fight ? { fight } : {}; };

const ropesOf = (world: World, me: Vessel): Pick<PovFrame, "ropes"> => { const ropes = me === ours(world) ? ropesSeen(world) : null; return ropes ? { ropes } : {}; };

/** A study through the glass as the frame carries it: course to the point, speed to the half knot, harm in words. */
function studySeen(s: Study): NonNullable<SeenThing["study"]> {
  return {
    course: norm360(Math.round(s.course / POINT) * POINT), speedKn: Math.round(s.speedKn * 2) / 2, sails: s.sails,
    ...(s.harm !== undefined ? { harm: harmWords(s.harm) } : {}), ...(s.looks ? { looks: s.looks } : {}), t: s.t,
  };
}

/** Where the master reckons she is, as a latitude and longitude on the coast's sheet (the frame keeps four places: about ten metres). */
function reckonedLatLon(world: World): { lat: number; lon: number; doubt: number } {
  const g = toLatLon(world.coast!.origin, reckonedOf(world));
  return { lat: g.lat, lon: g.lon, doubt: Math.round(doubtOf(world) / 10) * 10 };
}

/** How long a shore light no longer showing is remembered in the frame (s): the next group shows within ten minutes. */
const REMEMBER_LIGHT = 30 * 60;

/** The sky, and the lights the deck sees by night, in a level on a real date; nothing otherwise. */
function nightOf(world: World, me: Vessel): Pick<PovFrame, "sky" | "lights" | "lightsSeen"> {
  if (world.epoch === undefined) return {};
  const ms = momentOf(world), s = skyLight(world.origin, ms, world.overcast), sun = skyPlace("sun", ms, world.origin);
  const sky = { lux: s.lux, sun: { bearing: sun.bearing, altitude: s.sun }, moon: { bearing: s.moon.bearing, altitude: s.moon.altitude, lit: s.moon.fraction } };
  const at = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, postFor(world, me)) };
  const lights: NonNullable<PovFrame["lights"]> = [];
  const look = (kind: "ship" | "lantern", x: number, y: number, height: number, known: { id: string; name: string } | null, range?: number | null, carries = LANTERN_RANGE) => {
    const c = lightClarity(world, at, { x, y, range: carries, height });
    if (c > 0) lights.push({ kind, dx: x - me.ship.x, dy: y - me.ship.y, height, clarity: c, ...(known ?? { name: "a light" }), ...(range !== undefined ? { range } : {}) });
  };
  for (const v of world.ships) {
    if (v === me || !showsLights(v)) continue;
    const k = me.known?.list[v.id], named = k ? knownByName(world, me, v.id) : false;
    look("ship", v.ship.x, v.ship.y, heightsOf(v.cls).eye, k && (named || knownByLights(world, v.id)) ? { id: v.id, name: nameOf(world, k) } : null, judgedRange(world, me, v.id));
  }
  // Lanterns on the cliff path, a few feet apart where there are two or three together (cliff.ts); the jolly boat's blue light.
  if (world.cliff) for (const p of cliffLights(world)) look("lantern", p.x, p.y, p.height, p.known, undefined, p.range);
  // The jolly boat's at the bar and the friends' on the white rock, that we go out between (channel-lead.ts): known for what they are.
  for (const l of channelLights(world)) look("lantern", l.x, l.y, l.height, { id: l.id, name: l.name });
  // The friends' lantern is theirs once our watch has counted its signal: the flashes the orders said to look for.
  const lightsSeen: NonNullable<PovFrame["lightsSeen"]> = world.cliff ? cliffLightsSeen(world) : [];
  for (const l of world.lanterns ?? []) {
    const known = l.watch?.reported === l.flashes ? { id: l.id, name: l.name } : null, before = lights.length;
    if (lanternLit(l, world.t)) look("lantern", l.x, l.y, l.height, known);
    // Not showing now: remembered where the watch reported it, for half an hour.
    const w = l.watch;
    if (lights.length === before && w?.reported !== undefined && w.bearing !== undefined && w.at !== undefined && world.t - w.at <= REMEMBER_LIGHT) {
      lightsSeen.push({ id: l.id, name: known?.name ?? "a light", bearing: w.bearing, ago: world.t - w.at, character: `${numberWords(w.reported)} flash${w.reported === 1 ? "" : "es"}` });
    }
  }
  return { sky, ...(lights.length ? { lights } : {}), ...(lightsSeen.length ? { lightsSeen } : {}) };
}

/**
 * Every number to four decimals (a tenth of a millimetre, a ten-thousandth of a degree): so the
 * frame is the same wherever on the sea the ship lies, not only to the last bit of a float.
 */
function tidy<T>(x: T): T {
  if (typeof x === "number") return (Number.isInteger(x) ? x : Math.round(x * 1e4) / 1e4) as T;
  if (Array.isArray(x)) return x.map(tidy) as T;
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, tidy(v)])) as T;
  return x;
}

function ownShip(world: World, me: Vessel): OwnShip {
  const { ship, cls } = me, h = heightsOf(cls);
  const roll = rollAt(world.t, cls, ship, envOf(world, ship), me.id), pitch = pitchAt(world.t, cls, ship, envOf(world, ship), me.id);
  return {
    shape: cls.id, name: ship.name,
    heading: ship.heading, speed: ship.u, turning: (ship.r * 180) / Math.PI,
    heel: ship.heel, roll: roll.amplitude ? roll.angle : 0, pitch: pitch.amplitude ? pitch.angle : 0,
    rudder: ship.rudder,
    eye: h.eye, masthead: h.masthead,
    trim: Object.fromEntries(Object.entries(ship.trim).map(([g, t]) => [g, { brace: t.brace, mode: t.mode }])) as OwnShip["trim"],
    sails: cls.sails.map((s) => {
      const st = ship.sails[s.id]!;
      return { id: s.id, stage: st.stage, reef: st.reef, lost: st.lost, split: st.split, flogging: st.stage === "flying" || !!st.letFly };
    }),
    lost: Object.entries(ship.sectionsLost).filter(([, l]) => l).map(([id]) => id),
    hoists: hoistsOf(world, me),
    nation: me.nation ?? "british",
    colours: colours(me),
    chase: chaseGuns(me),
    working: gunsWorked(world, me),
    ...(broughtUp(world) ? { brought: broughtUp(world) } : {}),
    ...(boatsOut(world, me).length ? { boatsOut: boatsOut(world, me) } : {}),
    ...courseOf(world, me),
  };
}

/** Those off her deck: from the moment she takes the water, on her falls still, to the moment she leaves it; and one that is stove. */
const boatsOut = (world: World, me: Vessel): string[] => Object.entries(me.boats?.boats ?? {})
  .filter(([id, b]) => b.stage === "afloat" || b.stage === "stove" || (b.stage !== "stowed" && world.ships.some((v) => v.id === id))).map(([id]) => id);

/** Those brought off who are up the side, and not in the launch astern. */
const broughtUp = (world: World): number => (soldiersOf(world)?.ferried?.aboard ?? 0) - inLaunch(world);

/** The orders under which the master steers for a heading of his own from moment to moment, and his word for each (T165). */
const MASTER_STEERS: Record<string, string> = {
  "keep-station": "station", "lay-aboard": "alongside", "make-for": "make for", "round": "the mark", "bring-to": "bring to",
  "match-course": "her course", "under-way": "under way", "make-for-port": "for port", "yaw-beyond": "yaw",
};

/**
 * The heading she is steered for (whole degrees), and whose it is (T165): the captain's compass course, or the master's
 * aim under his own steering. None hove to, at anchor, in irons, or with a helm or a turn held.
 */
function courseOf(world: World, me: Vessel): { course?: number; courseBy?: "captain" | "master"; steering?: string } {
  const helm = me.crew.helm.order, spec = me.order?.spec;
  if (spec?.kind === "heave-to" || lyingFast(me)) return {};
  if (!(me.crew.manoeuvre && !me.crew.manoeuvre.done) && inIrons(me.ship, envOf(world, me.ship), me.crew.weatherliness.closeHauledTwa)) return {};
  const deg = (x: number) => Math.round(((x % 360) + 360) % 360) % 360;
  const word = spec?.kind === "chase" ? (spec.how === "pursue" ? "chase" : spec.how) : spec ? MASTER_STEERS[spec.kind] : undefined;
  // Keeping the wind (full and by, by the wind): the mean wind less the angle she lies at, moving with the wind.
  if (helm.kind === "wind") return { course: deg(world.wind.meanDir - helm.twa), courseBy: "master", steering: word ?? (helm.full ? "full and by" : "by the wind") };
  if (helm.kind !== "course") return {};
  if (word) return { course: deg(helm.heading), courseBy: "master", steering: word };
  if (helm.off) return { course: deg(helm.heading), courseBy: "master", steering: "held off" };
  return { course: deg(helm.heading), courseBy: "captain" };
}

function hoistsOf(world: World, v: Vessel): HoistSeen[] {
  return hoistsFlying(v, world.t).map((x) => ({ place: x.place, flags: [...x.flags], looks: x.flags.map((id) => { const f = FLAGS[id]; return { colors: [...f.colors], pattern: f.pattern, ...(f.pendant ? { pendant: true } : {}) }; }) }));
}

/** What guns are in a boat of ours: the carronade in the launch when it is shipped, and the swivels in a boat that is on a raid. */
function gunsIn(world: World, id: string): { carronade?: true; swivels?: number } {
  const b = ours(world).cls.boats?.find((x) => x.id === id), r = world.raid;
  return { ...(b?.carronade && carronadeIn(world) ? { carronade: true as const } : {}), ...(b?.swivels && r?.boat === id && r.stage !== "over" ? { swivels: b.swivels } : {}) };
}

/** So long (s) the page is told of a round fired from a boat. */
const SHOWN_S = 5;

/** The corvette's last gun with no ball in it (orders/picket.ts), from a port on her lee side, well forward. */
function blankFired(world: World, me: Vessel, seen: (x: number, y: number, z: number) => boolean): NonNullable<PovFrame["boatGuns"]> {
  const t = world.picket?.blank, her = world.picket && world.ships.find((v) => v.id === world.picket!.her);
  if (t === undefined || !her || world.t - t >= SHOWN_S) return [];
  const lee = norm180(world.wind.meanDir - her.ship.heading) >= 0 ? -1 : 1, h = her.ship.heading, rad = Math.PI / 180, on = 0.28 * her.cls.hull.lwl, out = lee * her.cls.hull.beam / 2;
  const x = her.ship.x + on * Maths.sin(h * rad) + out * Maths.cos(h * rad), y = her.ship.y + on * Maths.cos(h * rad) - out * Maths.sin(h * rad);
  return [{ t, gun: "signal", dx: x - me.ship.x, dy: y - me.ship.y, heading: norm360(h + 90 * lee), flash: seen(x, y, 3) }];
}

/** Where the eye of this frame is: our captain's at the crosstrees when he is up there (the-captain-aloft.md), and any other's on deck. */
const postFor = (world: World, me: Vessel): Post => (me === ours(world) ? postOf(world) : "deck");

/** What the ship sees and knows, as the deck view needs it. */
function sightOf(world: World, me: Vessel): Pick<PovFrame, "things" | "reported" | "ghosts" | "shot" | "falls" | "boatGuns"> {
  const things: SeenThing[] = [], reported: PovFrame["reported"] = [], ghosts: Ghost[] = [];
  const at = me.ship, post = postFor(world, me);
  for (const o of world.objects) {
    if (o.motion?.state === "lashed") continue;
    const target = objectTarget(o), s = seeing(world, me, post, target);
    if (s.clarity <= 0) continue;
    things.push({ id: o.id, kind: o.motion ? "vessel" : "mark", name: o.name, shape: o.kind satisfies ObjectKind, dx: o.x - at.x, dy: o.y - at.y, heading: o.heading, height: o.height, clarity: s.clarity, air: s.air, hidden: s.hidden, range: judgedRange(world, me, o.id, post) });
  }
  for (const v of world.ships) {
    if (v === me) continue;
    // Our boat on her boat rope (T122): marked where she lies and on which side, seen or not over the rail.
    const rope = ropeOf(me, v.id) ?? (heldAtSide(v) ? boatOfficerOf(v)!.work!.side! : null);
    const target = vesselTarget(v), s0 = seeing(world, me, post, target);
    const o = boatOfficerOf(v), towed = o?.duty === "in-tow" && o.towedBy === me.id;
    const s = (rope || towed) && s0.clarity <= 0 ? { ...s0, clarity: 1, air: Math.max(s0.air, 1), hidden: 0 } : s0;
    if (s.clarity <= 0) continue;
    const named = knownByName(world, me, v.id);
    const k = me.known?.list[v.id];
    // A strange sail is drawn as far as she is made out (model 4): a plain sail, then her rig.
    const rig = named || k?.made?.rig !== undefined;
    const base: SeenThing = {
      // A stranger whose light alone shows in the dark is "a light" (the user's UAT, 2026-12-17): nothing says she is a sail.
      id: v.id, kind: "vessel", name: named ? (k ? nameOf(world, k) : v.cls.boat ? `the ${v.ship.name}` : v.ship.name) : s.hull <= 0 && s.light > 0 && !knownByLights(world, v.id) ? "a light" : k ? nameOf(world, k) : "a strange sail",
      shape: rig ? v.shape ?? v.cls.id : "sail", dx: v.ship.x - at.x, dy: v.ship.y - at.y, heading: v.ship.heading, height: target.height,
      clarity: s.clarity, air: s.air, hidden: s.hidden, range: judgedRange(world, me, v.id, post),
      ...tagged(k),
    };
    const struck = struckLabel(world, v, me);
    if (struck) base.struck = struck;
    if (v.cls.boat) {
      const { count, who, getting } = inHer(world, v), o = boatOfficerOf(v);
      base.boat = { ...boatGoing(world, v), ...(rig && who ? { aboard: count, who, ...(getting ? { getting } : {}) } : {}), ...(o?.work?.sand || o?.landing?.stage === "beached" ? { held: true as const } : {}), ...(rig ? gunsIn(world, v.id) : {}), ...(crewOut(world, v.id) ? { empty: true as const } : {}) };
    }
    // Her colours: as last read of a strange sail; of one known by name, when they can be read now.
    const flown = named ? (colours(v) !== null && canMakeOut(world, me, post, v, "colours") ? colours(v) : null) : (k?.made?.colours?.nation ?? null);
    if (flown) base.colours = flown;
    if (rig) {
      base.heel = v.ship.heel;
      base.trim = Object.fromEntries(Object.entries(v.ship.trim).map(([g, t]) => [g, t.brace]));
      base.set = v.cls.sails.filter((x) => isSet(v.ship.sails[x.id]!)).map((x) => x.id);
      const flying = hoistsOf(world, v);
      if (flying.length) base.hoists = flying;
    }
    if (k?.studied) {
      base.study = studySeen(k.studied);
      // What she last fired, a short line under the study (T161).
      const fired = herFireShort(world, v);
      if (fired && me === ours(world)) base.study.fired = fired;
    }
    if (towed) base.towed = true;
    if (rope) { base.alongside = rope.y > 0 ? "starboard" : "larboard"; const doing = sideWords(world, v.id); if (doing) base.doing = doing; }
    things.push(base);
  }
  // A struck vessel's own boat coming across (T168): seen as a small thing on the water is, under oars.
  for (const b of herBoatsSeen(world)) {
    const s = seeing(world, me, post, { id: "", x: b.x, y: b.y, height: 1 });
    if (s.clarity <= 0) continue;
    things.push({
      id: b.id, kind: "vessel", name: b.name, shape: "cutter", dx: b.x - at.x, dy: b.y - at.y, heading: b.heading, height: 1,
      clarity: s.clarity, air: s.air, hidden: s.hidden, range: s.hidden < 1 ? byEye(Maths.hypot(b.x - at.x, b.y - at.y) / NAUTICAL_MILE) : null,
      boat: { going: b.going, oars: HER_BOAT_OARS },
    });
  }
  things.push(...fleetThings(world, me, post));
  things.sort((a, b) => Maths.hypot(a.dx, a.dy) - Maths.hypot(b.dx, b.dy) || (a.id < b.id ? -1 : 1));
  const seenIds = new Set(things.map((t) => t.id));
  for (const k of Object.values(me.known?.list ?? {}).sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (seenIds.has(k.id)) continue;
    if (k.masthead) { reported.push({ id: k.id, name: nameOf(world, k), bearing: k.last.bearing, ago: Math.max(0, world.t - (k.again ?? k.first.t)), ...tagged(k) }); continue; }
    // A mark out of sight is still where the ship knows it, whatever hid it: fog, the dark, the distance or her own sails.
    ghosts.push(ghostOf(world, me, k));
  }
  const seenPoint = (x: number, y: number, z: number) => clarity(world, me, post, { id: "", x, y, height: Math.max(1, z) }) > 0;
  const shot = (world.gunnery?.flights ?? []).filter((f) => seenPoint(f.flight.x, f.flight.y, f.flight.z)).map((f) => ({ dx: f.flight.x - at.x, dy: f.flight.y - at.y, z: f.flight.z }));
  const falls = (world.gunnery?.effects ?? []).filter((e) => seenPoint(e.x, e.y, 3)).map((e) => ({
    dx: e.x - at.x, dy: e.y - at.y, age: world.t - e.t, kind: e.kind,
    ...(e.kind === "strike" && e.part ? { part: e.part } : {}), ...(e.kind === "strike" && e.z !== undefined ? { z: e.z } : {}),
    ...(e.kind === "strike" && e.mark && Maths.hypot(e.x - at.x, e.y - at.y) <= holesSeenWithin(true) ? { mark: e.mark } : {}),
  }));
  const boat = world.raid?.boatGuns && world.ships.find((v) => v.id === world.raid!.boat), night = lightNow(world) < DAYLIGHT_LUX;
  const boatGuns: NonNullable<PovFrame["boatGuns"]> = boat ? world.raid!.boatGuns!.shots.filter((s) => world.t - s.t < SHOWN_S).map((s) => ({
    t: s.t, gun: s.gun, dx: boat.ship.x - at.x, dy: boat.ship.y - at.y, heading: boat.ship.heading, flash: night || seenPoint(boat.ship.x, boat.ship.y, 2),
  })) : [];
  boatGuns.push(...blankFired(world, me, seenPoint));
  return { things, reported, ghosts, shot, falls, ...(boatGuns.length ? { boatGuns } : {}) };
}

/** The fleet that the corvette was the lookout of (picket-fleet.ts): each ship of it that can be seen, drawn no further than she has been made out, with one name over the nearest. */
function fleetThings(world: World, me: Vessel, post: Post): SeenThing[] {
  const known = fleetKnown(world), made = known === "ships" || known === "line";
  const seen = fleetShips(world).map((f) => ({ f, s: seeing(world, me, post, f) })).filter((x) => x.s.clarity > 0).sort((a, b) => rangeTo(me.ship, a.f) - rangeTo(me.ship, b.f));
  if (!seen.length) return [];
  // Under topsails and jib, braced as the wind has it on their course: a far sail too, which would be seen on edge with her yards square.
  const heading = seen[0]!.f.heading, trim = createShip(THAMES, { name: "", heading }); trimToWind(trim, THAMES, norm180(world.wind.meanDir - heading));
  const braces = Object.fromEntries(Object.entries(trim.trim).map(([g, t]) => [g, t.brace])), set = ["fore-topsail", "main-topsail", "mizzen-topsail", "jib"];
  return seen.map(({ f, s }, i) => ({
    id: f.id, kind: "vessel", name: known === "line" ? "ships of the line" : made ? "large ships" : seen.length > 1 ? "strange sails" : "a strange sail", shape: !made ? "sail" : f.line ? TWO_DECKER_ID : THAMES.id,
    dx: f.x - me.ship.x, dy: f.y - me.ship.y, heading: f.heading, height: f.height, clarity: s.clarity, air: s.air, hidden: s.hidden,
    range: s.hidden < heightsOf(THAMES).eye ? byEye(rangeTo(me.ship, f) / NAUTICAL_MILE) : null, ...(i ? { mute: true as const } : {}), trim: braces, ...(made ? { heel: 0, set } : {}),
  }));
}

function ghostOf(world: World, me: Vessel, k: Known): Ghost {
  const ago = world.t - k.last.t;
  // From where the master reckons she is now: the same reckoning placed it when it was last seen.
  const here = me === ours(world) ? reckonedOf(world) : { x: me.ship.x, y: me.ship.y };
  const dx = k.last.x - here.x, dy = k.last.y - here.y;
  const v = world.ships.find((x) => x.id === k.id);
  const shape = k.kind === "mark" ? (world.objects.find((o) => o.id === k.id)?.kind ?? "can") : v && knownByName(world, me, k.id) ? v.shape ?? v.cls.id : "sail";
  const struck = v ? struckLabel(world, v, me) : undefined;
  const base = { id: k.id, name: nameOf(world, k), kind: k.kind, shape, dx, dy, ago, ...tagged(k), ...(struck ? { struck } : {}) };
  const { along, across } = spread(k.last.range, ago, k.figure?.speedKn ?? null, k.kind === "mark");
  if (k.kind === "mark" || !k.figure) return { ...base, cx: dx, cy: dy, course: null, along, across };
  const run = k.figure.speedKn * KNOT * (world.t - k.figure.t), c = (k.figure.course * Math.PI) / 180;
  return { ...base, cx: dx + Maths.sin(c) * run, cy: dy + Maths.cos(c) * run, course: k.figure.course, along, across };
}

/** How far one can see from `me` along a bearing (m): where the veil reaches the eye's threshold, searched by halves. */
function seeTo(world: World, me: Vessel, bearing: number): number {
  const vis = world.visibility, clear = vis?.clear ?? 4 * 1852;
  if (!vis?.fog) return clear;
  const ux = Maths.sin((bearing * Math.PI) / 180), uy = Maths.cos((bearing * Math.PI) / 180), { x, y } = me.ship;
  const tau = (d: number) => veil(vis, world.t, x, y, x + ux * d, y + uy * d);
  if (tau(clear) < LOST) return clear;
  let lo = 0, hi = clear;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (tau(mid) < LOST) lo = mid; else hi = mid;
  }
  return lo;
}

/** The period of the sea for a wave height (s): as the god view gives it (a fully developed sea). */
function wavePeriod(h: number): number {
  return Math.max(2, 3.6 * Math.sqrt(Math.max(0.1, h)));
}

/** For tests and the page: the compass name of a bearing, as the frame's numbers are read. */
export const bearingName = compassName;
/** The posts the frame's sight is taken from. */
export const FRAME_POSTS = POSTS;
export type { Target };
