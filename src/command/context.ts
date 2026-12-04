/**
 * What the parser may refer to: the sail plans the ship's class has, and the marks the captain
 * can see. Built from the captain's perceived situation, never from the truth.
 */
import type { World } from "../orders/world.ts";
import { perceive } from "../present/view.ts";

export interface MarkRef {
  id: string;
  name: string;
  aliases: string[];
}

export interface ParseContext {
  presets: string[];
  marks: MarkRef[];
}

/** The context for the captain's orders now: from what he can see, never the truth. */
export function contextFor(world: World): ParseContext {
  const aliases = (id: string) => world.objects.find((o) => o.id === id)?.aliases ?? [];
  return {
    presets: Object.keys(world.cls.presets),
    marks: perceive(world).marks.map((m) => ({ id: m.id, name: m.name, aliases: [...aliases(m.id)] })),
  };
}
