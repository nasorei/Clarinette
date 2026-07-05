const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const levelManager = require('../../utils/levelManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Afficher ton niveau ou celui d\'un autre membre')
    .addUserOption((opt) =>
      opt.setName('membre').setDescription('Le membre à consulter').setRequired(false)
    ),

  async execute(interaction) {
    const target = interaction.options.getUser('membre') || interaction.user;
    const user = levelManager.getUser(interaction.guild.id, target.id);

    const currentLevelFloor = (() => {
      let xp = 0;
      for (let i = 0; i < user.level; i++) xp += levelManager.xpForLevel(i);
      return xp;
    })();
    const xpInLevel = user.xp - currentLevelFloor;
    const xpNeeded = levelManager.xpForLevel(user.level);

    // Classement
    const leaderboard = levelManager.getLeaderboard(interaction.guild.id, 1000);
    const rank = leaderboard.findIndex((u) => u.userId === target.id) + 1;

    const barLength = 20;
    const filled = Math.round((xpInLevel / xpNeeded) * barLength);
    const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setAuthor({ name: target.username, iconURL: target.displayAvatarURL() })
      .setTitle(`Niveau ${user.level}`)
      .setDescription(`\`${bar}\`\n${xpInLevel} / ${xpNeeded} XP`)
      .addFields(
        { name: 'XP total', value: `${user.xp}`, inline: true },
        { name: 'Classement', value: rank ? `#${rank}` : 'Non classé', inline: true }
      )
      .setThumbnail(target.displayAvatarURL());

    await interaction.reply({ embeds: [embed] });
  },
};
