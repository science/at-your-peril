/**
 * What is answered on deck to the orders of the false lights (docs/design/the-false-lights.md): a night signal made back to
 * the French, a cask put over, the corvette's hail, the slate read, and who would be taken in by us from where we lie.
 */
import type { DeckIntent } from "../orders/directive.ts";
import { compassWords, describeRelative, norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo } from "../core/relative.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { addGuns, caskOver, counterfeit, keepBetween, type SignalAnswer } from "../orders/night-signals.ts";
import { flagship, followers, type Meaning } from "../orders/night-fleet.ts";
import { betterPlace, weSee, wouldBelieve } from "../orders/night-fleet-watch.ts";
import { answerCorvette, corvette } from "../orders/night-hunter.ts";
import { ours, type World } from "../orders/world.ts";
import { guess, MEANS, ships } from "../present/fleet-night-words.ts";

type NightSignal = Extract<DeckIntent, { kind: "night-signal" }>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const guns = (n: number) => `${numberWords(n)} gun${n === 1 ? "" : "s"}`;
const rocketsLeft = (n: number) => (n === 0 ? "That is the last of our rockets." : `${cap(numberWords(n))} rocket${n === 1 ? "" : "s"} left.`);
const reads = (m: Meaning | undefined) => (m ? `: ${MEANS[m]}` : "");

function signalWords(r: SignalAnswer): string {
  if (!r.ok) switch (r.why) {
    case "no fleet": return "There's no one here to signal so, sir.";
    case "busy": return "The last is still making, sir.";
    case "no rockets": return "We have no rockets left, sir. It must be lanterns, and they are not seen much over a mile. (two lanterns and two guns)";
    case "not on the slate": return `I haven't their signal for that on the slate, sir${r.means ? ` (${MEANS[r.means]})` : ""}. We could try a number and see what they do. (send up a rocket and fire two guns)`;
    default: return "There's no signal just made to add it to, sir: they'd hear it for a gun by itself.";
  }
  if (r.added) return `${r.guns === 1 ? "One gun more" : cap(guns(r.guns) + " more")}, aye aye, sir${reads(r.means)}.`;
  const what = r.call === "rocket" ? `A rocket${r.guns ? `, and ${guns(r.guns)} after it` : ""}` : r.call === "lanterns" ? `Two lanterns together${r.guns ? `, and ${guns(r.guns)}` : ""}` : `${cap(guns(r.guns))}, and no light first`;
  return `${what}, aye aye, sir${reads(r.means)}.${r.lies !== undefined ? ` But they can't lie so near the wind: ${compassWords(r.lies)} is the best they'll do of it.` : ""}${r.call === "rocket" ? ` ${rocketsLeft(r.rockets)}` : ""}`;
}

