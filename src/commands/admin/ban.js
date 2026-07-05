const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { logAction } = require('../../utils/logHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bannir un membre du serveur')
    .addUserOption((opt) =>
      opt.setName('membre').setDescription('Le membre à bannir').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('raison').setDescription('Raison du bannissement').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('membre');
    const raison = interaction.options.getString('raison') || 'Aucune raison fournie';
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);

    if (member && !member.bannable) {
      return interaction.reply({
        content: '❌ Je ne peux pas bannir ce membre (rôle trop élevé ou permissions insuffisantes).',
        ephemeral: true,
      });
    }

    try {
      await interaction.guild.members.ban(target.id, { reason: raison });
    } catch (err) {
      return interaction.reply({
        content: `❌ Erreur lors du bannissement : ${err.message}`,
        ephemeral: true,
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0xe74c3c)
      .setTitle('🔨 Membre banni')
      .addFields(
        { name: 'Membre', value: `${target.tag} (${target.id})` },
        { name: 'Modérateur', value: `${interaction.user.tag}` },
        { name: 'Raison', value: raison }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await logAction(interaction.guild, embed);
  },
};
