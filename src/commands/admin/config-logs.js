const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { updateGuildConfig } = require('../../utils/storage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('config-logs')
    .setDescription('Définir le salon où seront envoyés les logs de modération')
    .addChannelOption((opt) =>
      opt
        .setName('salon')
        .setDescription('Le salon de logs')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const salon = interaction.options.getChannel('salon');
    updateGuildConfig(interaction.guild.id, (cfg) => {
      cfg.admin.logsChannelId = salon.id;
    });
    await interaction.reply({
      content: `✅ Le salon de logs de modération est maintenant ${salon}.`,
      ephemeral: true,
    });
  },
};
