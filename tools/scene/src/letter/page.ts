/**
 * The evening after the first command, told in paintings (docs/design/the-stills.md, "The letter"): `letter.html?day=costly`. The server holds the evening
 * (src/exercise/evening.ts), as it does for the live room; here nothing is written stroke by stroke. Each thing the captain puts in his letter stands in words beside a
 * painting of the day that it brings back (memories.ts).
 */
import { Album } from "../album.ts";
import { actWords, curled, isAct, LONGEST, reply, type SceneFrame } from "../frame.ts";
import { CabinSound } from "../sound.ts";
import { CLOSING, MEMORIES, memoriesOf, roomOf, ROOMS, THINGS, thingIn } from "./memories.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T, query = new URLSearchParams(location.search), quick = query.has("quick"), day = query.get("day") ?? "costly";
if (quick) document.body.classList.add("quick");
const album = new Album("stills", $("room")), sound = new CabinSound(), own = $<HTMLTextAreaElement>("own"); own.maxLength = LONGEST;

let id = "", frame!: SceneFrame, busy = false;
async function post(path: string, line = ""): Promise<void> {
  const r = await fetch(path, { method: "POST", body: line }); if (!r.ok) throw new Error(`${path}: ${r.status}`);
  ({ id, frame } = (await r.json()) as { id: string; frame: SceneFrame });
}

// ---------------------------------------------------------------- the words

let hurry: (() => void) | null = null;
const wait = (s: number): Promise<void> => (quick ? Promise.resolve() : new Promise((go) => { const t = setTimeout(done, s * 1000); function done() { clearTimeout(t); hurry = null; go(); } hurry = done; }));
const el = (tag: string, words: string, cls = "") => { const p = document.createElement(tag); p.textContent = curled(words); p.className = cls; return p; };
function line(words: string, cls = ""): void { if (words) $("lines").append(el("p", words, cls)); }
function button(words: string, act: () => void, n: number): HTMLButtonElement { const b = document.createElement("button"), k = document.createElement("b"); k.textContent = `${n}`; b.append(k, curled(words)); b.style.animationDelay = `${(n - 1) * 0.12}s`; b.onclick = act; return b; }
function onward(words: string | null, act: () => void = () => void say("")): void { const b = $<HTMLButtonElement>("on"); b.hidden = words === null; b.textContent = words ?? ""; b.onclick = act; }
function clear(): void { for (const i of ["lines", "question", "choices", "place"]) $(i).replaceChildren(); own.hidden = true; $("sheet").hidden = true; onward(null); label(null); }
type Paper = { kind: string; words: string };
function sheet(ps: readonly Paper[]): void { $("sheet").replaceChildren(...ps.map((p) => el("p", p.words, p.kind))); $("sheet").hidden = false; $("sheet").scrollTop = 0; }
const pressed = (words: string): Promise<void> => new Promise((go) => onward(words, () => { onward(null); go(); }));

// ---------------------------------------------------------------- what comes back to him

/** How long a painting is up before the next comes, and before he is asked anything more (s). */
const EACH = 6, LAST = 3;
async function remember(words: string, clerks: readonly string[]): Promise<void> {
  const all = memoriesOf(words, clerks), began = performance.now();
  for (const [i, n] of all.entries()) { await album.show(n, 2.4); await wait(i < all.length - 1 ? EACH : LAST); }
  const read = 1 + words.length * 0.035 - (performance.now() - began) / 1000; if (read > 0) await wait(read);
}
/** What he does when he puts nothing down. */
const LEFT: Record<string, string> = { "(Leave it out.)": "You leave it out.", "(Nothing.)": "You ask for nothing." };

