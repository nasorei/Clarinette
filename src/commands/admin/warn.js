const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { logAction } = require('../../utils/logHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Avertir un membre (envoie un MP + log)')
    .addUserOption((opt) =>
      opt.setName('membre').setDescription('Le membre à avertir').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('raison').setDescription("Raison de l'avertissement").setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const target = interaction.options.getUser('membre');
    const raison = interaction.options.getString('raison');

    const embed = new EmbedBuilder()
      .setColor(0xf39c12)
      .setTitle('⚠️ Avertissement')
      .addFields(
        { name: 'Membre', value: `${target.tag} (${target.id})` },
        { name: 'Modérateur', value: `${interaction.user.tag}` },
        { name: 'Raison', value: raison }
      )
      .setTimestamp();

    // Tentative d'envoi en MP (peut échouer si les MP sont fermés)
    await target.send({
      content: `Tu as reçu un avertissement sur **${interaction.guild.name}**.`,
      embeds: [embed],
    }).catch(() => {});

    await interaction.reply({ embeds: [embed] });
    await logAction(interaction.guild, embed);
  },
};
