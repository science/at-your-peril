/** The lessons' names alone, in their order, for a page that must not bring the game in with them (tools/site/src/asked.ts; test/site/shell.test.ts). The lessons are in lessons.ts. */
export const LESSON_IDS: readonly string[] = ["talk", "buoy", "sail", "tack", "stop", "chart", "strange", "guns", "alongside", "boarding"];
/** A lesson's level, by which it is begun. */
export const lessonLevel = (id: string): string => `learn-${id}`;
