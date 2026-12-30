/**
 * The white rock glimpsed by night (docs/design/the-pilots-channel.md; the user, 2026-12-29: "periodically showing faintly in the dark, and mostly invisible").
 * It is about new moon, and there is cloud about. When a gap in it comes over the land the starlight falls on the rock, which the birds have whitened, with
 * the surf white at its foot, and it can be made out for as long as the gap is over it: from the pool through the glass in most gaps, from the bar hardly ever.
 *
 * The gaps are worked from the game time and the night's own number (`Channel.clouds`), and draw nothing from the world's dice. This is for the captain to find:
 * nobody speaks of it unasked. It is not "the marks seen" (channel-sight.ts): one mark, by moments, is no line to steer by, and nothing else here reads it.
 * The figures are ESTIMATES, chosen for how often and how long it shows.
 */
import { fixedDraw } from "../coast/period-chart.ts";
import { lightNow, seeing } from "./clarity.ts";
import { ours, type World } from "./world.ts";

/** The night is down: under this light (lux) the twilight shows nothing more of the land. The end of nautical twilight. */
const NIGHT_DOWN = 0.01;
/** One gap at most in each of these (s), and none in so many of them. */
const SPELL = 270, NONE = 0.12;
/** How long a gap is over the land, and how long it takes to open and to close (s). */
const LASTS = { least: 25, most: 65 }, OPENS = 9;
/** How clear the poorest gap is, the best being 1. */
const POOREST = 0.4;
/** How far off the rock is made out in the clearest gap (m), through the glass and with the naked eye. */
const REACH = { glass: 2600, eye: 720 };
/** So faint, the captain may see that something is there; more than this, and its bearing can be taken (0 to 1). */
const MADE_OUT = 0.1;
/** A good gap, and no rare one: what the officers reckon upon. */
const TYPICAL = 0.8;

export interface Glimpse {
  /** How plainly it shows, through the glass and with the naked eye (0 to 1, where 1 is as pale as it could be close to). */
  glass: number;
  eye: number;
  /** When this gap began to open (game time, s). */
  since: number;
}

/** The gap over the land at a time: when it began, and how clear it is just now (0 to 1). Null with none. */
function gapAt(t: number, night: number): { since: number; clear: number } | null {
  const n = Math.floor(t / SPELL), draw = (salt: number) => fixedDraw(n, night, salt);
  if (draw(41) < NONE) return null;
  const lasts = LASTS.least + (LASTS.most - LASTS.least) * draw(42), since = n * SPELL + (SPELL - lasts) * draw(43), into = Math.min(t - since, since + lasts - t);
  if (into <= 0) return null;
  const k = Math.min(1, into / OPENS);
  return { since, clear: (POOREST + (1 - POOREST) * draw(44)) * k * k * (3 - 2 * k) };
}

/** The rock as it shows from our deck in the dark just now; null when nothing is to be seen of it, by day, and with no channel. */
export function rockGlimpse(world: World): Glimpse | null {
  const c = world.channel, rock = c?.marks.find((m) => m.kind === "rock");
  if (!c || !rock || lightNow(world) >= NIGHT_DOWN) return null;
  const gap = gapAt(world.t, c.clouds ?? 0);
  if (!gap) return null;
  const me = ours(world), d = Math.hypot(rock.x - me.ship.x, rock.y - me.ship.y);
  // What the air and the land between leave of it, the dark apart.
  const air = seeing(world, me, "deck", { id: rock.id, x: rock.x, y: rock.y, height: rock.top }, false).clarity;
  const shows = (reach: number) => Math.max(0, 1 - d / (reach * gap.clear)) * air, glass = shows(REACH.glass);
  return glass > 0 ? { glass, eye: shows(REACH.eye), since: gap.since } : null;
}

/** It can be made out through the glass, and a bearing taken of it. */
export const rockSeen = (world: World): boolean => (rockGlimpse(world)?.glass ?? 0) >= MADE_OUT;

/** From here it is made out in the better gaps at least: worth the watching for. */
export function rockInReach(world: World): boolean {
  const rock = world.channel?.marks.find((m) => m.kind === "rock"), me = ours(world).ship;
  return !!rock && Math.hypot(rock.x - me.x, rock.y - me.y) < REACH.glass * TYPICAL * (1 - MADE_OUT);
}
