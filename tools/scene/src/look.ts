/**
 * Which pictures the rooms are shown in. The finished ones, made from the renders by an image model (docs/design/scenes-in-pictures.md, "Finished
 * pictures over the rendered room"), are the game's look (the user, 2026-12-23); `?look=plain` shows the rooms as they were rendered.
 * `&ashby=1`, on trial, has Mr Ashby seen in his chair, who was only made for the finished room; `&ashby=2` has him with his face to the captain (ashby.ts).
 */
export function lookOf(query: URLSearchParams): { finished: boolean; ashby: boolean; faces: boolean } {
  const finished = query.get("look") !== "plain";
  return { finished, ashby: finished && query.get("ashby") === "1", faces: finished && query.get("ashby") === "2" };
}
