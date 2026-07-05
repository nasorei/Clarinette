const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const levelManager = require('../../utils/levelManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setlevel')
    .setDescription("Définir manuellement le niveau d'un membre (admin)")
    .addUserOption((opt) =>
      opt.setName('membre').setDescription('Le membre concerné').setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt.setName('niveau').setDescription('Le niveau à attribuer').setRequired(true).setMinValue(0)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const target = interaction.options.getUser('membre');
    const niveau = interaction.options.getInteger('niveau');

    levelManager.setLevel(interaction.guild.id, target.id, niveau);

    await interaction.reply(`✅ ${target.username} est maintenant niveau **${niveau}**.`);
  },
};
