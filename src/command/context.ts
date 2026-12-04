/**
 * What the parser may refer to: the sail plans the ship's class has, and the marks the captain
 * can see. Built from the captain's perceived situation, never from the truth.
 */
export interface MarkRef {
  id: string;
  name: string;
  aliases: string[];
}

export interface ParseContext {
  presets: string[];
  marks: MarkRef[];
}
