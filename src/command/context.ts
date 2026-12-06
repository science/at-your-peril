/**
 * What the parser may refer to: the sail plans the ship's class has, and the marks the captain
 * can see. Built from the captain's perceived situation, never from the truth.
 */
import type { World } from "../orders/world.ts";
import { perceive } from "../present/view.ts";
import { exerciseObjects } from "../exercise/exercise.ts";
import { nameKey } from "../objects/objects.ts";
import { ours } from "../orders/world.ts";

export interface MarkRef {
  id: string;
  name: string;
  aliases: string[];
}

export interface ParseContext {
  presets: string[];
  marks: MarkRef[];
  /** The vessel to be laid aboard, when a boarding is in hand: "lay her aboard" means her. */
  quarry?: string;
}

/**
 * The context for the captain's orders now: from what he can see, never the truth. The marks of
 * the trial in hand come first, then the rest nearest first. A name two marks share ("the mark
 * boat" on the working-up board) goes to the first; the others keep only the names that are
 * theirs alone ("narrows mark boat"), so every name in the context means one mark.
 */
export function contextFor(world: World): ParseContext {
  const aliases = (id: string) => world.objects.find((o) => o.id === id)?.aliases ?? [];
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
    return { id: m.id, name: name!, aliases: rest };
  });
  // Working up: the rendezvous is in the captain's orders, so it can be named out of sight.
  const rv = world.board && !marks.some((m) => m.id === "rendezvous") ? world.objects.find((o) => o.id === "rendezvous") : undefined;
  if (rv) {
    const names = [rv.name, ...rv.aliases].filter((n) => !claimed.has(nameKey(n)));
    if (names.length) marks.push({ id: rv.id, name: names[0]!, aliases: names.slice(1) });
  }
  const quarry = ex?.kind === "board" && !ex.result && !ex.progress.taken && marks.some((m) => m.id === ex.boarding.vessel) ? ex.boarding.vessel : undefined;
  return quarry ? { presets: Object.keys(ours(world).cls.presets), marks, quarry } : { presets: Object.keys(ours(world).cls.presets), marks };
}
