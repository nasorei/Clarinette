const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { updateGuildConfig, getGuildConfig } = require('../../utils/storage');
const { getStreamInfo } = require('../../utils/twitch');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('twitch')
    .setDescription('Gérer les notifications de live Twitch')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('ajouter')
        .setDescription('Ajouter une chaîne Twitch à suivre')
        .addStringOption((opt) =>
          opt
            .setName('pseudo')
            .setDescription("Le nom d'utilisateur Twitch (ex: zerator)")
            .setRequired(true)
        )
        .addChannelOption((opt) =>
          opt
            .setName('salon')
            .setDescription('Salon Discord où poster les annonces')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName('message')
            .setDescription('Message custom (utilise {streamer})')
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('retirer')
        .setDescription('Retirer une chaîne Twitch suivie')
        .addStringOption((opt) =>
          opt.setName('pseudo').setDescription('Le nom d\'utilisateur Twitch').setRequired(true)
        )
    )
    .addSubcommand((sub) => sub.setName('liste').setDescription('Voir les chaînes Twitch suivies')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'ajouter') {
      const pseudo = interaction.options.getString('pseudo').toLowerCase().trim();
      const salon = interaction.options.getChannel('salon');
      const message = interaction.options.getString('message') || '📢 {streamer} est en live !';

      const config = getGuildConfig(guildId);
      if (config.notifications.twitch.some((t) => t.login === pseudo)) {
        return interaction.reply({ content: '❌ Cette chaîne est déjà suivie.', ephemeral: true });
      }

      await interaction.deferReply();

      let user;
      try {
        user = await getStreamInfo(pseudo);
      } catch (err) {
        return interaction.editReply(`❌ Erreur lors de la vérification du pseudo : ${err.message}`);
      }

      if (!user) {
        return interaction.editReply(`❌ Aucune chaîne Twitch trouvée pour le pseudo **${pseudo}**.`);
      }

      updateGuildConfig(guildId, (cfg) => {
        cfg.notifications.twitch.push({
          login: pseudo,
          discordChannelId: salon.id,
          message,
          isLive: Boolean(user.stream),
        });
      });

      return interaction.editReply(
        `✅ La chaîne Twitch **${user.displayName}** sera annoncée dans ${salon} quand elle passera en live.`
      );
    }

    if (sub === 'retirer') {
      const pseudo = interaction.options.getString('pseudo').toLowerCase().trim();
      let removed = false;
      updateGuildConfig(guildId, (cfg) => {
        const before = cfg.notifications.twitch.length;
        cfg.notifications.twitch = cfg.notifications.twitch.filter((t) => t.login !== pseudo);
        removed = cfg.notifications.twitch.length < before;
      });
      return interaction.reply(
        removed ? `✅ **${pseudo}** ne sera plus suivi.` : `❌ **${pseudo}** n'était pas suivi.`
      );
    }

    if (sub === 'liste') {
      const config = getGuildConfig(guildId);
      if (config.notifications.twitch.length === 0) {
        return interaction.reply('Aucune chaîne Twitch suivie pour le moment.');
      }
      const lines = config.notifications.twitch.map(
        (t) => `• **${t.login}** → <#${t.discordChannelId}> ${t.isLive ? '🔴 (en live)' : ''}`
      );
      return interaction.reply(lines.join('\n'));
    }
  },
};
