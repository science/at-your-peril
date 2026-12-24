/**
 * Which pictures the rooms are shown in. The finished ones, made from the renders by an image model (docs/design/scenes-in-pictures.md, "Finished
 * pictures over the rendered room"), are the game's look (the user, 2026-12-23); `?look=plain` shows the rooms as they were rendered.
 * A talk is told in paintings from beginning to end (the user, 2026-12-24; docs/design/the-stills.md). `&ashby=0` has it in the live room, and `&ashby=1` there
 * with Mr Ashby in his chair, from which the paintings were made.
 */
export function lookOf(query: URLSearchParams): { finished: boolean; ashby: boolean; stills: boolean } {
  const finished = query.get("look") !== "plain";
  return { finished, ashby: finished && query.get("ashby") === "1", stills: finished && query.has("talk") && !["0", "1"].includes(query.get("ashby") ?? "") };
}
