/** The far ground is kept on a fan of lines from the inn (T208): so many lines over so many degrees, and along each so many places, closer together near at hand. */
export const COLS = 641, ROWS = 150, FAN = 96, NEAR = 1100, FAR = 16000;
/** How far off the `r`th place of a line is (m). */
export function reach(r: number): number { return NEAR * (FAR / NEAR) ** (r / (ROWS - 1)); }
