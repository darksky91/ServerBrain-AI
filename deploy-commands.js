require("dotenv").config();

const { REST, Routes, SlashCommandBuilder, ChannelType } = require("discord.js");

if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) {
  console.error("Set DISCORD_TOKEN and CLIENT_ID in .env first.");
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show ServerBrain commands"),
  new SlashCommandBuilder()
    .setName("brain-status")
    .setDescription("Show this server's ServerBrain configuration"),
  new SlashCommandBuilder()
    .setName("ask")
    .setDescription("Ask a question about the community")
    .addStringOption(option => option.setName("question").setDescription("Question in Hindi, Hinglish, or English").setRequired(true).setMaxLength(700)),
  new SlashCommandBuilder()
    .setName("faq-list")
    .setDescription("Show saved server FAQs"),
  new SlashCommandBuilder()
    .setName("faq-add")
    .setDescription("Add or update a server FAQ (Manage Server)")
    .addStringOption(option => option.setName("question").setDescription("FAQ question").setRequired(true).setMaxLength(180))
    .addStringOption(option => option.setName("answer").setDescription("Official answer").setRequired(true).setMaxLength(900)),
  new SlashCommandBuilder()
    .setName("suggest")
    .setDescription("Submit a community idea")
    .addStringOption(option => option.setName("idea").setDescription("Your idea").setRequired(true).setMaxLength(900)),
  new SlashCommandBuilder()
    .setName("welcome-setup")
    .setDescription("Configure welcome messages (Manage Server)")
    .addChannelOption(option => option.setName("channel").setDescription("Welcome channel").setRequired(true).addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement))
    .addStringOption(option => option.setName("message").setDescription("Optional message; placeholders: {user}, {server}").setRequired(false).setMaxLength(900)),
  new SlashCommandBuilder()
    .setName("suggestion-channel")
    .setDescription("Choose where suggestions are posted (Manage Server)")
    .addChannelOption(option => option.setName("channel").setDescription("Suggestions channel").setRequired(true).addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),
  new SlashCommandBuilder()
    .setName("digest")
    .setDescription("Post a basic community snapshot (Manage Server)")
].map(command => command.toJSON());

async function main() {
  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
  const route = process.env.GUILD_ID
    ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
    : Routes.applicationCommands(process.env.CLIENT_ID);

  console.log(process.env.GUILD_ID
    ? "Registering commands to test server (usually fast)..."
    : "Registering global commands (may take a while to appear)...");

  await rest.put(route, { body: commands });
  console.log(`Registered ${commands.length} slash commands.`);
}

main().catch(error => {
  console.error("Command registration failed:", error);
  process.exit(1);
});
