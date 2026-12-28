/** Mr Ashby's last words are partly what he says in his chair, and partly his going. Where he is drawn in it, the first is told with him there, and the rest when he has gone. */
const GOES = /\bgets up\b|his wine, standing|^Mr Ashby takes Captain Pendarves/;

/** Which paragraph his going begins with; past the last, if he does not go. */
export function goingFrom(said: readonly string[]): number {
  // Got up and gone to the window, he is still there. And where he gets up in the first thing told, that is told with him there: there would be nothing to tell before it.
  const at = said.findIndex((p) => GOES.test(p) && !/gets up, and goes to the window/.test(p));
  return at < 0 ? said.length : Math.max(1, at);
}
