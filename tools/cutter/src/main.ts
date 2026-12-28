/**
 * The cutter in the surf (docs/design/the-cutter-game.md), played by itself. The rules are in src/exercise/cutter and know nothing of this page: here are the
 * keys, the picture, the words, and the reckoning at the end.
 *
 * For a picture or a demonstration: ?sea=heavy&seed=3 begins at once; &officer=careful has a scripted officer play it; &handover=90 gives the helm back to you then; &at=95 runs it on to that second first;
 * &hold stops it there; &astern looks over the shoulder. &log=12:s,20:w,22:d+,24:d- plays those keys at those seconds (d+ pressed, d- let go), and `cutter.log`
 * in the browser's console is the log of the run being played, in the same form.
 */
import { startRun, STEP, stepRun, type Order, type Run } from "../../../src/exercise/cutter/run.ts";
import { officer, OFFICERS, type Officer } from "../../../src/exercise/cutter/players.ts";
import { reckon } from "../../../src/exercise/cutter/report.ts";
import { SEA_STATES, stepSeas, surfaceAt, type SeaName } from "../../../src/exercise/cutter/seas.ts";
import type { Stroke } from "../../../src/exercise/cutter/boat.ts";
import { between, stand, type Stood } from "./between.ts";
import { drawPlan } from "./plan.ts";
import { aimWords, howItStands, keysFor, offers, STROKES } from "./told.ts";
import { makeSound } from "./sound.ts";
import { makeView, showHelm } from "./view.ts";

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const view = drawn(), sound = makeSound();
/** A browser that cannot draw the sea says so, and does not leave him before a black page. */
function drawn(): ReturnType<typeof makeView> {
  try { return makeView($("view") as HTMLCanvasElement); } catch (e) {
    $("card").innerHTML = "<div><h1>The Cutter</h1><p>This browser cannot draw the sea: it has no WebGL, or has it switched off. Try another browser, or turn on its hardware acceleration.</p></div>";
    throw e;
  }
}
const query = new URLSearchParams(location.search);

/** How the run stood a step before this one: the picture lies between the two. */
let was: Stood | null = null;
let run: Run | null = null, auto: ReturnType<typeof officer> | null = null, helm = 0, pending: Order[] = [], left = 0, last = 0, paused = false, ended = 0, hold = false, shownWords = -1, wordsAt = 0;
const held = new Set<string>(), look = { astern: 0, yaw: 0, pitch: 0 }, aim = { yaw: 0, pitch: 0 };
let asternWanted = false, log: string[] = [], script: { t: number; key: string }[] | null = null;

const newSeed = (): number => 1 + Math.floor(Math.random() * 99999);
function begin(sea: SeaName, seed: number): void {
  run = startRun(sea, seed); was = null; auto = null; helm = 0; pending = []; left = 0; ended = 0; pause(false); shownWords = -1; asternWanted = false;
  log = []; script = null; held.clear(); $("card").className = "gone"; document.body.className = "playing"; sound.start();
}

