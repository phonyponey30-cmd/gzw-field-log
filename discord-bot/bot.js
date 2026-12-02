const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, MessageFlags } = require("discord.js");
const store = require("./store");
const startApi = require("./api");

const { DISCORD_TOKEN, PORT = 3000, TRACKER_ORIGIN = "https://phonyponey30-cmd.github.io" } = process.env;
if (!DISCORD_TOKEN) { console.error("Set DISCORD_TOKEN"); process.exit(1); }

const pick = list => list.map(v => (Array.isArray(v) ? { name: v[0], value: v[1] } : { name: v, value: v }));
const faction = o => o.setName("faction").setDescription("Defaults to the one selected in the tracker").addChoices(...pick(["LRI", "MSS", "CSI"]));
const AREAS = ["Ban Pa", "Blue Lagoon", "Fort Narith", "Ground Zero", "Hunter's Paradise", "Kiu Vongsa", "Midnight Sapphire", "Nam Thaven", "Pha Lang", "Pha Lang Airfield", "Sawmill", "Tiger Bay", "YBL-1"];
const VENDORS = [["Handshake", "handshake"], ["Gunny", "gunny"], ["Lab Rat", "labrat"], ["Banshee", "banshee"], ["Artisan", "artisan"], ["Turncoat", "turncoat"]];
const money = (o, name, desc) => o.setName(name).setDescription(desc).setMinValue(0).setMaxValue(999999999);

const commands = [
  new SlashCommandBuilder().setName("link").setDescription("Get a private key to connect your tracker"),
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
  new SlashCommandBuilder().setName("recent").setDescription("Show your last 10 entries"),
  new SlashCommandBuilder().setName("undo").setDescription("Remove your last entry (only works before it syncs)"),
].map(c => c.toJSON());

const describe = e => `${e.type}: ${Object.entries(e.data).map(([k, v]) => `${k}=${v}`).join(", ")}`;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.once("ready", async () => {
  await new REST().setToken(DISCORD_TOKEN).put(Routes.applicationCommands(client.user.id), { body: commands });
  console.log(`Ready as ${client.user.tag}`);
});
client.on("interactionCreate", async i => {
  if (!i.isChatInputCommand()) return;
  const reply = content => i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
  const id = i.user.id;
  try {
    if (i.commandName === "link") return await reply(`Your private key (don't share it):\n\`${store.newKey(id)}\`\nIn the tracker, tap **DISCORD SETUP** and paste the bot address and this key. Running /link again replaces it.`);
    if (i.commandName === "recent") return await reply(store.list(id).slice(-10).map(describe).join("\n").slice(0, 1900) || "Nothing logged yet.");
    if (i.commandName === "undo") { const e = store.undo(id); return await reply(e ? `Removed ${describe(e)}\nIf your tracker already synced it, delete it there too.` : "Nothing to undo."); }
    const data = Object.fromEntries(i.options.data.map(o => [o.name, o.value]));
    if (i.commandName === "vendor" && ["loyalty", "done", "total"].every(k => data[k] === undefined)) return await reply("Give at least one of loyalty, done or total.");
    store.add(id, i.commandName, data);
    await reply(`Logged ${describe({ type: i.commandName, data })}\nSync your tracker to pull it in.`);
  } catch (err) { console.error(err); }
});

startApi(PORT, TRACKER_ORIGIN);
client.login(DISCORD_TOKEN);
