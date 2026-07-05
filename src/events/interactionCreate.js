const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'interactionCreate',
  once: false,
  async execute(interaction) {
    // ---- Slash commands ----
    if (interaction.isChatInputCommand()) {
      const command = interaction.client.commands.get(interaction.commandName);
      if (!command) return;

      try {
        await command.execute(interaction);
      } catch (err) {
        console.error(`Erreur lors de l'exécution de /${interaction.commandName} :`, err);
        const payload = {
          content: '❌ Une erreur est survenue lors de l\'exécution de cette commande.',
          ephemeral: true,
        };
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(payload).catch(() => {});
        } else {
          await interaction.reply(payload).catch(() => {});
        }
      }
      return;
    }

    // ---- Soumission du modal /embed ----
    if (interaction.isModalSubmit() && interaction.customId.startsWith('embed-modal:')) {
      const channelId = interaction.customId.split(':')[1];
      const channel = interaction.guild.channels.cache.get(channelId);

      if (!channel) {
        return interaction.reply({ content: '❌ Salon introuvable.', ephemeral: true });
      }

      const title = interaction.fields.getTextInputValue('embed-title');
      const description = interaction.fields.getTextInputValue('embed-description');
      const colorRaw = interaction.fields.getTextInputValue('embed-color');
      const image = interaction.fields.getTextInputValue('embed-image');
      const footer = interaction.fields.getTextInputValue('embed-footer');

      let color = 0x5865f2;
      if (colorRaw) {
        const parsed = parseInt(colorRaw.replace('#', ''), 16);
        if (!Number.isNaN(parsed)) color = parsed;
      }

      const embed = new EmbedBuilder().setColor(color);
      if (title) embed.setTitle(title);
      if (description) embed.setDescription(description);
      if (image) {
        try {
          embed.setImage(image);
        } catch {
          /* URL invalide, on ignore l'image */
        }
      }
      if (footer) embed.setFooter({ text: footer });

      if (!title && !description) {
        return interaction.reply({
          content: '❌ Il faut au moins un titre ou une description.',
          ephemeral: true,
        });
      }

      try {
        await channel.send({ embeds: [embed] });
      } catch (err) {
        return interaction.reply({
          content: `❌ Impossible d'envoyer l'embed dans ce salon : ${err.message}`,
          ephemeral: true,
        });
      }

      await interaction.reply({
        content: `✅ Embed envoyé dans ${channel} !`,
        ephemeral: true,
      });
    }
  },
};
