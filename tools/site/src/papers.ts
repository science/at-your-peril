/**
 * The two papers at the head of the game's page (docs/design/the-public-site.md): his saves, out to a file and back; and the record of a game, given to its maker by his own hand.
 * Nothing here sends anything anywhere.
 */
import { readSaveFile, recordOf, saveFile, type GameRecord } from "./files.ts";
import { JOURNALS, keptFile, keptFiles, keptNames, replaceFiles, SAVES } from "./keep.ts";

export class Paper {
  constructor(private readonly at: HTMLDialogElement, closed: () => void) {
    at.addEventListener("close", closed);
    at.querySelector<HTMLButtonElement>(".shut")!.onclick = () => at.close();
    // A press outside the sheet puts it away.
    at.addEventListener("click", (e) => { if (e.target === at) at.close(); });
  }
  lay(title: string, ...things: (Node | string)[]): void {
    this.at.querySelector("h2")!.textContent = title;
    this.at.querySelector(".text")!.replaceChildren(...things);
    if (!this.at.open) this.at.showModal();
  }
}

function make<K extends keyof HTMLElementTagNameMap>(tag: K, words = "", props: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), words ? { textContent: words } : {}, props);
}
const button = (words: string, act: () => void): HTMLButtonElement => make("button", words, { type: "button", onclick: act });
function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type })), a = make("a", "", { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
const stamp = (): string => new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const CANNOT = "This browser is keeping nothing for the game, so there is nothing to save.";

export async function savesPaper(paper: Paper, game: { stop(): void; again(): void }): Promise<void> {
  const files = await keptFiles(SAVES).catch(() => null), said = make("p", "", { className: "said" });
  said.setAttribute("role", "status");
  const pick = make("input", "", { type: "file", accept: ".json,application/json", hidden: true });
  pick.setAttribute("aria-label", "The file of a save");
  pick.onchange = () => void (async () => {
    const f = pick.files?.[0]; if (!f) return;
    pick.value = "";
    const r = readSaveFile(SAVES, await f.text());
    if ("error" in r) { said.textContent = r.error; return; }
    const go = button("Put it back", () => void (async () => {
      // The game is stopped first, or it would write its own over them.
      game.stop();
      await new Promise((ok) => setTimeout(ok, 50));
      try { await replaceFiles(SAVES, r.files); game.again(); } catch { said.textContent = "The browser would not keep it. Nothing has been changed."; }
    })());
    said.replaceChildren(make("span", files?.length ? "This will take the place of what is kept here now, and the game will begin again from it. " : "The game will begin again from it. "), go);
    go.focus();
  })();
  paper.lay("Saves",
    make("p", "Your career, and the day at sea that you are in, are kept by this browser on this computer, and are here when you come back. They are nowhere else: another browser has not got them, and if you clear this one's data they are gone. A browser may also clear them of itself, if you stay away for some weeks. So keep a copy in a file now and then."),
    make("div", "", { className: "doing" }), said, pick);
  const doing = document.querySelector("#paper .doing")!;
  if (!files) said.textContent = CANNOT;
  else if (files.length) doing.append(button("Save to a file", () => void (async () => download(`at-your-peril-save-${stamp()}.json`, saveFile(SAVES, await keptFiles(SAVES), new Date()), "application/json"))()));
  else said.textContent = "There is nothing to save yet.";
  if (files) doing.append(button("Put back a save from a file", () => pick.click()));
}

/** A level as he knows it, from the name in its file: "first-command" is the first command. */
const called = (r: GameRecord): string => `${r.level.replace(/-/g, " ")}, ${r.when} (${r.typed} ${r.typed === 1 ? "line" : "lines"} typed)`;

export async function givePaper(paper: Paper): Promise<void> {
  const names = (await keptNames(JOURNALS).catch(() => [])).reverse();
  const words = [
    make("p", "If something went wrong, or went well, the record of your game will show its maker what happened."),
    make("p", "This file holds what you typed, what happened in your game, and when. It has no name in it but the one you gave your captain. It is used only to mend the game. Nothing is sent unless you send it: the button saves a file on your computer, and you may give it to whoever gave you the address of this page."),
  ];
  if (!names.length) { paper.lay("Give this game to its maker", ...words, make("p", "There is no game to give yet.", { className: "said" })); return; }
  const records = (await Promise.all(names.map(async (p) => recordOf(p, (await keptFile(p)) ?? "")))).filter((r) => r.typed > 0 || r.path === names[0]);
  const which = make("select"), inside = make("pre"), all = make("details");
  for (const r of records) which.append(make("option", called(r), { value: r.path }));
  const label = make("label", "The game: "); label.append(which);
  all.append(make("summary", "What is in it"), inside);
  const show = async (): Promise<void> => { if (all.open) inside.textContent = (await keptFile(which.value)) ?? ""; };
  all.ontoggle = which.onchange = () => void show();
  const save = button("Save the record to a file", () => void (async () => download(`at-your-peril-game-${which.value.split("/").at(-1)}`, (await keptFile(which.value)) ?? "", "application/x-ndjson"))());
  paper.lay("Give this game to its maker", ...words, make("p", "", {}), label, all, save);
}
