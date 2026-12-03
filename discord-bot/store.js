// One shared tracker state per Discord user, plus sign-in sessions. Saved to a JSON file.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const FILE = path.join(DIR, "state.json");

let db = { users: {}, sessions: {} };
if (fs.existsSync(FILE)) db = JSON.parse(fs.readFileSync(FILE, "utf8"));
function save() {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(db));
  fs.renameSync(FILE + ".tmp", FILE);
}
const hash = t => crypto.createHash("sha256").update(t).digest("hex");
const get = id => db.users[id] || null;
const user = id => (db.users[id] ||= { version: 0, state: null, previous: null });
module.exports = {
  get,
  newSession(id) { const t = crypto.randomBytes(32).toString("hex"); db.sessions[hash(t)] = id; user(id); save(); return t; },
  sessionUser: t => db.sessions[hash(t)] || null,
  // Tracker upload. Refused if something else changed the state since it was read.
  put(id, version, state) {
    const u = user(id);
    if (version !== u.version) return false;
    u.state = state; u.version++; u.previous = null; save(); return true;
  },
  // Discord command
  change(id, fn) { const u = user(id); const before = structuredClone(u.state); fn(u.state); u.previous = before; u.version++; save(); },
  undo(id) { const u = user(id); if (!u.previous) return false; u.state = u.previous; u.previous = null; u.version++; save(); return true; },
};
