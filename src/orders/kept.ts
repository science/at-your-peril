/**
 * The captain's orders that want an outcome, kept until it is reached (docs/design/orders-as-aims.md, A1; T247).
 *
 * An order to a boat or about an anchor is not finished with when it has been given: what the captain wanted is kept here, with
 * the officer who has charge of it, when it was ordered, and when it was last seen to move. A newer order about the same boat, or
 * about the anchors, takes the older one's place. How each stands is judged from the world and not from here
 * (`seeing-done.ts`), and so is what the officer does when it is stuck.
 *
 * Kept too, though nobody ordered it: a boat of ours on her way back of herself (`own`), so that "she's on her way back to us
 * already" is said only of one that is getting nearer.
 */
import type { AnchorId } from "../ship/ground-tackle.ts";
import type { OfficerRole } from "./findings.ts";
import type { PrizeStep } from "./prizes.ts";
import type { OrderSpec } from "./types.ts";
import type { World } from "./world.ts";

/** The anchors are one matter, whichever is spoken of. */
export const ANCHORS = "anchors";

export interface KeptAim {
  /** What it is about: a boat's id, or ANCHORS. */
  about: string;
  /** A boat alongside; a boat doing as she was signalled; an anchor let go as soon as its cable is bent; the anchor weighed once her head is turned (turn-first.ts); she herself pulled to the pilot's line before sail is set (to-the-line.ts); her berth shifted (shift-berth.ts); an anchor carried out as soon as the launch is free for it. */
  want: "alongside" | "told" | "let-go" | "weigh" | "on-the-line" | "lay-out" | "moor" | "shift";
  /** What she was signalled to do. */
  step?: PrizeStep;
  /** Or the prize she was signalled to take possession of. */
  prize?: string;
  /** The anchor to be let go, or carried out; where to; and that it is to haul her off the ground. */
  anchor?: AnchorId;
  where?: { bearing: number; distance: number; way?: string };
  hauls?: true;
  /** The course her head is to be turned to first (deg true), the orders that wait till she is free, and when the cable was last hove in on (s). */
  heading?: number;
  then?: OrderSpec[];
  short?: number;
  /** Moored with her head out (moor.ts): the sweeps ordered out for it, and since when they have been turning her (s). */
  sweeps?: true;
  turning?: number;
  /** She lay at her anchor already, and only her head is to be turned. */
  turnOnly?: true;
  /** The nearest they have brought her head to it (deg); `turning` is since then. */
  nearest?: number;
  owner: OfficerRole;
  at: number;
  /** Nobody ordered it: she is coming back of herself. */
  own?: true;
  /** The captain said "quietly": nothing is to be heard or seen from far off (loudness.ts). */
  quiet?: true;
  /** The nearest she has been to the ship since (m), and when she was last seen to gain anything on that. */
  best?: number;
  moved: number;
}

/** The aim in hand about a boat or the anchors, if there is one. */
export function aimAbout(world: World, about: string): KeptAim | undefined {
  return world.kept?.find((a) => a.about === about);
}

/** An aim kept, in place of any older one about the same thing. */
export function keepAim(world: World, aim: Omit<KeptAim, "at" | "moved">): KeptAim {
  dropAim(world, aim.about);
  const kept: KeptAim = { ...aim, at: world.t, moved: world.t };
  (world.kept ??= []).push(kept);
  return kept;
}

/** Reached, belayed, or overtaken: no longer in hand. */
export function dropAim(world: World, about: string): void {
  if (!world.kept) return;
  world.kept = world.kept.filter((a) => a.about !== about);
  if (!world.kept.length) delete world.kept;
}
