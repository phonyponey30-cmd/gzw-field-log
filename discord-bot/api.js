// Small HTTP API the tracker reads from. GET /events?after=N with "Authorization: Bearer <key>".
const http = require("http");
const store = require("./store");
module.exports = function startApi(port, origin) {
  return http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "Authorization");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    const url = new URL(req.url, "http://x");
    if (url.pathname !== "/events") { res.writeHead(url.pathname === "/" ? 200 : 404); return res.end("Field Log bot"); }
    const u = store.byKey((req.headers.authorization || "").replace(/^Bearer /, ""));
    if (!u) { res.writeHead(401); return res.end(); }
    const after = Number(url.searchParams.get("after")) || 0;
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ events: u.events.filter(e => e.id > after) }));
  }).listen(port);
};
