/**
 * What the parser may refer to: the sail plans the ship's class has, and the marks the captain
 * can see. Built from the captain's perceived situation, never from the truth.
 */
import { knownByName, knownOf, madeWords, nameOf } from "../orders/known.ts";
import type { World } from "../orders/world.ts";
import { perceive } from "../present/view.ts";
import { exerciseObjects } from "../exercise/exercise.ts";
import { nameKey } from "../objects/objects.ts";
import { isOurs, ours } from "../orders/world.ts";
import { trackedVessel, vesselNames } from "../orders/tracked.ts";
import { gunTarget } from "../orders/firing.ts";

export interface MarkRef {
  id: string;
  name: string;
  aliases: string[];
  /** A sail whose name nobody aboard knows: her id is no name she answers to (the-captains-view.md, model 3). */
  unnamed?: true;
}

export interface ParseContext {
  presets: string[];
  marks: MarkRef[];
  /** The vessel to be laid aboard, when a boarding is in hand: "lay her aboard" means her. */
  quarry?: string;
  /** The marks in sight that are vessels (a hoy, a cutter): the ones a station can be kept on. */
  vessels?: string[];
  /** The vessel the master keeps station on, if he does: after the quarry, "her" means her. */
  kept?: string;
  /** The sail most lately sighted and not lost: "what do you make of her?" after "Sail ho!" (playtest 2026-12-11). */
  sighted?: string;
  /** What the guns are laid on (the cask, the ship engaged): "fire at her" means it. */
  gunTarget?: string;
  /**
   * The vessels the watch knows by name, in sight or not (her name without "the", lower case, to her
   * id), and the vessel "her" means in a question about one: the vessel in hand, else the only one.
   * Absent: the vessels in sight.
   */
  watch?: { names: Record<string, string>; her?: string };
  /** Our own boats away, and the prizes we have taken: an order addressed to one of them is answered as such (addressee.ts). */
  ours?: { boats: string[]; prizes: string[] };
}

/**
 * The context for the captain's orders now: from what he can see, never the truth. The marks of
 * the trial in hand come first, then the rest nearest first. A name two marks share ("the mark
 * boat" on the working-up board) goes to the first; the others keep only the names that are
 * theirs alone ("narrows mark boat"), so every name in the context means one mark.
 */
