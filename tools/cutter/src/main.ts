/**
 * The cutter in the surf (docs/design/the-cutter-game.md), played by itself. The rules are in src/exercise/cutter and know nothing of this page: here are the
 * keys, the picture, the words, and the reckoning at the end.
 *
 * For a picture or a demonstration: ?sea=heavy&seed=3 begins at once; &officer=careful has a scripted officer play it; &handover=90 gives the helm back to you then; &at=95 runs it on to that second first;
 * &hold stops it there; &astern looks over the shoulder. &log=12:s,20:w,22:d+,24:d- plays those keys at those seconds (d+ pressed, d- let go), and `cutter.log`
 * in the browser's console is the log of the run being played, in the same form.
 */
import { bowToSea, inHand, lantern, nextOver, offSquare, startRun, STEP, stepRun, type Order, type Run } from "../../../src/exercise/cutter/run.ts";
import { officer, OFFICERS, type Officer } from "../../../src/exercise/cutter/players.ts";
import { reckon } from "../../../src/exercise/cutter/report.ts";
import { SEA_STATES, stepSeas, surfaceAt, type SeaName } from "../../../src/exercise/cutter/seas.ts";
import type { Stroke } from "../../../src/exercise/cutter/boat.ts";
import { between, stand, type Stood } from "./between.ts";
import { drawPlan } from "./plan.ts";
import { makeSound } from "./sound.ts";
import { makeView, showHelm } from "./view.ts";

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const view = makeView($("view") as HTMLCanvasElement), sound = makeSound();
const query = new URLSearchParams(location.search);

/** How the run stood a step before this one: the picture lies between the two. */
let was: Stood | null = null;
let run: Run | null = null, auto: ReturnType<typeof officer> | null = null, helm = 0, pending: Order[] = [], left = 0, last = 0, paused = false, ended = 0, hold = false, shownWords = -1, wordsAt = 0;
const held = new Set<string>(), look = { astern: 0, yaw: 0, pitch: 0 }, aim = { yaw: 0, pitch: 0 };
let asternWanted = false, log: string[] = [], script: { t: number; key: string }[] | null = null;

const newSeed = (): number => 1 + Math.floor(Math.random() * 99999);
function begin(sea: SeaName, seed: number): void {
  run = startRun(sea, seed); was = null; auto = null; helm = 0; pending = []; left = 0; ended = 0; paused = false; shownWords = -1; asternWanted = false;
  log = []; script = null; held.clear(); $("card").className = "gone"; document.body.className = "playing"; sound.start();
}

