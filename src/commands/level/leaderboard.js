const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const levelManager = require('../../utils/levelManager');

const MEDALS = ['🥇', '🥈', '🥉'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Afficher le top 10 des membres les plus actifs'),

  async execute(interaction) {
    await interaction.deferReply();
    const leaderboard = levelManager.getLeaderboard(interaction.guild.id, 10);

    if (leaderboard.length === 0) {
      return interaction.editReply('Aucune donnée de niveau pour le moment.');
    }

    const lines = await Promise.all(
      leaderboard.map(async (entry, index) => {
        const member = await interaction.guild.members.fetch(entry.userId).catch(() => null);
        const name = member ? member.user.username : `Utilisateur inconnu (${entry.userId})`;
        const prefix = MEDALS[index] || `**${index + 1}.**`;
        return `${prefix} ${name} — Niveau **${entry.level}** (${entry.xp} XP)`;
      })
    );

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🏆 Classement de ${interaction.guild.name}`)
      .setDescription(lines.join('\n'))
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};
