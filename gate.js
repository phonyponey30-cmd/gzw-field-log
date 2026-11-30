/* GZMC clearance gate: Discord sign-in, then checks the person is in the
   Gray Zone Masters Community server and has the Verified role.
   Fill in the four values below. While CLIENT_ID is empty the gate is off. */
const GZMC = {
  CLIENT_ID: "1576449065728610306",          // Discord Developer Portal → your app → OAuth2 → Client ID
  GUILD_ID: "1571531703669760131",           // Right-click the GZMC server → Copy Server ID
  VERIFIED_ROLE_ID: "1571539840854523945",     // Server Settings → Roles → right-click Verified → Copy Role ID (leave empty to only require membership)
  INVITE_URL: "https://discord.gg/PZNbg6rMbK",         // e.g. https://discord.gg/xxxxxxx
  RECHECK_DAYS: 7
};

(function () {
  if (!GZMC.CLIENT_ID || !GZMC.GUILD_ID) return; // not set up yet: app stays open
  const KEY = "gzmc-clearance";
  const REDIRECT = location.href.split("#")[0].split("?")[0];
  const root = document.documentElement;

  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  const rec = read();
  if (rec && rec.ok && rec.until > Date.now()) { root.dataset.operator = rec.name || ""; return; }

  root.classList.add("gated");
  const css = document.createElement("style");
  css.textContent = `
  html.gated .wrap, html.gated nav.tabs{display:none!important}
  .gate{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding-block:24px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));background:#12140f;color:#e3e6d6;font-family:"Barlow Condensed","Arial Narrow",sans-serif}
  .gate .card{width:100%;max-width:420px;border:1px solid #353b2c;background:#1b1e17;padding:28px 22px;display:flex;flex-direction:column;gap:16px;clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px);position:relative}
  .gate .tape{font-family:"Share Tech Mono",ui-monospace,monospace;font-size:.7rem;letter-spacing:.2em;color:#12140f;background:repeating-linear-gradient(-45deg,#e2b23c 0 10px,#c99a26 10px 20px);padding:6px 10px;text-align:center;font-weight:700}
  .gate h1{font-family:"Saira Stencil One",Impact,sans-serif;font-weight:400;font-size:2rem;line-height:1;margin:0;letter-spacing:.04em}
  .gate h1 span{color:#8fae4a}
  .gate p{margin:0;font-size:1.05rem;line-height:1.4;color:#c9ccbc}
  .gate .mono{font-family:"Share Tech Mono",ui-monospace,monospace;font-size:.78rem;letter-spacing:.08em;color:#8f977f}
  .gate .go{display:flex;align-items:center;justify-content:center;gap:10px;background:#5865F2;color:#fff;border:0;min-height:52px;font:600 1.15rem "Barlow Condensed",sans-serif;letter-spacing:.06em;text-decoration:none;cursor:pointer}
    .gate .alt{display:flex;align-items:center;justify-content:center;min-height:46px;border:1px solid #353b2c;color:#e3e6d6;text-decoration:none;font-family:"Share Tech Mono",monospace;font-size:.82rem;letter-spacing:.1em}
  .gate .msg{border-left:4px solid #d9573f;background:#23271e;padding:10px 12px;font-size:1rem}
  .gate .msg.ok{border-color:#7fbf5a}
  .gate .go:focus-visible,.gate .alt:focus-visible{outline:2px solid #8fae4a;outline-offset:2px}`;
  document.head.appendChild(css);

  const gate = document.createElement("div");
  gate.className = "gate";
  gate.innerHTML = `
  <div class="card" role="dialog" aria-labelledby="gTitle">
    <div class="tape">RESTRICTED · GZMC PERSONNEL ONLY</div>
    <h1 id="gTitle">LAMANG <span>FIELD LOG</span></h1>
    <p>This app is for verified members of the <b>Gray Zone Masters Community</b> Discord. Sign in with Discord to confirm your clearance.</p>
    <div class="msg" id="gMsg" hidden></div>
    <button class="go" id="gGo" type="button">VERIFY WITH DISCORD</button>
    <a class="alt" id="gJoin" target="_blank" rel="noopener" hidden>JOIN THE GZMC DISCORD</a>
    <div class="mono">We only check your server membership and roles. Nothing is posted, and your Discord login isn't stored.</div>
  </div>`;
  function mount() { document.body.prepend(gate); wire(); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

  function show(text, ok) { const m = gate.querySelector("#gMsg"); m.textContent = text; m.className = "msg" + (ok ? " ok" : ""); m.hidden = false; }
  function showJoin() { if (GZMC.INVITE_URL && /^https:\/\//.test(GZMC.INVITE_URL)) { const j = gate.querySelector("#gJoin"); j.href = GZMC.INVITE_URL; j.hidden = false; } }

  function wire() {
    showJoin();
    gate.querySelector("#gGo").onclick = () => {
      const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
      try { sessionStorage.setItem(KEY + "-state", state); } catch (e) {}
      const u = new URL("https://discord.com/oauth2/authorize");
      u.searchParams.set("client_id", GZMC.CLIENT_ID);
      u.searchParams.set("response_type", "token");
      u.searchParams.set("redirect_uri", REDIRECT);
      u.searchParams.set("scope", "identify guilds.members.read");
      u.searchParams.set("state", state);
      u.searchParams.set("prompt", "none");
      location.href = u.toString();
    };
    if (rec && rec.ok === false && rec.reason) show(rec.reason);
    handleReturn();
  }

  async function handleReturn() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.get("access_token") && !h.get("error")) return;
    history.replaceState(null, "", REDIRECT);
    if (h.get("error")) { show("Discord sign-in was cancelled. Tap Verify to try again."); return; }
    let expect = null; try { expect = sessionStorage.getItem(KEY + "-state"); sessionStorage.removeItem(KEY + "-state"); } catch (e) {}
    if (!expect || h.get("state") !== expect) { show("That sign-in link didn't come from this app. Tap Verify to try again."); return; }
    show("Checking your clearance…", true);
    try {
      const res = await fetch("https://discord.com/api/v10/users/@me/guilds/" + GZMC.GUILD_ID + "/member", {
        headers: { Authorization: "Bearer " + h.get("access_token") }
      });
      if (res.status === 404 || res.status === 403) { fail("You're not in the Gray Zone Masters Community Discord yet. Join, get verified, then tap Verify again."); return; }
      if (res.status === 429) { show("Discord is busy. Wait a moment and tap Verify again."); return; }
      if (!res.ok) { show("Couldn't reach Discord (error " + res.status + "). Tap Verify to try again."); return; }
      const m = await res.json();
      if (GZMC.VERIFIED_ROLE_ID && !(m.roles || []).includes(GZMC.VERIFIED_ROLE_ID)) {
        fail("You're in the server but not verified yet. Finish verification in the GZMC Discord, then tap Verify again.");
        return;
      }
      const name = (m.nick || (m.user && (m.user.global_name || m.user.username)) || "").slice(0, 32);
      write({ ok: true, name, until: Date.now() + GZMC.RECHECK_DAYS * 864e5 });
      root.dataset.operator = name;
      root.classList.remove("gated");
      gate.remove();
    } catch (e) {
      show("No connection to Discord. Check your signal and tap Verify again.");
    }
  }
  function fail(text) { write({ ok: false, reason: text, until: 0 }); show(text); showJoin(); }
})();