// The words, the oars, and what may be ordered.
const STROKES: readonly { stroke: Stroke; words: string; key: string }[] = [{ stroke: "back", words: "Back together", key: "Space" }, { stroke: "oars", words: "Oars", key: "S" }, { stroke: "give way", words: "Give way", key: "W" }, { stroke: "pull hard", words: "Pull hard", key: "W W" }];
function aimWords(r: Run): string {
  if (r.stage === "lights") return "Bring the two lights in one, the upper over the lower, and keep them so. When the lantern on the cliff stops, lie on your oars.";
  if (r.stage === "break" && lantern(r) && !r.left) return "The lantern is still on the cliff: lie on your oars when it stops. And look astern: count the seas in a set.";
  if (r.stage === "break") return r.left ? "" : "Lie here and look at the seas. When the last big one of a set has gone by, go in behind it.";
  if ((r.stage === "in" || r.stage === "out") && offSquare(r.boat) > 0.7) return "She lies across the sea. Get her end on, whichever end is nearest.";
  if (r.stage === "in") return bowToSea(r.boat) ? "Back her in. Pull to meet each big sea, bow square to it." : "Stern square to every sea. Back your oars before a big one reaches you, and pull in when it has gone under.";
  if (r.stage === "ashore") return r.bag === "adrift" ? "" : nextOver(r) ? "Put them over one at a time, in between the seas. Keep her end on." : bowToSea(r.boat) ? "Shove off, when the water is quiet." : "Turn her bow to seaward (hold A or D), and shove off.";
  if (r.stage === "out") return r.outer > 40 && r.boat.x < r.outer * 0.7 ? "Bow square to them. Lie inside the break while a set spends itself, and get the men's breath back." : "Bow square to them, and through it: pull hard.";
  return "";
}
function keysNow(r: Run): string[] {
  const k = ["<b>A D</b> her bow to larboard, starboard", `<b>Q</b> look ${bowToSea(r.boat) ? "at the beach" : "astern"}`];
  if (r.stage === "break" && r.hailed === null) k.push("<b>H</b> hail the friends");
  if (r.kedge) k.push("<b>K</b> cut the line"); else if (r.stage === "break" && r.kedges > 0) k.push("<b>K</b> let go the kedge");
  if (inHand(r) && nextOver(r) && r.bag !== "adrift") k.push(r.going ? "one is in the water" : `<b>F</b> put ${nextOver(r)!.name} over`);
  return k;
}
function paint(r: Run): void {
  const b = r.boat, words = $("words");
  if (shownWords !== r.said.length || performance.now() - wordsAt > 400) {
    shownWords = r.said.length; wordsAt = performance.now();
    const fresh = r.said.filter((s) => r.t - s.t < (s.words.length > 70 ? 9 : 6.5)).slice(-4);
    words.innerHTML = fresh.map((s) => `<p class="${s.loud ? "loud" : ""} ${s.who === "you" ? "you" : ""}">${s.who && s.who !== "you" ? `<i>${s.who[0]!.toUpperCase()}${s.who.slice(1)}</i>` : ""}${s.words}</p>`).join("");
    $("aim").innerHTML = `<p>${aimWords(r)}</p><p class="keys">${keysNow(r).join(" &nbsp; ")}</p>`;
    $("orders").innerHTML = STROKES.map((s) => `<span class="${b.stroke === s.stroke ? "on" : b.ordered === s.stroke ? "soon" : ""}">${s.words}<small>${s.key}</small></span>`).join("") + `<span class="breath" title="The men's breath"><i style="width:${Math.round(b.breath * 100)}%"></i><small>breath</small></span>${b.water > 60 ? `<span class="wet"><i style="width:${Math.min(100, Math.round(b.water / 19))}%"></i><small>water in her</small></span>` : ""}`;
    const choice = $("choice"), ask = r.bag === "adrift" && r.fetching === null;
    choice.hidden = !ask;
    if (ask) choice.innerHTML = "<p>The bag is going away along the shore in the backwash, with the letters in it.</p><p><b>1</b> Send Pascoe after it</p><p><b>2</b> Let it go, and keep every man by the boat</p>";
  }
}

const SEA_WORDS: Record<SeaName, string> = { easy: "The seas break two or three feet high, close in. A sound night to learn it.", moderate: "Four feet in the sets, breaking sixty yards out.", heavy: "Six feet in the sets, breaking a hundred yards out. The captain left it to you whether to go." };
function card(html: string, kind: string): void { $("card").innerHTML = `<div class="${kind}">${html}</div>`; $("card").className = ""; document.body.className = "resting"; ($("card").querySelector("button") as HTMLElement | null)?.focus(); }
const seasButtons = (): string => (Object.keys(SEA_STATES) as SeaName[]).map((s) => `<button data-sea="${s}"><b>${SEA_STATES[s].words}</b><span>${SEA_WORDS[s]}</span></button>`).join("");
function title(): void {
  run = null;
  card(`<h1>The Cutter</h1>
  <p>You are Mr Lisle, second lieutenant of the <i>Pelican</i>, and the captain has given you the cutter, eight oars, and four people who must be on that beach before the patrol comes back along the cliff. Brand has the steering oar, and puts it where you tell him.</p>
  <p>The danger is a sea from astern. If you run before it, it takes the boat along with it, the oar no longer bites, and she slews across and rolls over. Stop her, by backing your oars, and it goes under you. Then pull in on the back of it, before the next.</p>
  <ul><li><b>A D</b> her bow to larboard or starboard</li><li><b>W</b> give way; again, pull hard</li><li><b>S</b> oars: lie still. With A or D the oars turn her where she lies</li><li><b>Space</b> back together</li><li><b>Q</b> held, look over your shoulder</li><li><b>Mouse</b> look about &nbsp; <b>M</b> sound &nbsp; <b>P</b> pause</li></ul>
  <p class="small">She carries her way: give the order four or five seconds before you want it done.</p>
  <div class="seas">${seasButtons()}</div>`, "title");
}
function reckoning(r: Run): void {
  const k = reckon(r), min = Math.floor(r.t / 60), sec = Math.floor(r.t % 60);
  card(`<h1 class="${k.degree === "capsized" ? "bad" : ""}">${k.headline}</h1><div class="two"><div><p class="who">Mr Lisle, to the captain:</p>${k.account.map((p) => `<p>${p}</p>`).join("")}<p class="small">${SEA_STATES[r.sea.name].words}; ${min} minute${min === 1 ? "" : "s"} and ${sec} second${sec === 1 ? "" : "s"}. Night ${r.seed}.</p></div><canvas id="plan" width="460" height="640" aria-label="A plan of where she went"></canvas></div>
  <div class="again"><button data-again="same"><b>The same night again</b><span>R</span></button><button data-again="break"><b>The same, from outside the break</b><span>B</span></button><button data-again="new"><b>Another night, the same sea</b><span>N</span></button><button data-again="title"><b>Another sea</b><span>Esc</span></button></div>`, "end");
  drawPlan(document.getElementById("plan") as HTMLCanvasElement, r);
}

