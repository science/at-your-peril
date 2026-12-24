/**
 * Which pictures the rooms are shown in. The finished ones, made from the renders by an image model (docs/design/scenes-in-pictures.md, "Finished
 * pictures over the rendered room"), are the game's look (the user, 2026-12-23); `?look=plain` shows the rooms as they were rendered.
 * `&ashby=1`, on trial, has Mr Ashby seen in his chair, who was only made for the finished room;
 * `&ashby=3` is the way the user chose on 2026-12-23: he is seen from behind in the live room, and the talk goes on in staged stills (stills.ts).
 */
export function lookOf(query: URLSearchParams): { finished: boolean; ashby: boolean; stills: boolean } {
  const finished = query.get("look") !== "plain";
  return { finished, ashby: finished && ["1", "3"].includes(query.get("ashby") ?? ""), stills: finished && query.get("ashby") === "3" };
}
