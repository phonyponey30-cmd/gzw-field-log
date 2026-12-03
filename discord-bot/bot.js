const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, MessageFlags } = require("discord.js");
const store = require("./store");
const startApi = require("./api");
const apply = require("./apply");

const { DISCORD_TOKEN, PORT = 3000 } = process.env;
if (!DISCORD_TOKEN) { console.error("Set DISCORD_TOKEN"); process.exit(1); }

const pick = list => list.map(v => (Array.isArray(v) ? { name: v[0], value: v[1] } : { name: v, value: v }));
const faction = o => o.setName("faction").setDescription("Defaults to the one selected in the tracker").addChoices(...pick(["LRI", "MSS", "CSI"]));
const AREAS = ["Ban Pa", "Blue Lagoon", "Fort Narith", "Ground Zero", "Hunter's Paradise", "Kiu Vongsa", "Midnight Sapphire", "Nam Thaven", "Pha Lang", "Pha Lang Airfield", "Sawmill", "Tiger Bay", "YBL-1"];
const VENDORS = [["Handshake", "handshake"], ["Gunny", "gunny"], ["Lab Rat", "labrat"], ["Banshee", "banshee"], ["Artisan", "artisan"], ["Turncoat", "turncoat"]];
const money = (o, name, desc) => o.setName(name).setDescription(desc).setMinValue(0).setMaxValue(999999999);

const commands = [
  new SlashCommandBuilder().setName("stats").setDescription("Show your tracker progress").addStringOption(faction),
  new SlashCommandBuilder().setName("level").setDescription("Set operator level")
    .addIntegerOption(o => o.setName("level").setDescription("1-99").setRequired(true).setMinValue(1).setMaxValue(99))
    .addStringOption(faction),
  new SlashCommandBuilder().setName("money").setDescription("Set your money balance")
    .addIntegerOption(o => money(o, "amount", "Balance in $").setRequired(true))
    .addStringOption(faction),
  new SlashCommandBuilder().setName("vendor").setDescription("Update a vendor")
    .addStringOption(o => o.setName("name").setDescription("Vendor").setRequired(true).addChoices(...pick(VENDORS)))
    .addIntegerOption(o => o.setName("loyalty").setDescription("1-5").setMinValue(1).setMaxValue(5))
    .addIntegerOption(o => o.setName("done").setDescription("Tasks done").setMinValue(0).setMaxValue(999))
    .addIntegerOption(o => o.setName("total").setDescription("Tasks total").setMinValue(0).setMaxValue(999))
    .addStringOption(faction),
  new SlashCommandBuilder().setName("raid").setDescription("Log a deployment")
    .addStringOption(o => o.setName("area").setDescription("Area").setRequired(true).addChoices(...pick(AREAS)))
    .addStringOption(o => o.setName("outcome").setDescription("How it ended").setRequired(true).addChoices(...pick([["Safe log off", "EXFIL"], ["KIA", "KIA"], ["MIA", "MIA"]])))
    .addStringOption(o => o.setName("location").setDescription("Landing zone or building").setMaxLength(40))
    .addBooleanOption(o => o.setName("gear_lost").setDescription("Lost your gear?"))
    .addIntegerOption(o => money(o, "loot", "Loot value $"))
    .addIntegerOption(o => money(o, "sold", "Sold earnings $"))
    .addIntegerOption(o => o.setName("tasks").setDescription("Tasks done").setMinValue(0).setMaxValue(999))
    .addStringOption(o => o.setName("mode").setDescription("Mode").addChoices(...pick(["PvE", "PvEvP"])))
    .addStringOption(o => o.setName("note").setDescription("Notes").setMaxLength(120))
    .addStringOption(faction),
  new SlashCommandBuilder().setName("goal").setDescription("Add a goal")
    .addStringOption(o => o.setName("text").setDescription("Task, gear or key").setRequired(true).setMaxLength(80))
    .addStringOption(o => o.setName("category").setDescription("Category").addChoices(...pick(["Task", "Gear", "Key", "Other"])))
    .addStringOption(faction),
  new SlashCommandBuilder().setName("recent").setDescription("Show your last 10 deployments"),
  new SlashCommandBuilder().setName("undo").setDescription("Undo your last Discord entry"),
].map(c => c.toJSON());

const describe = (type, data) => `${type}: ${Object.entries(data).map(([k, v]) => `${k}=${v}`).join(", ")}`;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.once("clientReady", async () => {
  await new REST().setToken(DISCORD_TOKEN).put(Routes.applicationCommands(client.user.id), { body: commands });
  console.log(`Ready as ${client.user.tag}`);
});
client.on("interactionCreate", async i => {
  if (!i.isChatInputCommand()) return;
  const reply = content => i.reply({ content: content.slice(0, 1900), flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
  const id = i.user.id;
  try {
    const u = store.get(id);
    if (!u || !u.state) return await reply("Open your tracker and tap **SIGN IN WITH DISCORD** first, so I have your progress.");
    const data = Object.fromEntries(i.options.data.map(o => [o.name, o.value]));
    const f = data.faction || u.state.faction || "LRI";
    const p = u.state.profiles[f];
    if (i.commandName === "stats") return await reply(`**${f}** ${p.callsign || ""}\nLevel ${p.level} · Wipe ${p.wipe} · $${Number(p.cash || 0).toLocaleString("en-GB")}\nDeployments: ${p.ops.length}\n${Object.entries(p.vendors).map(([n, v]) => `${n}: LL${v.lvl} ${v.done}/${v.total}`).join("\n")}`);
    if (i.commandName === "recent") return await reply(p.ops.slice(0, 10).map(o => `${o.zone} · ${o.out} · sold $${o.sold || 0}`).join("\n") || "No deployments yet.");
    if (i.commandName === "undo") return await reply(store.undo(id) ? "Undone." : "Nothing to undo. The tracker may have changed since your last command.");
    if (i.commandName === "vendor" && ["loyalty", "done", "total"].every(k => data[k] === undefined)) return await reply("Give at least one of loyalty, done or total.");
    store.change(id, state => apply(state, i.commandName, data));
    await reply(`Saved to ${f}. ${describe(i.commandName, data)}`);
  } catch (err) { console.error(err); }
});

startApi(PORT);
client.login(DISCORD_TOKEN);
