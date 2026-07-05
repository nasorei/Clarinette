const { getGuildConfig } = require('./storage');

async function logAction(guild, embed) {
  const config = getGuildConfig(guild.id);
  const channelId = config.admin.logsChannelId;
  if (!channelId) return;
  const channel = guild.channels.cache.get(channelId);
  if (!channel) return;
  channel.send({ embeds: [embed] }).catch(() => {});
}

module.exports = { logAction };
