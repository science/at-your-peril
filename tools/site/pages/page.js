/* Put first in each of the game's own pages on the site (tools/site/build.ts): its socket, and what it asks of the game under /scene/, go to the game's worker by way of the page that holds it (tools/site/src/shell.ts), and all else to the host. */
(() => {
  const game = window.parent !== window && window.parent.atYourPeril;
  // Opened by itself there is no game behind it: over to the page that has one.
  if (!game) { location.replace(new URL("../play/", document.currentScript.src.replace(/page\.js.*$/, "deck/"))); return; }
  window.onTheSite = true;
  // A page that cannot go on says why itself, and is not to be left behind the words that it is loading.
  addEventListener("error", () => game.show());
  const own = window.fetch.bind(window), ASKED = /^\/scene\/(at|say|where|week\/(at|say|coast)|evening\/(at|say|new))$/;
  const within = (path) => (path.startsWith(game.root) ? path.slice(game.root.length - 1) : path);
  window.WebSocket = class {
    static OPEN = 1;
    readyState = 0;
    constructor(url) {
      this.line = game.open(within(new URL(url).pathname), { onData: (data) => { this.up(); this.onmessage?.({ data }); }, onClosed: () => { this.readyState = 3; this.onclose?.(); } });
      queueMicrotask(() => this.up());
      addEventListener("pagehide", () => this.line.close());
    }
    up() { if (this.readyState === 0) { this.readyState = 1; this.onopen?.(); } }
    send(d) { this.line.send(d); }
    close() { this.line.close(); }
  };
  window.fetch = async (to, o = {}) => {
    const u = new URL(typeof to === "string" ? to : to.url ?? to, location.href), path = within(u.pathname);
    if (u.origin !== location.origin || !ASKED.test(path)) return own(to, o);
    const a = await game.ask(o.method ?? "GET", path + u.search, o.body ?? "");
    return new Response(a.body, { status: a.status, headers: a.headers });
  };
})();
