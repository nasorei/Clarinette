const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { logAction } = require('../../utils/logHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Expulser un membre du serveur')
    .addUserOption((opt) =>
      opt.setName('membre').setDescription('Le membre à expulser').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('raison').setDescription("Raison de l'expulsion").setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('membre');
    const raison = interaction.options.getString('raison') || 'Aucune raison fournie';
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);

    if (!member) {
      return interaction.reply({ content: "❌ Membre introuvable sur ce serveur.", ephemeral: true });
    }
    if (!member.kickable) {
      return interaction.reply({
        content: '❌ Je ne peux pas expulser ce membre (rôle trop élevé ou permissions insuffisantes).',
        ephemeral: true,
      });
    }

    try {
      await member.kick(raison);
    } catch (err) {
      return interaction.reply({ content: `❌ Erreur : ${err.message}`, ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setColor(0xe67e22)
      .setTitle('👋 Membre expulsé')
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
