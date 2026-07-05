const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const levelManager = require('../../utils/levelManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('addxp')
    .setDescription("Ajouter (ou retirer) de l'XP à un membre (admin)")
    .addUserOption((opt) =>
      opt.setName('membre').setDescription('Le membre concerné').setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt
        .setName('montant')
        .setDescription("Quantité d'XP à ajouter (peut être négatif)")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    const target = interaction.options.getUser('membre');
    const montant = interaction.options.getInteger('montant');

    const result = levelManager.addXp(interaction.guild.id, target.id, montant);

    let message = `✅ ${montant} XP ${montant >= 0 ? 'ajouté(s) à' : 'retiré(s) de'} ${target.username}. (Total : ${result.xp} XP, niveau ${result.newLevel})`;
    await interaction.reply(message);

    if (result.leveledUp) {
      await handleLevelUpAnnounce(interaction, target, result.newLevel);
    }
  },
};

async function handleLevelUpAnnounce(interaction, target, newLevel) {
  const { getGuildConfig } = require('../../utils/storage');
  const config = getGuildConfig(interaction.guild.id);
  const reward = config.level.rewards.find((r) => r.level === newLevel);
  if (reward) {
    const member = await interaction.guild.members.fetch(target.id).catch(() => null);
    if (member) {
      await member.roles.add(reward.roleId).catch(() => {});
    }
  }
}