/** What he has just put, and the clerk's wordings it was put instead of. */
let put: { words: string; clerks: readonly string[] } | null = null;
async function show(was: string | null): Promise<void> {
  const f = frame, room = roomOf(f.room); clear(); for (const b of ["about", "whole"]) document.body.classList.toggle(b, f.beat === b); $("written").hidden = f.beat !== "letter" || !f.sheet.length;
  switch (f.beat) {
    case "below": $("place").textContent = f.place; for (const l of f.lines) line(l); await album.show(room); onward("Sit down"); return;
    case "about": for (const l of f.lines) line(l); line("Or look about you first: point to a thing, or go round them with the arrows.", "left"); onward("Take up the pen"); return;
    case "letter": {
      if (f.stop) { stopped(); return; }
      if (was === "about") { const o = f.sheet.filter((p) => p.kind === "body")[0]!.words; line("Sir,", "put"); line(o, "put"); await remember(o, []); }
      else if (put) { line(LEFT[put.words] ?? put.words, LEFT[put.words] ? "left" : "put"); await remember(put.words, put.clerks); }
      for (const l of f.lines) line(l);
      if (f.asks?.now) line(f.asks.now, "put");
      put = null; ask(); return;
    }
    case "whole":
      if (put) { line(LEFT[put.words] ?? put.words, LEFT[put.words] ? "left" : "put"); await remember(put.words, put.clerks); put = null; await pressed("Read it over"); clear(); }
      void album.show(room, 2.4); sheet(f.sheet); for (const l of f.lines) line(l); $("choices").replaceChildren(...(f.choices ?? []).map((c, i) => button(actWords(c), () => void say(String(i + 1)), i + 1))); return;
    case "seal": {
      void album.show(room, 2.4); sheet(f.sheet.filter((p) => p.kind !== "sign")); for (const l of f.lines) line(l);
      await pressed("Put your name to it"); sheet(f.sheet); $("sheet").scrollTop = 1e5; $("lines").replaceChildren();
      for (const [i, s] of (f.steps ?? []).entries()) { await pressed(s.act); clear(); if (CLOSING[i] === "letter-seal") sound.knock(150, 0.16, 0.12); else sound.rustle(0.06, 2200, 0.5); await album.show(CLOSING[i]!, 1.6); await wait(1); line(s.words); }
      onward("Send it"); return;
    }
    case "answer":
      if (was !== "answer") { await album.dark(1, 1.4); await album.show(room, 0.05); sound.place({ day: true, pumps: false }); album.again(); $("place").textContent = f.place; for (const l of f.lines) line(l); await album.dark(0, 2.0); await pressed("Break the seal"); clear(); sound.rustle(0.09, 2300, 0.6); }
      sheet(f.answer as Paper[]); $("sheet").focus(); onward("Put it away with your papers"); return;
    case "done": for (const l of f.lines) line(l); onward("Another evening", () => { location.search = `?day=${f.room.hole ? "clean" : "costly"}`; });
  }
}

/** The clerk's question, and his wordings; and his own words, when there is somebody to read them. */
function ask(): void {
  const f = frame, words = f.choices ?? []; $("question").textContent = curled(f.question ?? ""); own.hidden = true; onward(null);
  const more: [string, () => void][] = [...(f.own ? [[f.asks?.now ? "Change it yourself." : "Write it yourself.", () => write(f.asks?.now ?? "")] as [string, () => void]] : []), ...(f.asks?.now ? [["Leave it as it is.", () => leave()] as [string, () => void]] : [])];
  $("choices").replaceChildren(...words.map((c, i) => button(isAct(c) ? actWords(c) : `\"${c}\"`, () => { put = { words: c, clerks: words }; void say(String(i + 1)); }, i + 1)), ...more.map(([w, act], i) => button(w, act, words.length + 1 + i)));
}
function leave(): void { const now = frame.asks!.now!, words = frame.choices ?? [], n = words.indexOf(now); put = { words: now, clerks: words }; void say(n < 0 ? `=${now}` : String(n + 1)); }
function write(begun: string): void { $("choices").replaceChildren(); own.hidden = false; own.value = begun; own.focus(); onward("Let it stand", stand); }
function stand(): void { const words = own.value.replace(/\s+/g, " ").trim(), clerks = frame.choices ?? []; if (!words) { ask(); return; } put = { words, clerks }; void say(reply(words, clerks)); }
/** The clerk will not write it: it stays open to be mended, or the same words are given again, and insisted on. */
function stopped(): void { const words = put?.words ?? frame.asks?.now ?? ""; line(frame.stop!); own.hidden = false; own.value = words; own.focus(); onward("Let it stand", stand); }

async function say(l: string): Promise<void> {
  if (busy) return; busy = true;
  try { const was = frame.beat; await post(`evening/say?id=${id}`, l); await show(was); } catch (e) { line(`(The page has lost the evening: ${String(e)})`, "left"); console.error(e); } finally { busy = false; }
}

// ---------------------------------------------------------------- what lies about him

