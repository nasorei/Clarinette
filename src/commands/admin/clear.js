const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Supprimer un nombre de messages dans le salon')
    .addIntegerOption((opt) =>
      opt
        .setName('nombre')
        .setDescription('Nombre de messages à supprimer (1-100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    )
    .addUserOption((opt) =>
      opt
        .setName('membre')
        .setDescription('Ne supprimer que les messages de ce membre')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const nombre = interaction.options.getInteger('nombre');
    const membre = interaction.options.getUser('membre');

    await interaction.deferReply({ ephemeral: true });

    const messages = await interaction.channel.messages.fetch({ limit: 100 });
    let toDelete = [...messages.values()];
    if (membre) {
      toDelete = toDelete.filter((m) => m.author.id === membre.id);
    }
    toDelete = toDelete.slice(0, nombre);

    if (toDelete.length === 0) {
      return interaction.editReply('❌ Aucun message trouvé correspondant à ces critères.');
    }

    // Discord refuse de supprimer en masse les messages de plus de 14 jours.
    const TWO_WEEKS = 14 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const deletable = toDelete.filter((m) => now - m.createdTimestamp < TWO_WEEKS);
    const tooOldCount = toDelete.length - deletable.length;

    if (deletable.length === 0) {
      return interaction.editReply(
        '❌ Tous les messages trouvés ont plus de 14 jours : Discord ne permet pas de les supprimer en masse.'
      );
    }

    let deleted;
    try {
      // Le 2e paramètre filtre silencieusement les messages >14 jours restants,
      // mais on a déjà retiré ceux-ci nous-mêmes ci-dessus pour un comptage exact.
      deleted = await interaction.channel.bulkDelete(deletable, true);
    } catch (err) {
      return interaction.editReply(`❌ Erreur lors de la suppression : ${err.message}`);
    }

    let reply = `✅ ${deleted.size} message(s) supprimé(s).`;
    if (tooOldCount > 0) {
      reply += `\n⚠️ ${tooOldCount} message(s) ignoré(s) car trop anciens (>14 jours).`;
    }
    await interaction.editReply(reply);
  },
};