function slateWords(world: World): string {
  const n = world.nightFleet!, w = n.watch, known = Object.entries(w.learned).sort(([a], [b]) => Number(a) - Number(b));
  const lines = known.map(([g, m]) => `${guns(Number(g))}, ${MEANS[m]}`);
  const last = [...w.slate].reverse().find((l) => l.by === "admiral");
  const seen = followers(world).filter((v) => weSee(world, v)), me = ours(world).ship, a = w.admiral;
  const going = seen.filter((v) => Math.abs(norm180(v.ship.heading - a.course)) > 30);
  const said = [
    lines.length ? `${cap(lines.join("; "))}.` : "Nothing yet that I can read, sir: we want to see what they do after one.",
    last ? `His last was ${guns(last.guns)}, ${ago((world.t - last.t) / 60)}${w.learned[last.guns] ? "" : ", and I can't say yet what it means"}.` : "",
    `Their admiral bears ${compassWords(bearingTo(me, a))}, ${weSee(world, flagship(world)) ? `${guess(eye(rangeTo(me, a)))} off` : "by reckoning, for I've lost his lights"}, and steers ${compassWords(a.course)}.`,
    seen.length ? `In sight: ${seen.sort((x, y) => rangeTo(me, x.ship) - rangeTo(me, y.ship)).map((v) => `the ${v.ship.name}, ${compassWords(bearingTo(me, v.ship))}, ${guess(eye(rangeTo(me, v.ship)))}`).join("; ")}.` : "None of the others is in sight.",
    going.length ? `Going another way than he is: ${ships(going.map((v) => v.ship.name), 6)}.` : "",
    corvette(world) && weSee(world, corvette(world)!) ? `The corvette is ${describeRelative(norm180(bearingTo(me, corvette(world)!.ship) - me.heading))}, ${guess(eye(rangeTo(me, corvette(world)!.ship)))}.` : "The corvette is out of sight.",
    `${cap(numberWords(n.rockets))} rockets, sir, and ${numberWords(n.casksLeft)} casks.`,
  ];
  return said.filter(Boolean).join(" ");
}
const ago = (m: number) => (m < 1.5 ? "a minute ago" : `${numberWords(Math.round(m))} minutes ago`);
const eye = (m: number) => (m >= 0.95 * NAUTICAL_MILE ? Math.max(1, Math.round((2 * m) / NAUTICAL_MILE) / 2) : Math.max(0.1, Math.round((10 * m) / NAUTICAL_MILE) / 10));

function whoWords(world: World): string {
  const who = wouldBelieve(world, ours(world).ship), p = betterPlace(world);
  const now = who.length ? `${cap(ships(who.map((v) => v.ship.name), 6))}, I think, sir: from there we lie on much the same bearing as he does, and they can't tell his lanterns so far off.` : "None that we can see, sir. Either they are near enough to tell his three lanterns, or we don't lie on a line with him.";
  const go = p ? ` ${who.length ? "We should have" : "There would be"} ${numberWords(p.n)}${who.length ? "" : " of them"} if we were ${guess(eye(p.nm * NAUTICAL_MILE))} ${compassWords(p.bearing)} of where we are now, as they lie. (put us between them and their admiral)` : who.length ? " I see no better place within a mile and a half." : "";
  return now + go;
}

export function nightSignalAnswer(world: World, o: NightSignal): string {
  if (!world.nightFleet) return "First lieutenant: There's no fleet about us to be deceived, sir.";
  if (o.what === "slate") return `Signal midshipman: ${slateWords(world)}`;
  if (o.what === "who") return `First lieutenant: ${whoWords(world)}`;
  if (o.what === "between") {
    const r = keepBetween(world, o.target);
    return `Master: ${r.ok ? `${r.name ? `Between the ${r.name} and their admiral,` : "In line with their admiral for as many of them as I can, this side of him or beyond,"} aye aye, sir. I'll work her in and keep her there.` : r.name ? `I can't see the ${r.name}, sir.` : "I can't do that, sir."}`;
  }
  if (o.what === "cask") {
    const r = caskOver(world);
    return `First lieutenant: ${!r.ok ? (r.why === "none" ? "The casks are all gone, sir." : "There's no use in it now, sir.") : `A cask over the side with a lantern on it, aye aye, sir. ${r.left ? `${cap(numberWords(r.left))} left.` : "That's the last."}`}`;
  }
  return `Signal midshipman: ${signalWords(o.what === "add" ? addGuns(world, o.guns ?? 1) : counterfeit(world, o))}`;
}

/** The corvette's hail answered in French. */
export function hailAnswer(world: World): string {
  const r = answerCorvette(world);
  if (r === "not hailed") return "There's no one hailing us, sir.";
  if (r === "none") return "None of us has the French for it, sir.";
  return r.how === "fluent" ? `Aye aye, sir. ${r.who} answers her: the brig Aimable Rose, with powder for the fleet, and has she seen the admiral?` : `Aye aye, sir. ${r.who} answers her, in such French as he has.`;
}
