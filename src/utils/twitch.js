const fetch = require('node-fetch');
const { EmbedBuilder } = require('discord.js');
const { getAllGuildIds, getGuildConfig, updateGuildConfig } = require('./storage');

// Client-Id public utilisé par le site web twitch.tv lui-même pour ses requêtes
// de lecture anonymes (visible dans le code source de n'importe quelle page Twitch).
// Aucune inscription d'application, ni client secret, ni token ne sont nécessaires :
// il suffit du pseudo de la chaîne à surveiller.
const PUBLIC_CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';

const STREAM_QUERY = `
  query($login: String!) {
    user(login: $login) {
      id
      displayName
      stream {
        id
        title
        viewersCount
        createdAt
        game {
          name
        }
      }
    }
  }
`;

/**
 * Interroge le point GraphQL public de Twitch pour un pseudo donné.
 * Retourne null si la chaîne n'existe pas, sinon un objet { displayName, stream }
 * où stream vaut null si la chaîne est hors ligne.
 */
async function getStreamInfo(login) {
  const res = await fetch('https://gql.twitch.tv/gql', {
    method: 'POST',
    headers: {
      'Client-Id': PUBLIC_CLIENT_ID,
      'Content-Type': 'text/plain;charset=UTF-8',
    },
    body: JSON.stringify({
      query: STREAM_QUERY,
      variables: { login: login.toLowerCase() },
    }),
  });

  if (!res.ok) {
    throw new Error(`Erreur Twitch (${res.status})`);
  }

  const json = await res.json();
  const user = json?.data?.user;
  if (!user) return null; // pseudo introuvable
  return user;
}

function buildLiveEmbed(login, user) {
  const stream = user.stream;
  // Miniature générée automatiquement par Twitch pour chaque chaîne en live,
  // pas besoin d'API pour l'obtenir.
  const thumbnail = `https://static-cdn.jtvnw.net/previews-ttv/live_user_${login.toLowerCase()}-640x360.jpg?t=${Date.now()}`;

  return new EmbedBuilder()
    .setColor(0x9146ff)
    .setTitle(`🔴 ${user.displayName} est en live !`)
    .setURL(`https://twitch.tv/${login}`)
    .setDescription(stream.title || 'Aucun titre')
    .addFields(
      { name: 'Jeu', value: stream.game?.name || 'Non spécifié', inline: true },
      { name: 'Viewers', value: `${stream.viewersCount}`, inline: true }
    )
    .setImage(thumbnail)
    .setTimestamp()
    .setFooter({ text: 'Notification Twitch' });
}

/**
 * Parcourt tous les serveurs, vérifie l'état des streamers configurés
 * et poste une annonce si un streamer vient de passer "live".
 */
async function checkTwitchStreams(client) {
  const guildIds = getAllGuildIds();

  for (const guildId of guildIds) {
    let config;
    try {
      config = getGuildConfig(guildId);
    } catch {
      continue;
    }

    const twitchList = config.notifications.twitch;
    if (!twitchList || twitchList.length === 0) continue;

    for (const entry of twitchList) {
      let user;
      try {
        user = await getStreamInfo(entry.login);
      } catch (err) {
        console.error(`[Twitch] Erreur pour ${entry.login} :`, err.message);
        continue;
      }

      if (!user) continue; // pseudo introuvable, on ignore silencieusement

      const isNowLive = Boolean(user.stream);
      if (isNowLive === entry.isLive) continue; // pas de changement d'état

      if (isNowLive) {
        const channel = client.channels.cache.get(entry.discordChannelId);
        if (channel) {
          const embed = buildLiveEmbed(entry.login, user);
          const content = (entry.message || '📢 {streamer} est en live !').replace(
            '{streamer}',
            user.displayName
          );
          channel.send({ content, embeds: [embed] }).catch((e) =>
            console.error("[Twitch] Impossible d'envoyer le message :", e.message)
          );
        }
      }

      updateGuildConfig(guildId, (cfg) => {
        const target = cfg.notifications.twitch.find(
          (t) => t.login.toLowerCase() === entry.login.toLowerCase()
        );
        if (target) target.isLive = isNowLive;
      });
    }
  }
}

function startTwitchPolling(client) {
  const intervalMinutes = parseFloat(process.env.TWITCH_CHECK_INTERVAL || '2');
  console.log(`[Twitch] Polling toutes les ${intervalMinutes} minute(s) (sans clé API).`);
  checkTwitchStreams(client).catch((e) => console.error(e));
  setInterval(() => {
    checkTwitchStreams(client).catch((e) => console.error(e));
  }, intervalMinutes * 60 * 1000);
}

module.exports = { startTwitchPolling, checkTwitchStreams, getStreamInfo };