document.addEventListener("click", (e) => {
  const at = (e.target as HTMLElement).closest("button");
  if (!at) return;
  if (at.dataset["sea"]) begin(at.dataset["sea"] as SeaName, newSeed());
  else if (at.dataset["again"]) again(at.dataset["again"]);
});
function again(how: string): void {
  if (!run || how === "title") { title(); return; }
  begin(run.sea.name, how === "new" ? newSeed() : run.seed);
  if (how !== "break") return;
  // Brand has brought her in by the lights, as a careful man would, and gives her up to Mr Lisle where the seas are to be looked at.
  auto = officer("careful", run.seed);
  while (run.stage === "lights" && !run.finish) advance(run);
  auto = null; helm = 0; log.push(`${run.t.toFixed(2)}:handover`);
}

function press(key: string): void {
  if (key === "m") { sound.mute(!sound.muted); return; }
  if (!run) return;
  if (ended > 0 && run.finish && document.body.className === "resting") { if (key === "r") again("same"); if (key === "b") again("break"); if (key === "n") again("new"); if (key === "escape") title(); return; }
  if (key === "p") { paused = !paused; document.body.classList.toggle("paused", paused); return; }
  if (key === "r" && held.has("shift")) { again("same"); return; }
  const at = pending.findLast((o): o is Stroke => ["back", "oars", "give way", "pull hard"].includes(o)) ?? run.boat.ordered;
  if (key === "w" || key === "arrowup") pending.push(at === "give way" || at === "pull hard" ? "pull hard" : "give way");
  if (key === "s" || key === "arrowdown") pending.push("oars");
  if (key === " ") pending.push("back");
  if (key === "h") pending.push("hail");
  if (key === "k") pending.push("kedge");
  if (key === "f") pending.push("over");
  if (key === "1") pending.push("after it");
  if (key === "2") pending.push("let it go");
}
addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key) && document.body.className !== "resting") e.preventDefault();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  held.add(key); press(key);
  if (run && !run.finish) log.push(`${run.t.toFixed(2)}:${key === " " ? "space" : ["a", "d", "arrowleft", "arrowright"].includes(key) ? `${key === "a" || key === "arrowleft" ? "a" : "d"}+` : key}`);
});
addEventListener("keyup", (e) => { const key = e.key.toLowerCase(); held.delete(key); if (run && !run.finish && ["a", "d", "arrowleft", "arrowright"].includes(key)) log.push(`${run.t.toFixed(2)}:${key === "a" || key === "arrowleft" ? "a" : "d"}-`); });
addEventListener("blur", () => { held.clear(); if (run && !run.finish && !query.has("officer")) { paused = true; document.body.classList.add("paused"); } });
addEventListener("focus", () => { if (paused) { paused = false; document.body.classList.remove("paused"); } });
addEventListener("resize", () => view.resize());
addEventListener("mousemove", (e) => { aim.yaw = (e.clientX / innerWidth - 0.5) * 1.5; aim.pitch = -(e.clientY / innerHeight - 0.5) * 0.5; });
addEventListener("mousedown", (e) => { if (e.button === 2) asternWanted = true; });
addEventListener("mouseup", (e) => { if (e.button === 2) asternWanted = false; });
addEventListener("contextmenu", (e) => e.preventDefault());

