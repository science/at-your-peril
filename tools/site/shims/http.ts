/** node:http with no network: the one server the game starts is kept here, and what a page asks of it comes by message (worker.ts). */
import { Emitter } from "./emitter.ts";
export interface Answer { status: number; headers: Record<string, string>; body: string | Uint8Array }
export class Server extends Emitter {
  constructor(readonly handler: (req: unknown, res: unknown) => void) { super(); }
  listen(_port: number, _host: string, up?: () => void): this { queueMicrotask(() => { up?.(); listening(); }); return this; }
  address() { return { port: 5174 }; }
  close(done?: () => void): void { done?.(); }
}
export let server: Server | null = null;
let listening = (): void => {};
/** Done when the game has its server up, and a page may ask it things. */
export const serverUp = new Promise<void>((ok) => { listening = ok; });
export const createServer = (handler: (req: unknown, res: unknown) => void): Server => (server = new Server(handler));
/** A request of a page's, answered by the game's own handler. */
export const ask = (method: string, url: string, body: string): Promise<Answer> => new Promise((done) => {
  if (!server) return done({ status: 503, headers: {}, body: "the game is not up" });
  const req = Object.assign(new Emitter(), { method, url, headers: {} });
  const res = { headersSent: false, status: 200, headers: {} as Record<string, string>,
    writeHead(status: number, headers: Record<string, string> = {}) { res.status = status; res.headers = headers; res.headersSent = true; return res; },
    end(b: string | Uint8Array = "") { done({ status: res.status, headers: res.headers, body: b }); return res; } };
  server.handler(req, res);
  queueMicrotask(() => { if (body) req.emit("data", body); req.emit("end"); });
});
export default { createServer };
