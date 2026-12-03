// Discord sign-in and the shared-state API used by the tracker.
const http = require("http");
const crypto = require("crypto");
const store = require("./store");

module.exports = function startApi(port) {
  const {
    DISCORD_CLIENT_ID: clientId,
    DISCORD_CLIENT_SECRET: secret,
    PUBLIC_URL = "https://gzw-field-log-tracker-app.up.railway.app",
    TRACKER_URL = "https://phonyponey30-cmd.github.io/gzw-field-log/",
    DISCORD_API = "https://discord.com/api",
  } = process.env;
  const redirect = PUBLIC_URL.replace(/\/+$/, "") + "/callback";
  const origin = new URL(TRACKER_URL).origin;
  const sign = n => crypto.createHmac("sha256", secret).update(n).digest("hex");

  async function handle(req, res) {
    const url = new URL(req.url, "http://x");
    const end = (code, body = "", headers = {}) => { res.writeHead(code, headers); res.end(body); };
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, PUT");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "OPTIONS") return end(204);
    if (url.pathname === "/") return end(200, "Field Log bot");

    if (url.pathname === "/login" || url.pathname === "/callback") {
      if (!clientId || !secret) return end(500, "Set DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET");
    }
    if (url.pathname === "/login") {
      const nonce = url.searchParams.get("nonce") || "";
      if (!/^[a-f0-9]{32}$/.test(nonce)) return end(400, "Start from the tracker");
      const q = new URLSearchParams({ client_id: clientId, response_type: "code", scope: "identify", redirect_uri: redirect, state: `${nonce}.${sign(nonce)}` });
      return end(302, "", { Location: "https://discord.com/oauth2/authorize?" + q });
    }
    if (url.pathname === "/callback") {
      const [nonce = "", mac = ""] = (url.searchParams.get("state") || "").split(".");
      const code = url.searchParams.get("code");
      if (!code || mac !== sign(nonce)) return end(400, "Sign-in cancelled or invalid");
      const tr = await fetch(DISCORD_API + "/oauth2/token", {
        method: "POST",
        body: new URLSearchParams({ client_id: clientId, client_secret: secret, grant_type: "authorization_code", code, redirect_uri: redirect }),
      });
      if (!tr.ok) return end(502, "Discord sign-in failed. Check the client secret.");
      const { access_token } = await tr.json();
      const me = await fetch(DISCORD_API + "/users/@me", { headers: { Authorization: "Bearer " + access_token } });
      if (!me.ok) return end(502, "Discord sign-in failed");
      const session = store.newSession((await me.json()).id);
      return end(302, "", { Location: `${TRACKER_URL}#session=${session}&nonce=${nonce}` });
    }

    if (url.pathname !== "/state") return end(404);
    const id = store.sessionUser((req.headers.authorization || "").replace(/^Bearer /, ""));
    if (!id) return end(401);
    const send = code => { const u = store.get(id); end(code, JSON.stringify({ version: u.version, state: u.state }), { "Content-Type": "application/json" }); };
    if (req.method === "GET") return send(200);
    if (req.method !== "PUT") return end(405);
    let body = "";
    for await (const chunk of req) { body += chunk; if (body.length > 1e6) return end(413); }
    let msg;
    try { msg = JSON.parse(body); } catch { return end(400); }
    const p = msg.state && msg.state.profiles;
    if (!p || !["LRI", "MSS", "CSI"].every(f => p[f] && p[f].vendors && Array.isArray(p[f].ops) && Array.isArray(p[f].objs))) return end(400);
    send(store.put(id, msg.version, msg.state) ? 200 : 409);
  }
  return http.createServer((req, res) => handle(req, res).catch(e => { console.error(e); res.writeHead(500); res.end(); })).listen(port);
};