// The words, the oars, and what may be ordered.
/** Written only when it has changed, so that a button is not taken away from under his finger. */
const shown = new Map<string, string>();
function put(id: string, html: string): void { if (shown.get(id) !== html) { shown.set(id, html); $(id).innerHTML = html; } }
/** An order on the page is the key for it, pressed with the mouse: `data-keys` are pressed one after another, `data-hold` is held as long as the button is. */
const button = (attrs: string, words: string, more = ""): string => `<button type="button" tabindex="-1" ${attrs}${more}>${words}</button>`;
const PRESSED: Readonly<Record<string, string>> = { Space: " " };
function paint(r: Run): void {
  const b = r.boat, words = $("words");
  if (shownWords !== r.said.length || performance.now() - wordsAt > 400) {
    shownWords = r.said.length; wordsAt = performance.now();
    const fresh = r.said.filter((s) => r.t - s.t < (s.words.length > 70 ? 9 : 6.5)).slice(-4);
    words.innerHTML = fresh.map((s) => `<p class="${s.loud ? "loud" : ""} ${s.who === "you" ? "you" : ""}">${s.who && s.who !== "you" ? `<i>${s.who[0]!.toUpperCase()}${s.who.slice(1)}</i>` : ""}${s.words}</p>`).join("");
    put("aim", `<p>${aimWords(r)}</p><p class="keys">${offers(r).map((o) => button(o.hold ? `data-hold="${o.key.toLowerCase()}"` : `data-keys="${PRESSED[o.key] ?? o.key.toLowerCase()}"`, `<b>${o.key}</b> ${o.words}`)).join("")}</p>`);
    put("stands", howItStands(r).map((w) => `<p>${w}</p>`).join(""));
    put("orders", STROKES.map((s) => button(`data-stroke="${s.stroke}"`, `${s.words}<small>${s.key}</small>`, ` class="${b.stroke === s.stroke ? "on" : b.ordered === s.stroke ? "soon" : ""}"`)).join("") + `<span class="breath" title="The men's breath"><i style="width:${Math.round(b.breath * 100)}%"></i><small>breath</small></span>${b.water > 60 ? `<span class="wet"><i style="width:${Math.min(100, Math.round(b.water / 19))}%"></i><small>water in her</small></span>` : ""}`);
    const choice = $("choice"), ask = r.bag === "adrift" && r.fetching === null;
    choice.hidden = !ask;
    if (ask) put("choice", `<p>The bag is going away along the shore in the backwash, with the letters in it, and in a few seconds nobody will see it.</p>${button('data-keys="1"', "<b>1</b> Send Pascoe after it")}${button('data-keys="2"', "<b>2</b> Let it go, and keep every man by the boat")}`);
  }
}

const SEA_WORDS: Record<SeaName, string> = { easy: "The seas break two or three feet high, close in. A sound night to learn it.", moderate: "Four feet in the sets, breaking sixty yards out.", heavy: "Six feet in the sets, breaking a hundred yards out. The captain left it to you whether to go." };
function card(html: string, kind: string): void { $("card").innerHTML = `<div class="${kind}">${html}</div>`; $("card").className = ""; document.body.className = "resting"; ($("card").querySelector("button") as HTMLElement | null)?.focus(); }
const seasButtons = (): string => (Object.keys(SEA_STATES) as SeaName[]).map((s) => `<button data-sea="${s}"><b>${SEA_STATES[s].words}</b><span>${SEA_WORDS[s]}</span></button>`).join("");
const KEYS = `<ul><li><b>A D</b> held, her bow to larboard, to starboard</li><li><b>W</b> give way, that is, row; W again, pull hard, which tires the men</li><li><b>S</b> oars, that is, lie still; A or D then turns her where she lies</li><li><b>Space</b> back together, which stops her, and then takes her astern</li><li><b>Q</b> or the right mouse button, held, look over your shoulder</li><li><b>Mouse</b> look about</li><li><b>P</b> or <b>Esc</b> pause &nbsp; <b>M</b> sound</li></ul>
  <p class="small">Every order stands on the screen as well, to be pressed with the mouse, and those that are not here are shown there when they can be given.</p>`;
