const { EmbedBuilder } = require('discord.js');
const { getGuildConfig } = require('../utils/storage');
const levelManager = require('../utils/levelManager');

module.exports = {
  name: 'messageCreate',
  once: false,
  async execute(message) {
    if (message.author.bot || !message.guild) return;

    const config = getGuildConfig(message.guild.id);
    if (!config.level.enabled) return;
    if (config.level.ignoredChannels.includes(message.channel.id)) return;

    if (!levelManager.canGainXp(message.guild.id, message.author.id, config.level.cooldownSeconds)) {
      return;
    }

    const { xpMin, xpMax } = config.level;
    const gained = Math.floor(Math.random() * (xpMax - xpMin + 1)) + xpMin;

    levelManager.updateLastMessageAt(message.guild.id, message.author.id);
    const result = levelManager.addXp(message.guild.id, message.author.id, gained);

    if (result.leveledUp) {
      await handleLevelUp(message, result.newLevel, config);
    }
  },
};

async function handleLevelUp(message, newLevel, config) {
  const targetChannel = config.level.announceChannelId
    ? message.guild.channels.cache.get(config.level.announceChannelId)
    : message.channel;

  if (!targetChannel) return;

  const text = (config.level.levelUpMessage || 'GG {user}, niveau {level} !')
    .replace('{user}', message.author.toString())
    .replace('{level}', newLevel);

  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setDescription(text)
    .setThumbnail(message.author.displayAvatarURL());

  await targetChannel.send({ embeds: [embed] }).catch(() => {});

  // Attribution du rôle récompense si configuré pour ce niveau
  const reward = config.level.rewards.find((r) => r.level === newLevel);
  if (reward) {
    const member = await message.guild.members.fetch(message.author.id).catch(() => null);
    if (member) {
      await member.roles.add(reward.roleId).catch(() => {});
    }
  }
}
