require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Events,
  EmbedBuilder,
  PermissionsBitField
} = require("discord.js");
const { loadStore, saveStore, getGuildConfig, setGuildConfig, addSuggestion } = require("./src/store");
const { answerQuestion, getAiStatus } = require("./src/ai");
const { getFaqAnswer, formatFaqs } = require("./src/faqs");
const { buildDigest } = require("./src/digest");

if (!process.env.DISCORD_TOKEN) {
  console.error("Missing DISCORD_TOKEN. Copy .env.example to .env and add your bot token.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

loadStore();

function isAdmin(interaction) {
  return interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild) ||
    interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);
}

async function requireAdmin(interaction) {
  if (isAdmin(interaction)) return true;
  await interaction.reply({ content: "Is command ke liye Manage Server permission chahiye.", ephemeral: true });
  return false;
}

client.once(Events.ClientReady, readyClient => {
  console.log(`ServerBrain AI is online as ${readyClient.user.tag}`);
  console.log(`AI status: ${getAiStatus()}`);
});

client.on(Events.GuildMemberAdd, async member => {
  try {
    const config = getGuildConfig(member.guild.id);
    if (!config.welcomeChannelId) return;
    const channel = await member.guild.channels.fetch(config.welcomeChannelId).catch(() => null);
    if (!channel || !channel.isTextBased()) return;
    const welcome = (config.welcomeMessage || "Welcome {user} to **{server}**! Check the rules and enjoy your stay.")
      .replaceAll("{user}", `<@${member.id}>`)
      .replaceAll("{server}", member.guild.name);
    await channel.send({ content: welcome, allowedMentions: { users: [member.id] } });
  } catch (error) {
    console.error("Welcome handler error:", error.message);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    const command = interaction.commandName;

    if (command === "help") {
      const embed = new EmbedBuilder()
        .setColor(0x8B5CF6)
        .setTitle("ServerBrain AI — Help")
        .setDescription("A friendly, open-source community manager. Hindi aur Hinglish support included.")
        .addFields(
          { name: "/ask question", value: "Ask a community question; checks saved FAQs first." },
          { name: "/faq-list", value: "Show saved FAQs." },
          { name: "/faq-add question answer", value: "Add an FAQ (Manage Server)." },
          { name: "/suggest idea", value: "Send a community suggestion." },
          { name: "/welcome-setup channel message", value: "Configure welcome messages (Manage Server)." },
          { name: "/digest", value: "Post a simple activity report (Manage Server)." },
          { name: "/brain-status", value: "Show configuration and optional AI status." }
        )
        .setFooter({ text: "Tip: configure FAQs first so the bot can answer without an AI API." });
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (command === "brain-status") {
      const config = getGuildConfig(interaction.guildId);
      return interaction.reply({
        embeds: [new EmbedBuilder()
          .setColor(0x8B5CF6)
          .setTitle("ServerBrain status")
          .addFields(
            { name: "Saved FAQs", value: String(config.faqs.length), inline: true },
            { name: "Welcome channel", value: config.welcomeChannelId ? `<#${config.welcomeChannelId}>` : "Not configured", inline: true },
            { name: "Optional AI", value: getAiStatus(), inline: true }
          )
          .setDescription("Basic features work without an AI key.")],
        ephemeral: true
      });
    }

    if (command === "ask") {
      await interaction.deferReply();
      const question = interaction.options.getString("question", true);
      const config = getGuildConfig(interaction.guildId);
      const faq = getFaqAnswer(config.faqs, question);

      if (faq) {
        return interaction.editReply(`📚 **Server FAQ**\n${faq}`);
      }

      const answer = await answerQuestion({
        question,
        serverName: interaction.guild.name,
        faqs: config.faqs
      });
      return interaction.editReply(answer);
    }

    if (command === "faq-list") {
      const faqs = getGuildConfig(interaction.guildId).faqs;
      return interaction.reply({
        content: faqs.length ? formatFaqs(faqs) : "Abhi koi FAQ save nahi hai. Admin `/faq-add` se FAQs add kar sakta hai.",
        ephemeral: true
      });
    }

    if (command === "faq-add") {
      if (!(await requireAdmin(interaction))) return;
      const question = interaction.options.getString("question", true).trim();
      const answer = interaction.options.getString("answer", true).trim();
      if (question.length > 180 || answer.length > 900) {
        return interaction.reply({ content: "Question 180 aur answer 900 characters se chhota rakho.", ephemeral: true });
      }
      const config = getGuildConfig(interaction.guildId);
      const existing = config.faqs.findIndex(item => item.question.toLowerCase() === question.toLowerCase());
      if (existing >= 0) config.faqs[existing] = { question, answer };
      else config.faqs.push({ question, answer });
      setGuildConfig(interaction.guildId, config);
      return interaction.reply({ content: `✅ FAQ save ho gaya: **${question}**`, ephemeral: true });
    }

    if (command === "suggest") {
      const idea = interaction.options.getString("idea", true).trim();
      if (idea.length > 900) {
        return interaction.reply({ content: "Suggestion 900 characters se chhoti rakho.", ephemeral: true });
      }
      const record = addSuggestion({
        guildId: interaction.guildId,
        userId: interaction.user.id,
        username: interaction.user.username,
        idea,
        createdAt: new Date().toISOString()
      });

      const configuredChannelId = getGuildConfig(interaction.guildId).suggestionsChannelId ||
        process.env.SUGGESTIONS_CHANNEL_ID;
      if (configuredChannelId) {
        const channel = await interaction.guild.channels.fetch(configuredChannelId).catch(() => null);
        if (channel && channel.isTextBased()) {
          const embed = new EmbedBuilder()
            .setColor(0x22C55E)
            .setTitle(`Community suggestion #${record.id}`)
            .setDescription(idea)
            .addFields({ name: "Submitted by", value: `<@${interaction.user.id}>` })
            .setTimestamp(new Date());
          await channel.send({ embeds: [embed], allowedMentions: { users: [] } });
        }
      }
      return interaction.reply({ content: "💡 Suggestion save ho gayi! Thanks for helping the community.", ephemeral: true });
    }

    if (command === "welcome-setup") {
      if (!(await requireAdmin(interaction))) return;
      const channel = interaction.options.getChannel("channel", true);
      const message = interaction.options.getString("message") ||
        "Welcome {user} to **{server}**! Check the rules and enjoy your stay.";
      if (!channel.isTextBased()) {
        return interaction.reply({ content: "Text channel select karo.", ephemeral: true });
      }
      const config = getGuildConfig(interaction.guildId);
      config.welcomeChannelId = channel.id;
      config.welcomeMessage = message.slice(0, 900);
      setGuildConfig(interaction.guildId, config);
      return interaction.reply({
        content: `✅ Welcome messages ${channel} mein set ho gaye.\nPlaceholders: \`{user}\`, \`{server}\``,
        ephemeral: true
      });
    }

    if (command === "suggestion-channel") {
      if (!(await requireAdmin(interaction))) return;
      const channel = interaction.options.getChannel("channel", true);
      if (!channel.isTextBased()) {
        return interaction.reply({ content: "Text channel select karo.", ephemeral: true });
      }
      const config = getGuildConfig(interaction.guildId);
      config.suggestionsChannelId = channel.id;
      setGuildConfig(interaction.guildId, config);
      return interaction.reply({ content: `✅ Suggestions ab ${channel} mein post hongi.`, ephemeral: true });
    }

    if (command === "digest") {
      if (!(await requireAdmin(interaction))) return;
      await interaction.deferReply({ ephemeral: true });
      const digest = await buildDigest(interaction.guild);
      const embed = new EmbedBuilder()
        .setColor(0x8B5CF6)
        .setTitle("Community snapshot")
        .setDescription(digest)
        .setFooter({ text: "Snapshot is based on currently available Discord data, not full historical analytics." })
        .setTimestamp();
      await interaction.channel.send({ embeds: [embed] });
      return interaction.editReply("📊 Community snapshot channel mein post kar diya.");
    }

  } catch (error) {
    console.error("Command error:", error);
    const message = "Oops, command run nahi ho payi. Bot permissions aur console logs check karo.";
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(message).catch(() => {});
    } else {
      await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