function title(): void {
  run = null; pause(false);
  card(`<h1>The Cutter</h1><div class="two"><div>
  <p>You are Mr Lisle, second lieutenant of the <i>Pelican</i>, which lies off the coast of Brittany on a dark night in the autumn of 1796. The captain has given you the cutter and eight oars, to put four passengers on the beach where their friends are waiting, and to bring her off again before the patrol comes back along the cliff. Brand has the steering oar, and puts it where you tell him.</p>
  <p>Steer in by the friends' two lights, and lie off the break till a set of big seas has gone by. Then go in behind it, put your people over one at a time, and shove off; you have done when she is outside the break again. If you do not like the look of it, pull back out to sea and take them home.</p>
  <p>The danger is a sea from astern. If you run before it, it takes the boat along with it, the oar no longer bites, and she slews across and rolls over. Stop her, by backing your oars, and it goes under you. Then pull in on the back of it, before the next.</p></div>
  <div class="how">${KEYS}<p class="small">She carries her way: give the order four or five seconds before you want it done.</p></div></div>
  <div class="seas">${seasButtons()}</div><p class="small">A night takes four or five minutes. Nothing is kept: close the page when you have had enough.</p>`, "title");
}
function reckoning(r: Run): void {
  const k = reckon(r), min = Math.floor(r.t / 60), sec = Math.floor(r.t % 60);
  card(`<h1 class="${k.degree === "capsized" ? "bad" : ""}">${k.headline}</h1><div class="two"><div><p class="who">Mr Lisle, to the captain:</p>${k.account.map((p) => `<p>${p}</p>`).join("")}<p class="small">${SEA_STATES[r.sea.name].words}; ${min} minute${min === 1 ? "" : "s"} and ${sec} second${sec === 1 ? "" : "s"}. Night ${r.seed}.</p></div><div class="chart"><canvas id="plan" width="460" height="640" aria-label="A plan of where she went"></canvas><p class="small legend"><i class="in"></i>going in <i class="off"></i>coming off <i class="sea"></i>a big sea <i class="light"></i>the lower light</p></div></div>
  <div class="again"><button data-again="same"><b>The same night again</b><span>R</span></button><button data-again="break"><b>The same, from outside the break</b><span>B</span></button><button data-again="new"><b>Another night, the same sea</b><span>N</span></button><button data-again="title"><b>Another sea</b><span>Esc</span></button></div>`, "end");
  drawPlan(document.getElementById("plan") as HTMLCanvasElement, r);
}

/** The sheet that lies over the boat while the clock stands still: what he is at, how it stands, the keys, what has been said, and the ways out. */
function pause(on: boolean): void {
  paused = on; document.body.classList.toggle("paused", on); $("pause").hidden = !on;
  if (!on || !run) return;
  const r = run, said = r.said.slice(-7).map((s) => `<p>${s.who && s.who !== "you" ? `<i>${s.who[0]!.toUpperCase()}${s.who.slice(1)}</i> ` : s.who === "you" ? "<i>You</i> " : ""}${s.words}</p>`).join("");
  put("pause", `<div><h1>Paused</h1><p>${aimWords(r)}</p><p class="small">${howItStands(r).join(" ")}${r.left || r.stage === "ashore" ? "" : " You may give it up by pulling back out to sea."}</p><div class="two"><div class="how">${KEYS}</div><div class="said"><p class="who">What was said last:</p>${said}</div></div>
  <div class="again"><button data-pause="on"><b>Go on</b><span>P</span></button><button data-pause="same"><b>This night from the beginning</b><span>R</span></button><button data-pause="title"><b>Leave it, for another sea</b><span>T</span></button></div></div>`);
  ($("pause").querySelector("button") as HTMLElement | null)?.focus();
}
function fromPause(how: string): void { pause(false); if (how !== "on") again(how); }

