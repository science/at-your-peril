/** A host of plain files, as GitHub Pages is one: the built site under a folder of it, packed as it packs, and nothing at the root (docs/design/the-public-site.md). By itself: `npx tsx test/site/serve.ts [port]`. */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import { createGzip } from "node:zlib";

export const FOLDER = "/at-your-peril/", SITE = join(import.meta.dirname, "../../tools/site/dist");
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".ttf": "font/ttf" };
const PACKED = new Set([".html", ".js", ".css", ".json", ".txt", ".ttf"]);

export async function serveSite(port = 0): Promise<{ url: string; close(): Promise<void> }> {
  const http = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? "/", "http://host").pathname);
    let file = path.startsWith(FOLDER) ? normalize(join(SITE, path.slice(FOLDER.length))) : "";
    if (file && existsSync(file) && statSync(file).isDirectory()) {
      if (!path.endsWith("/")) { res.writeHead(301, { location: `${path}/` }).end(); return; }
      file = join(file, "index.html");
    }
    if (!file.startsWith(SITE) || !existsSync(file)) { res.writeHead(404, { "content-type": "text/html" }).end("<h1>404</h1>"); return; }
    const type = extname(file), pack = PACKED.has(type) && /gzip/.test(String(req.headers["accept-encoding"]));
    res.writeHead(200, { "content-type": TYPES[type] ?? "application/octet-stream", "cache-control": "max-age=600", ...(pack ? { "content-encoding": "gzip" } : { "content-length": statSync(file).size }) });
    const from = createReadStream(file);
    if (pack) from.pipe(createGzip()).pipe(res); else from.pipe(res);
  });
  await new Promise<void>((ok) => http.listen(port, "127.0.0.1", ok));
  return { url: `http://127.0.0.1:${(http.address() as AddressInfo).port}${FOLDER}`, close: () => new Promise((ok) => { http.closeAllConnections(); http.close(() => ok()); }) };
}
if (process.argv[1] === import.meta.filename) console.log((await serveSite(Number(process.argv[2] ?? 5650))).url);
