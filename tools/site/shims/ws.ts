/** The `ws` package with no network: a socket is a number that the page and the worker both know. */
import { Emitter } from "./emitter.ts";
import { server } from "./http.ts";
export class WebSocket extends Emitter {
  readonly OPEN = 1; readyState = 1;
  constructor(private readonly out: (data: string) => void) { super(); }
  send(data: string): void { if (this.readyState === 1) this.out(data); }
  terminate(): void { this.close(); }
  close(): void { if (this.readyState !== 1) return; this.readyState = 3; this.emit("close"); }
}
export class WebSocketServer extends Emitter {
  readonly clients = new Set<WebSocket>();
  handleUpgrade(_req: unknown, socket: WebSocket, _head: unknown, done: (ws: WebSocket) => void): void { this.clients.add(socket); socket.on("close", () => this.clients.delete(socket)); done(socket); }
  close(done?: () => void): void { done?.(); }
}
/** A page opens a socket; false while the game's server is not up. */
export function open(path: string, socket: WebSocket): boolean {
  if (!server) return false;
  server.emit("upgrade", { url: path }, Object.assign(socket, { destroy: () => socket.close() }), null);
  return true;
}