let picked: string | null = null, over: string | null = null;
const looking = (): boolean => frame?.beat === "about" && ROOMS.includes(album.showing ?? "") && $("card").classList.contains("gone");
function label(thing: string | null): void {
  over = thing; const l = $("label"), t = frame?.things.find((x) => x.id === thing), b = t && THINGS(album.showing ?? "")[t.id], p = b && album.inWindow((b[0] + b[2]) / 2, b[1]); document.body.classList.toggle("pointing", !!t);
  l.style.opacity = p ? "1" : "0"; if (!t || !p) return; l.textContent = t.name; l.style.left = `${Math.max(90, Math.min(innerWidth - 90, p.x))}px`; l.style.top = `${Math.max(60, p.y + 24)}px`;
}
function tell(thing: string): void {
  const t = frame.things.find((x) => x.id === thing); if (!t) return;
  $("lines").replaceChildren(); $("sheet").hidden = true; if (thing === "list" && frame.list?.length) sheet(frame.list.map((words, i) => ({ kind: i < 2 ? "cover" : "body", words }))); line(t.words); sound.rustle(0.03, 1500, 0.25);
  // The hole is gone nearer to.
  if (thing === "hole") { album.glide({ x: 0.34, y: 0.27, z: 2.0 }, 5); return; }
  // What lies behind the words, or below the window, is brought out into the clear.
  const b = THINGS(album.showing!)[thing]!, x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, at = album.inWindow(x, y); if (at && (at.x > innerWidth * 0.58 || at.x < 40 || at.y > innerHeight - 40 || at.y < 40)) album.glide({ x, y, z: 1.55 }, 2.6);
}
addEventListener("pointermove", (e) => { if (!looking() || album.hauling) return; const p = e.target instanceof Node && $("room").contains(e.target) ? album.inPicture(e.clientX, e.clientY) : null; picked = null; label(p && thingIn(album.showing!, frame.things, p)); });
$("room").addEventListener("click", () => { if (looking() && over) tell(over); else hurry?.(); });
function step(by: number): void {
  const at = THINGS(album.showing!), all = frame.things.map((t) => t.id).filter((n) => at[n]).sort((a, b) => at[a]![0] + at[a]![2] - at[b]![0] - at[b]![2]); if (!all.length) return;
  const i = picked ? all.indexOf(picked) : by > 0 ? -1 : 0; picked = all[(i + by + all.length) % all.length]!; label(picked); tell(picked);
}

// The label stays by its thing while the picture moves.
function follow(): void { if (over && looking()) label(over); requestAnimationFrame(follow); }
requestAnimationFrame(follow);

// ---------------------------------------------------------------- the hand

$("written").onclick = () => {
  const on = $("sheet").hidden; if (busy && on) return; $("written").setAttribute("aria-pressed", String(on));
  if (on) sheet(frame.sheet.filter((p) => p.kind !== "close" && p.kind !== "sign")); else $("sheet").hidden = true;
  for (const i of ["lines", "question", "choices"]) $(i).style.display = on ? "none" : "";
};
$("mute").onclick = () => { sound.mute(!sound.muted); $("mute").textContent = sound.muted ? "Sound off" : "Sound on"; $("mute").setAttribute("aria-pressed", String(sound.muted)); };
own.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("on").click(); } else if (e.key === "Escape" && !frame.stop) ask(); });
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = Number(e.key); if (n >= 1 && n <= 9) { if ($("choices").style.display !== "none") ($("choices").children[n - 1] as HTMLElement | undefined)?.click(); return; }
  if (e.key === "m") $("mute").click(); if (e.key === "l" && !$("written").hidden) $("written").click();
  if (looking() && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); step(e.key === "ArrowLeft" ? -1 : 1); }
  if (!$("sheet").hidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) $("sheet").scrollBy({ top: e.key === "ArrowDown" ? 90 : -90, behavior: "smooth" });
  if ((e.key === "Enter" || e.key === " ") && !(document.activeElement instanceof HTMLButtonElement) && !(document.activeElement instanceof HTMLAnchorElement)) { e.preventDefault(); if (hurry) hurry(); else if (!$("on").hidden) $("on").click(); else if (!$("card").classList.contains("gone")) $("begin").click(); }
});

// ---------------------------------------------------------------- beginning

const DAYS: Record<string, string> = { costly: "After a costly day", clean: "After a good one", unboarded: "With no prize taken", "unboarded-hole": "With no prize, and a hole in the cabin" };
for (const [d, words] of Object.entries(DAYS)) { const a = document.createElement("a"), q = new URLSearchParams(location.search); q.set("day", d); a.href = `?${q}`; a.textContent = words; if (d === day) a.setAttribute("aria-current", "true"); $("days").append(a); }
async function open(): Promise<void> {
  await post(`evening/new?day=${day}`); await album.show(roomOf(frame.room), 0.01);
  const b = $<HTMLButtonElement>("begin"); b.disabled = false; b.textContent = "Go below"; b.focus();
  b.onclick = () => { sound.start(); sound.place({ day: false, pumps: frame.room.pumps }); $("card").classList.add("gone"); b.blur(); album.again(); void show(null); };
  album.ready([...MEMORIES, ...CLOSING, roomOf({ ...frame.room, day: true })]);
}
open().catch((e: unknown) => { $("notice").textContent = `The cabin will not open: ${String(e)}`; console.error(e); });
Object.assign(window, { scene: { album, get frame() { return frame; }, get busy() { return busy; }, get over() { return over; } } });
