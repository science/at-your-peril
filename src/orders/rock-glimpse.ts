/**
 * The light on the white rock by night (docs/design/the-pilots-channel.md; the user, 2026-12-29: "just very faint visibility with periodic faint top
 * illumination ... faint and mostly invisible"). It is about new moon, and there is cloud about. When a gap in it comes over the land the starlight falls on the
 * top of the rock, which the birds have whitened. Every two to four minutes, for some tens of seconds, it can be seen in the glass, all the way out to the bar.
 *
 * It is for the captain's own eye: with the mill dark on the sky above it he may keep the two in line on his way out. No bearing of it is to be had, nobody
 * speaks of it, and it is not "the marks seen" (channel-sight.ts): the officers steer by nothing here. Only the page reads it (present/landmarks.ts).
 *
 * The gaps are worked from the game time and the night's own number (`Channel.clouds`), and draw nothing from the world's dice. The figures are ESTIMATES,
 * chosen for how often and how long it shows, and for the pictures.
 */
import * as Maths from "../core/maths.ts";
import { fixedDraw } from "../coast/period-chart.ts";
import { lightNow, seeing } from "./clarity.ts";
import { ours, type World } from "./world.ts";

/** The night is down: under this light (lux) the twilight shows nothing more of the land. The end of nautical twilight. */
const NIGHT_DOWN = 0.01;
/** One gap in each of these (s), beginning no later in it than so: from one to the next is two minutes at the least and four at the most. */
const SPELL = 180, LATEST = 60;
/** How long a gap is over the land, and how long it takes to open and to close (s). */
const LASTS = { least: 25, most: 55 }, OPENS = 9;
/** How clear the poorest gap is, the best being 1. */
const POOREST = 0.7;
/** How far off the light on it would be lost in the clearest gap (m), in the glass and with the naked eye. The rock is seven degrees broad in the glass at the bar: it fades slowly. */
const REACH = { glass: 6000, eye: 720 };

/** How plainly the light shows, in the glass and with the naked eye (0 to 1, where 1 is as pale as it could be close to). */
export interface Glimpse { glass: number; eye: number }

/** How clear the gap over the land is at a time (0 to 1); 0 with none. */
function gapAt(t: number, night: number): number {
  const n = Math.floor(t / SPELL), draw = (salt: number) => fixedDraw(n, night, salt);
  const lasts = LASTS.least + (LASTS.most - LASTS.least) * draw(42), into = t - n * SPELL - LATEST * draw(43), k = Math.max(0, Math.min(1, into / OPENS, (lasts - into) / OPENS));
  return (POOREST + (1 - POOREST) * draw(44)) * k * k * (3 - 2 * k);
}

/** The light on the rock as it shows from our deck in the dark just now; null when there is none, by day, and with no channel. */
export function rockGlimpse(world: World): Glimpse | null {
  const c = world.channel, rock = c?.marks.find((m) => m.kind === "rock");
  if (!c || !rock || lightNow(world) >= NIGHT_DOWN) return null;
  const gap = gapAt(world.t, c.clouds ?? 0);
  if (gap <= 0) return null;
  const me = ours(world), d = Maths.hypot(rock.x - me.ship.x, rock.y - me.ship.y);
  // What the air and the land between leave of it, the dark apart.
  const air = seeing(world, me, "deck", { id: rock.id, x: rock.x, y: rock.y, height: rock.top }, false).clarity;
  const shows = (reach: number) => Math.max(0, 1 - d / reach) * gap * air, glass = shows(REACH.glass);
  return glass > 0 ? { glass, eye: shows(REACH.eye) } : null;
}
