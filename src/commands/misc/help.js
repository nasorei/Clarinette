const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('help').setDescription('Voir toutes les commandes du bot'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle('📖 Commandes disponibles')
      .addFields(
        {
          name: '🛠️ Administration',
          value:
            '`/ban` `/kick` `/mute` `/unmute` `/warn` `/clear` `/config-logs`',
        },
        {
          name: '⭐ Niveaux & récompenses',
          value: '`/rank` `/leaderboard` `/setlevel` `/addxp` `/levelconfig`',
        },
        {
          name: '🔔 Notifications Twitch / YouTube',
          value: '`/twitch ajouter|retirer|liste` `/youtube ajouter|retirer|liste`',
        },
        {
          name: '💬 Embeds custom',
          value: '`/embed` — ouvre un formulaire pour créer un embed personnalisé',
        }
      )
      .setFooter({ text: 'Utilise les options de chaque commande pour plus de détails.' });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
