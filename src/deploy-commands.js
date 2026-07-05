require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(commandsPath);

for (const folder of commandFolders) {
  const folderPath = path.join(commandsPath, folder);
  if (!fs.statSync(folderPath).isDirectory()) continue;

  const commandFiles = fs.readdirSync(folderPath).filter((f) => f.endsWith('.js'));
  for (const file of commandFiles) {
    const command = require(path.join(folderPath, file));
    if (command?.data) {
      commands.push(command.data.toJSON());
    }
  }
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log(`🚀 Déploiement de ${commands.length} commande(s) slash...`);

    let data;
    if (process.env.GUILD_ID) {
      // Déploiement sur un seul serveur : instantané, idéal en développement
      data = await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands }
      );
      console.log(`✅ ${data.length} commande(s) déployée(s) sur le serveur ${process.env.GUILD_ID}.`);
    } else {
      // Déploiement global : peut prendre jusqu'à 1h pour apparaître partout
      data = await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {
        body: commands,
      });
      console.log(`✅ ${data.length} commande(s) déployée(s) globalement.`);
    }
  } catch (error) {
    console.error('❌ Erreur lors du déploiement des commandes :', error);
  }
})();
