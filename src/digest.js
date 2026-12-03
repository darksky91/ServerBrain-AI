
async function buildDigest(guild) {
  const memberCount = guild.memberCount ?? "Unknown";

  const channels = guild.channels.cache.filter(
    channel => channel.isTextBased() && !channel.isThread()
  );

  const channelCount = channels.size;

  const rolesCount = guild.roles.cache.filter(
    role => role.id !== guild.id
  ).size;

  return [
    `**Members:** ${memberCount}`,
    `**Text-capable channels:** ${channelCount}`,
    `**Custom roles:** ${rolesCount}`,
    "",
    "Ye current server snapshot hai, historical activity report nahi."
  ].join("\n");
}

module.exports = { buildDigest };
