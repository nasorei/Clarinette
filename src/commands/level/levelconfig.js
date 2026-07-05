const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { updateGuildConfig, getGuildConfig } = require('../../utils/storage');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('levelconfig')
    .setDescription('Configurer le système de levels/récompenses')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('salon-annonce')
        .setDescription('Définir le salon où annoncer les passages de niveau')
        .addChannelOption((opt) =>
          opt
            .setName('salon')
            .setDescription('Salon (laisser vide = annoncer dans le salon où le membre a parlé)')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('message')
        .setDescription('Personnaliser le message de passage de niveau')
        .addStringOption((opt) =>
          opt
            .setName('texte')
            .setDescription('Utilise {user} et {level} comme variables')
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('ajouter-recompense')
        .setDescription("Ajouter un rôle donné automatiquement à partir d'un niveau")
        .addIntegerOption((opt) =>
          opt.setName('niveau').setDescription('Niveau requis').setRequired(true).setMinValue(1)
        )
        .addRoleOption((opt) =>
          opt.setName('role').setDescription('Rôle à attribuer').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('retirer-recompense')
        .setDescription('Retirer une récompense de niveau')
        .addIntegerOption((opt) =>
          opt.setName('niveau').setDescription('Niveau concerné').setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub.setName('liste-recompenses').setDescription('Voir toutes les récompenses configurées')
    )
    .addSubcommand((sub) =>
      sub
        .setName('activer')
        .setDescription('Activer ou désactiver le système de levels')
        .addBooleanOption((opt) =>
          opt.setName('etat').setDescription('true = activé, false = désactivé').setRequired(true)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'salon-annonce') {
      const salon = interaction.options.getChannel('salon');
      updateGuildConfig(guildId, (cfg) => {
        cfg.level.announceChannelId = salon ? salon.id : null;
      });
      return interaction.reply(
        salon
          ? `✅ Les passages de niveau seront annoncés dans ${salon}.`
          : '✅ Les passages de niveau seront annoncés dans le salon où le membre a parlé.'
      );
    }

    if (sub === 'message') {
      const texte = interaction.options.getString('texte');
      updateGuildConfig(guildId, (cfg) => {
        cfg.level.levelUpMessage = texte;
      });
      return interaction.reply(`✅ Message de level up mis à jour :\n> ${texte}`);
    }

    if (sub === 'ajouter-recompense') {
      const niveau = interaction.options.getInteger('niveau');
      const role = interaction.options.getRole('role');
      updateGuildConfig(guildId, (cfg) => {
        cfg.level.rewards = cfg.level.rewards.filter((r) => r.level !== niveau);
        cfg.level.rewards.push({ level: niveau, roleId: role.id });
        cfg.level.rewards.sort((a, b) => a.level - b.level);
      });
      return interaction.reply(`✅ Le rôle ${role} sera attribué au niveau **${niveau}**.`);
    }

    if (sub === 'retirer-recompense') {
      const niveau = interaction.options.getInteger('niveau');
      updateGuildConfig(guildId, (cfg) => {
        cfg.level.rewards = cfg.level.rewards.filter((r) => r.level !== niveau);
      });
      return interaction.reply(`✅ Récompense du niveau **${niveau}** retirée.`);
    }

    if (sub === 'liste-recompenses') {
      const config = getGuildConfig(guildId);
      if (config.level.rewards.length === 0) {
        return interaction.reply('Aucune récompense configurée.');
      }
      const lines = config.level.rewards.map((r) => `Niveau **${r.level}** → <@&${r.roleId}>`);
      return interaction.reply(lines.join('\n'));
    }

    if (sub === 'activer') {
      const etat = interaction.options.getBoolean('etat');
      updateGuildConfig(guildId, (cfg) => {
        cfg.level.enabled = etat;
      });
      return interaction.reply(`✅ Système de levels ${etat ? 'activé' : 'désactivé'}.`);
    }
  },
};
