const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { logAction } = require('../../utils/logHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Rendre muet un membre pendant une durée donnée (timeout Discord)')
    .addUserOption((opt) =>
      opt.setName('membre').setDescription('Le membre à rendre muet').setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt
        .setName('minutes')
        .setDescription('Durée du mute en minutes (max 40320 = 28 jours)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(40320)
    )
    .addStringOption((opt) =>
      opt.setName('raison').setDescription('Raison du mute').setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('membre');
    const minutes = interaction.options.getInteger('minutes');
    const raison = interaction.options.getString('raison') || 'Aucune raison fournie';
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);

    if (!member) {
      return interaction.reply({ content: '❌ Membre introuvable.', ephemeral: true });
    }
    if (!member.moderatable) {
      return interaction.reply({
        content: '❌ Je ne peux pas mute ce membre (rôle trop élevé ou permissions insuffisantes).',
        ephemeral: true,
      });
    }

    try {
      await member.timeout(minutes * 60 * 1000, raison);
    } catch (err) {
      return interaction.reply({ content: `❌ Erreur : ${err.message}`, ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setColor(0xf1c40f)
      .setTitle('🔇 Membre mute')
      .addFields(
        { name: 'Membre', value: `${target.tag} (${target.id})` },
        { name: 'Durée', value: `${minutes} minute(s)` },
        { name: 'Modérateur', value: `${interaction.user.tag}` },
        { name: 'Raison', value: raison }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
    await logAction(interaction.guild, embed);
  },
};
