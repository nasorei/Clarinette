const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { updateGuildConfig, getGuildConfig } = require('../../utils/storage');
const { fetchLatestVideo } = require('../../utils/youtube');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('youtube')
    .setDescription('Gérer les notifications de nouvelles vidéos YouTube')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('ajouter')
        .setDescription('Ajouter une chaîne YouTube à suivre')
        .addStringOption((opt) =>
          opt
            .setName('id-chaine')
            .setDescription("L'ID de la chaîne YouTube (commence par UC...)")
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
            .setDescription('Message custom (utilise {channel})')
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('retirer')
        .setDescription('Retirer une chaîne YouTube suivie')
        .addStringOption((opt) =>
          opt.setName('id-chaine').setDescription("L'ID de la chaîne YouTube").setRequired(true)
        )
    )
    .addSubcommand((sub) => sub.setName('liste').setDescription('Voir les chaînes YouTube suivies')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'ajouter') {
      const channelId = interaction.options.getString('id-chaine').trim();
      const salon = interaction.options.getChannel('salon');
      const message = interaction.options.getString('message') || '📺 Nouvelle vidéo de {channel} !';

      const config = getGuildConfig(guildId);
      if (config.notifications.youtube.some((y) => y.channelId === channelId)) {
        return interaction.reply({ content: '❌ Cette chaîne est déjà suivie.', ephemeral: true });
      }

      await interaction.deferReply();

      let latest = null;
      try {
        latest = await fetchLatestVideo(channelId);
      } catch (err) {
        return interaction.editReply(
          `❌ Impossible de récupérer cette chaîne. Vérifie l'ID (${err.message}).`
        );
      }

      updateGuildConfig(guildId, (cfg) => {
        cfg.notifications.youtube.push({
          channelId,
          name: latest ? latest.author : channelId,
          discordChannelId: salon.id,
          message,
          lastVideoId: latest ? latest.videoId : null,
        });
      });

      return interaction.editReply(
        `✅ La chaîne YouTube **${latest ? latest.author : channelId}** sera annoncée dans ${salon} à chaque nouvelle vidéo.`
      );
    }

    if (sub === 'retirer') {
      const channelId = interaction.options.getString('id-chaine').trim();
      let removed = false;
      updateGuildConfig(guildId, (cfg) => {
        const before = cfg.notifications.youtube.length;
        cfg.notifications.youtube = cfg.notifications.youtube.filter(
          (y) => y.channelId !== channelId
        );
        removed = cfg.notifications.youtube.length < before;
      });
      return interaction.reply(
        removed ? '✅ Chaîne retirée du suivi.' : "❌ Cette chaîne n'était pas suivie."
      );
    }

    if (sub === 'liste') {
      const config = getGuildConfig(guildId);
      if (config.notifications.youtube.length === 0) {
        return interaction.reply('Aucune chaîne YouTube suivie pour le moment.');
      }
      const lines = config.notifications.youtube.map(
        (y) => `• **${y.name}** (${y.channelId}) → <#${y.discordChannelId}>`
      );
      return interaction.reply(lines.join('\n'));
    }
  },
};
