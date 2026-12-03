// Applies one Discord command to the tracker state.
module.exports = function apply(state, type, d) {
  const f = d.faction || state.faction || "LRI";
  const p = state.profiles[f];
  if (type === "level") p.level = d.level;
  else if (type === "money") p.cash = String(d.amount);
  else if (type === "vendor") {
    const v = p.vendors[d.name];
    if (d.loyalty !== undefined) v.lvl = d.loyalty;
    if (d.done !== undefined) v.done = d.done;
    if (d.total !== undefined) v.total = d.total;
  } else if (type === "raid") {
    p.ops.unshift({ t: Date.now(), zone: d.area, loc: d.location || "", out: d.outcome, gear: !!d.gear_lost, tasks: d.tasks || 0, loot: d.loot || 0, sold: d.sold || 0, mode: d.mode || "PvE", note: d.note || "", fac: f, wipe: p.wipe, party: [] });
  } else if (type === "goal") p.objs.unshift({ text: d.text, cat: d.category || "Task", done: false });
};