function advance(r: Run): void {
  if (auto && r.t >= Number(query.get("handover") ?? Infinity)) auto = null;
  if (!auto) { scripted(r); steer(); }
  let orders = pending; pending = [];
  if (auto) { const i = auto(r); helm = i.helm; orders = [...(i.orders ?? [])]; }
  stepRun(r, { helm, orders });
}
/** The helm follows the keys at a man's pace, by the run's own time, so that a log plays the same again. */
function steer(): void { const want = (held.has("d") || held.has("arrowright") ? 1 : 0) - (held.has("a") || held.has("arrowleft") ? 1 : 0); helm += Math.max(-STEP * 3.2, Math.min(STEP * 3.2, want - helm)); }
function scripted(r: Run): void {
  while (script?.length && script[0]!.t <= r.t) { const { key } = script.shift()!; if (key.endsWith("+")) held.add(key[0]!); else if (key.endsWith("-")) held.delete(key[0]!); else press(key === "space" ? " " : key); }
}
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (!run) { idle(dt); return; }
  const r = run;
  if (!paused && !hold) {
    for (left += dt; left >= STEP; left -= STEP) { was = stand(r); if (!r.finish) advance(r); else { ended += STEP; if (ended < 3.5) stepAfter(r); } }
  }
  showHelm(helm);
  const back = held.has("q") || asternWanted || query.has("astern") ? 1 : 0;
  look.astern += (back - look.astern) * Math.min(1, dt * 9); look.yaw += (aim.yaw - look.yaw) * Math.min(1, dt * 8); look.pitch += (aim.pitch - look.pitch) * Math.min(1, dt * 8);
  view.draw(between(was, r, left / STEP), look, paused || hold ? 0 : dt);
  sound.hear(r, look.astern, view.stroke().caught && !paused);
  paint(r);
  if (r.finish && ended > (r.boat.over ? 3.4 : 2.2) && document.body.className !== "resting") reckoning(r);
}
/** When she has gone over the seas still run, and she lies there. */
function stepAfter(r: Run): void { if (r.boat.over) { r.boat.heel += (Math.sign(r.boat.heel || 1) * 2.6 - r.boat.heel) * 0.04; r.boat.up -= 0.004; } }
/** Behind the title, the beach with nobody on it. */
let still: Run | null = null;
function idle(dt: number): void { still ??= startRun("moderate", 11); still.boat.y = 4; still.boat.x = 120; still.boat.heading = -0.03; stepSeasOnly(still, dt); view.draw(still, look, dt); }
function stepSeasOnly(r: Run, dt: number): void { r.t += dt; r.stage = "break"; for (let k = dt; k > 0; k -= STEP) stepSeas(r.seas, Math.min(k, STEP)); const s = surfaceAt(r.seas, r.boat.x, r.boat.y); r.boat.up += (s.up - r.boat.up) * Math.min(1, dt * 5); r.boat.pitch += (-s.slopeX * 0.7 - r.boat.pitch) * Math.min(1, dt * 4); }

title();
if (query.has("sea")) {
  begin(query.get("sea") as SeaName, Number(query.get("seed") ?? newSeed()));
  const kind = query.get("officer") as Officer | null;
  if (kind && OFFICERS.includes(kind)) auto = officer(kind, run!.seed);
  if (query.has("log")) script = query.get("log")!.replaceAll(" ", "+").split(",").map((k) => ({ t: Number(k.split(":")[0]), key: k.split(":")[1]! }));
  const at = Number(query.get("at") ?? 0);
  while (run!.t < at && !run!.finish) advance(run!);
  hold = query.has("hold");
  if (hold) look.astern = query.has("astern") ? 1 : 0;
}
(window as unknown as { cutter: unknown }).cutter = { get run() { return run; }, press, held, get auto() { return auto; }, get log() { return log.join(","); } };
requestAnimationFrame(frame);
