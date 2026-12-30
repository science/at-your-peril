/** A press of the mouse that was already on its way when the thing came up under it was meant for something else, and does nothing (the user, 2026-12-30). A key, or a program, is taken at once. */
export function unhurried(act: () => void): (e: MouseEvent) => void { const born = performance.now(); return (e) => { if (!e.detail || performance.now() - born > 350) act(); }; }
