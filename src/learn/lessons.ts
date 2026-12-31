/**
 * The lessons (docs/design/learning-the-ropes.md): each a small piece of sea with one new thing to do in it, and a plain end. Any of them may be begun, left,
 * passed over or taken again, in any order.
 */
export interface Lesson {
  id: string;
  title: string;
  /** What it is about, for the menu: a few words. */
  about: string;
}

/** In the order in which each thing is wanted. */
export const LESSONS: readonly Lesson[] = Object.freeze([]);

/** The level that a lesson is, by name. */
export const lessonLevel = (id: string): string => `learn-${id}`;