export function contextFor(world: World): ParseContext {
  // A sea object's other names; another ship answers to her bare name too ("the cutter", "cutter").
  // A sail whose name the ship does not know answers to "the sail" and "the stranger", never to her name (the-captains-view.md, model 3).
  const me = ours(world), book = me.known;
  const strange = (id: string) => !knownByName(world, me, id) && world.ships.some((v) => v.id === id);
  const made = (id: string) => { const k = knownOf(me, id); return k ? madeWords(world, k) : []; };
  const aliases = (id: string) => strange(id) ? ["sail", "strange sail", "stranger", ...made(id)]
    : world.objects.find((o) => o.id === id)?.aliases ?? world.ships.slice(1).filter((v) => v.id === id).map((v) => v.ship.name);
  const ex = world.exercise;
  const inHand = new Set(ex && !ex.result ? exerciseObjects(ex) : []);
  const seen = perceive(world).marks;
  const ordered = [...seen.filter((m) => inHand.has(m.id)), ...seen.filter((m) => !inHand.has(m.id))];
  const claimed = new Set<string>();
  const marks = ordered.map((m) => {
    const names = [m.name, ...aliases(m.id)];
    const own = names.filter((n) => !claimed.has(nameKey(n)));
    for (const n of names) claimed.add(nameKey(n));
    const [name, ...rest] = own.length ? own : names;
    return { id: m.id, name: name!, aliases: rest, ...(strange(m.id) ? { unnamed: true as const } : {}) };
  });
  // What the ship knows and the deck cannot see now (the masthead's reports, what was lost in fog) can be named too, so
  // that an order about it is answered with what is known of it (the-captains-view.md, model 3).
  for (const k of Object.values(book?.list ?? {})) {
    // A vessel out of sight is named however she was lost (T27: dropped below the horizon, not only into fog).
    if (k.deck || marks.some((m) => m.id === k.id) || (k.lostAt === undefined && !k.masthead && k.kind !== "vessel")) continue;
    const names = [nameOf(world, k), ...aliases(k.id)].filter((n) => !claimed.has(nameKey(n)));
    for (const n of names) claimed.add(nameKey(n));
    if (names.length) marks.push({ id: k.id, name: names[0]!, aliases: names.slice(1), ...(strange(k.id) ? { unnamed: true as const } : {}) });
  }
  // Working up: the rendezvous is in the captain's orders, so it can be named out of sight.
  const rv = world.board && !marks.some((m) => m.id === "rendezvous") ? world.objects.find((o) => o.id === "rendezvous") : undefined;
  if (rv) {
    const names = [rv.name, ...rv.aliases].filter((n) => !claimed.has(nameKey(n)));
    if (names.length) marks.push({ id: rv.id, name: names[0]!, aliases: names.slice(1) });
  }
  const quarry = ex?.kind === "board" && !ex.result && !ex.progress.taken && marks.some((m) => m.id === ex.boarding.vessel) ? ex.boarding.vessel : undefined;
  const ctx: ParseContext = { presets: Object.keys(ours(world).cls.presets), marks };
  if (quarry) ctx.quarry = quarry;
  const vessels = marks.filter((m) => trackedVessel(world, m.id)).map((m) => m.id);
  if (vessels.length) ctx.vessels = vessels;
  const kept = ours(world).crew.station?.vessel;
  if (kept && marks.some((m) => m.id === kept)) ctx.kept = kept;
  const laid = gunTarget(world);
  if (laid) ctx.gunTarget = laid.id;
  const names = vesselNames(world), ids = [...new Set(Object.values(names))], st = ours(world).crew;
  const her = st.station?.vessel ?? st.herCourse?.vessel ?? (st.task?.kind === "alongside" ? st.task.vessel : null) ?? (ids.length === 1 ? ids[0]! : null);
  if (ids.length) ctx.watch = her ? { names, her } : { names };
  const latest = Object.values(book?.list ?? {}).filter((k) => k.lostAt === undefined && world.ships.some((v) => v.id === k.id)).sort((a, b) => b.first.t - a.first.t)[0];
  // Nothing in the book yet (the game's first moment): the nearest vessel in sight.
  const near = vessels.map((id) => world.ships.find((v) => v.id === id)).filter((v) => !!v).sort((a, b) => Math.hypot(a!.ship.x - me.ship.x, a!.ship.y - me.ship.y) - Math.hypot(b!.ship.x - me.ship.x, b!.ship.y - me.ship.y))[0];
  if (latest) ctx.sighted = latest.id;
  else if (near) ctx.sighted = near.id;
  // Our boats and our prizes: an order addressed to one is answered as such (addressee.ts).
  const boats = world.ships.filter((v) => v !== me && isOurs(world, v)).map((v) => v.id);
  const prizes = world.convoy?.vessels.filter((x) => x.state === "taken").map((x) => x.id) ?? [];
  if (boats.length || prizes.length) ctx.ours = { boats, prizes };
  return ctx;
}

/** "Her", no vessel named: the quarry, then the vessel kept station on, then the only vessel in sight. */
export function herVessel(ctx: ParseContext): string | undefined {
  return ctx.quarry ?? ctx.kept ?? (ctx.vessels?.length === 1 ? ctx.vessels[0] : undefined);
}

/**
 * The master's question when the vessel meant is not plain ("her" with several in sight, or a name
 * none in sight answers to): he names the vessels he can see, so the captain can name one.
 */
export function whichVessel(ctx: ParseContext, sir = true): string {
  const names = (ctx.vessels ?? []).map((id) => ctx.marks.find((m) => m.id === id)?.name ?? id);
  const s = sir ? ", sir" : "";
  if (names.length === 0) return `I see no vessel hereabouts${s}.`;
  if (names.length === 1) return `Which vessel${s}? I see only ${names[0]}.`;
  return `Which vessel${s}, ${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}?`;
}

/**
 * Kinds of vessel the captain might name ("go after the ketch"): in words read only after Jev, one
 * of these with no vessel in sight answering to it is a vessel not seen, and he asks which.
 */
export const VESSEL_KINDS = /\b(?:ketch|brig|brigantine|schooner|sloop|cutter|lugger|hoy|yawl|snow|barque|bark|xebec|felucca|polacre|corvette|frigate|privateer|merchantman|indiaman|galliot|galley|pinnace|smack|prize|chasse maree)\b/;