document.addEventListener("click", (e) => {
  const at = (e.target as HTMLElement).closest("button");
  if (!at) return;
  if (at.dataset["sea"]) begin(at.dataset["sea"] as SeaName, newSeed());
  else if (at.dataset["again"]) again(at.dataset["again"]);
  else if (at.dataset["pause"]) fromPause(at.dataset["pause"]);
});
// The orders on the screen go by the press and not by the click, for a second is a long time here; and they never have the keyboard, or Space would press them again.
let holding = "";
document.addEventListener("pointerdown", (e) => {
  const at = (e.target as HTMLElement).closest("button");
  if (!at || e.button !== 0) return;
  const { keys, hold: held1, stroke } = at.dataset;
  if (keys === undefined && held1 === undefined && stroke === undefined) return;
  e.preventDefault();
  if (held1) { holding = held1; down(held1); return; }
  for (const k of keys ? [keys] : stroke && run ? keysFor(stroke as Stroke, orderedLast(run)) : []) { down(k); up(k); }
});
for (const over of ["pointerup", "pointercancel"]) addEventListener(over, () => { if (holding) up(holding); holding = ""; });
function again(how: string): void {
  if (!run || how === "title") { title(); return; }
  begin(run.sea.name, how === "new" ? newSeed() : run.seed);
  if (how !== "break") return;
  // Brand has brought her in by the lights, as a careful man would, and gives her up to Mr Lisle where the seas are to be looked at.
  auto = officer("careful", run.seed);
  while (run.stage === "lights" && !run.finish) advance(run);
  auto = null; helm = 0; log.push(`${run.t.toFixed(2)}:handover`);
}

function orderedLast(r: Run): Stroke { return pending.findLast((o): o is Stroke => ["back", "oars", "give way", "pull hard"].includes(o)) ?? r.boat.ordered; }
function corner(): void { put("corner", `${button('data-keys="p"', "<b>P</b> pause")}${button('data-keys="m"', `<b>M</b> sound ${sound.muted ? "off" : "on"}`)}`); }
function press(key: string): void {
  if (key === "m") { sound.mute(!sound.muted); corner(); return; }
  if (!run) return;
  if (ended > 0 && run.finish && document.body.className === "resting") { if (key === "r") again("same"); if (key === "b") again("break"); if (key === "n") again("new"); if (key === "escape") title(); return; }
  if (paused) { if (key === "p" || key === "escape") fromPause("on"); if (key === "r") fromPause("same"); if (key === "t") fromPause("title"); return; }
  if ((key === "p" || key === "escape") && !run.finish) { pause(true); return; }
  if (key === "r" && held.has("shift")) { again("same"); return; }
  const at = orderedLast(run);
  if (key === "w" || key === "arrowup") pending.push(at === "give way" || at === "pull hard" ? "pull hard" : "give way");
  if (key === "s" || key === "arrowdown") pending.push("oars");
  if (key === " ") pending.push("back");
  if (key === "h") pending.push("hail");
  if (key === "k") pending.push("kedge");
  if (key === "f") pending.push("over");
  if (key === "1") pending.push("after it");
  if (key === "2") pending.push("let it go");
}
/** A key goes down and comes up, or the button that stands for it: both are played, and set down in the log, alike. */
const side = (key: string): "a" | "d" | null => (key === "a" || key === "arrowleft" ? "a" : key === "d" || key === "arrowright" ? "d" : null);
function down(key: string): void {
  const still = paused; // what is pressed while the clock stands still is no order to the boat, and nothing for the log
  held.add(key); press(key);
  if (run && !run.finish && !still && !paused) log.push(`${run.t.toFixed(2)}:${key === " " ? "space" : side(key) ? `${side(key)}+` : key}`);
}
function up(key: string): void { held.delete(key); if (run && !run.finish && side(key)) log.push(`${run.t.toFixed(2)}:${side(key)}-`); }
addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key) && document.body.className === "playing") e.preventDefault();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  down(key);
});
addEventListener("keyup", (e) => up(e.key.toLowerCase()));
// Called away, he finds the boat where he left her, and she goes on when he says so.
addEventListener("blur", () => { for (const key of [...held]) up(key); if (run && !run.finish && !paused && !query.has("officer")) pause(true); });
addEventListener("resize", () => view.resize());
addEventListener("mousemove", (e) => {
  // With the mouse on an order he looks straight ahead, and not at his feet.
  if (document.body.className === "playing" && (e.target as Element | null)?.closest?.("button")) { aim.yaw = aim.pitch = 0; return; }
  aim.yaw = (e.clientX / innerWidth - 0.5) * 1.5; aim.pitch = -(e.clientY / innerHeight - 0.5) * 0.5;
});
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

corner();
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
