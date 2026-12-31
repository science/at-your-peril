/**
 * What the game writes, kept in the browser's own store (IndexedDB, which a worker may use and localStorage is not), by the path it would have on a disk. The store is the
 * host's and not the folder's, so its name has ours before it, and nobody else's is touched (docs/design/the-public-site.md).
 */
export const STORE = "at-your-peril:game", SAVES = "/game/saves/", JOURNALS = "/game/journal/";
/** So many records of games are kept, the newest: each may be some hundreds of kilobytes. */
export const JOURNALS_KEPT = 12;

const store = new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open(STORE, 1);
  r.onupgradeneeded = () => void r.result.createObjectStore("files");
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
store.catch(() => { /* told by whoever asks for it */ });
const files = async (how: IDBTransactionMode): Promise<IDBObjectStore> => (await store).transaction("files", how).objectStore("files");
const done = <T>(r: IDBRequest<T>): Promise<T> => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const finished = (t: IDBTransaction): Promise<void> => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
const under = (folder: string): IDBKeyRange => IDBKeyRange.bound(folder, `${folder}\uffff`);

/** The names of the files in a folder, in order: the journals' begin with their dates. */
export const keptNames = async (folder: string): Promise<string[]> => (await done((await files("readonly")).getAllKeys(under(folder)))).map(String);
export async function keptFiles(folder: string): Promise<[string, string][]> {
  const s = await files("readonly"), [names, texts] = await Promise.all([done(s.getAllKeys(under(folder))), done(s.getAll(under(folder)))]);
  return names.map((n, i) => [String(n), String(texts[i])]);
}
export const keptFile = async (path: string): Promise<string | null> => ((await done((await files("readonly")).get(path))) as string | undefined) ?? null;
/** All that is in the folder given up for these. */
export async function replaceFiles(folder: string, given: readonly [string, string][]): Promise<void> {
  const s = await files("readwrite"), all = finished(s.transaction);
  s.delete(under(folder));
  for (const [p, text] of given) s.put(text, p);
  await all;
}
/** The oldest journals let go. */
export async function pruneJournals(): Promise<void> {
  const old = (await keptNames(JOURNALS)).slice(0, -JOURNALS_KEPT); if (!old.length) return;
  const s = await files("readwrite"), all = finished(s.transaction);
  for (const p of old) s.delete(p);
  await all;
}

/** Written together a few times a second: a journal is written many times a minute, and whole. Null: taken away. */
const DUE_MS = 250;
export function keeper(failed: (why: unknown) => void): (path: string, text: string | null) => void {
  const due = new Map<string, string | null>();
  const write = async (): Promise<void> => {
    const s = await files("readwrite"), all = finished(s.transaction);
    for (const [p, text] of due) if (text === null) s.delete(p); else s.put(text, p);
    due.clear();
    await all;
  };
  return (path, text) => {
    if (!due.size) setTimeout(() => void write().catch(failed), DUE_MS);
    due.set(path, text);
  };
}
