// Per-user queue of entries, saved to a JSON file.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const FILE = path.join(DIR, "queue.json");

let db = { users: {} };
if (fs.existsSync(FILE)) db = JSON.parse(fs.readFileSync(FILE, "utf8"));
function save() {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(db));
  fs.renameSync(FILE + ".tmp", FILE);
}
function user(id) {
  if (!db.users[id]) db.users[id] = { key: null, next: 1, events: [] };
  return db.users[id];
}
module.exports = {
  newKey(id) { const u = user(id); u.key = crypto.randomBytes(24).toString("hex"); save(); return u.key; },
  add(id, type, data) {
    const u = user(id);
    u.events.push({ id: u.next++, t: Date.now(), type, data });
    u.events = u.events.slice(-500);
    save();
  },
  undo(id) { const e = user(id).events.pop(); if (e) save(); return e; },
  list(id) { return user(id).events; },
  byKey(key) { return Object.values(db.users).find(u => u.key && u.key === key) || null; },
};
