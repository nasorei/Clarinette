const fetch = require('node-fetch');
const xml2js = require('xml2js');
const { EmbedBuilder } = require('discord.js');
const { getAllGuildIds, getGuildConfig, updateGuildConfig } = require('./storage');

/**
 * Utilise le flux RSS public de YouTube : aucune clé API nécessaire.
 * https://www.youtube.com/feeds/videos.xml?channel_id=UCxxxxxxxx
 */
async function fetchLatestVideo(channelId) {
  const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Erreur flux RSS YouTube : ${res.status}`);
  }
  const xml = await res.text();
  const parsed = await xml2js.parseStringPromise(xml);
  const entries = parsed.feed.entry;
  if (!entries || entries.length === 0) return null;

  const latest = entries[0];
  return {
    videoId: latest['yt:videoId'][0],
    title: latest.title[0],
    url: latest.link[0].$.href,
    author: parsed.feed.author?.[0]?.name?.[0] || 'Chaîne YouTube',
    thumbnail: `https://i.ytimg.com/vi/${latest['yt:videoId'][0]}/hqdefault.jpg`,
    publishedAt: latest.published[0],
  };
}

function buildVideoEmbed(video) {
  return new EmbedBuilder()
    .setColor(0xff0000)
    .setTitle(video.title)
    .setURL(video.url)
    .setAuthor({ name: video.author })
    .setImage(video.thumbnail)
    .setTimestamp(new Date(video.publishedAt))
    .setFooter({ text: 'Nouvelle vidéo YouTube' });
}

async function checkYoutubeChannels(client) {
  const guildIds = getAllGuildIds();

  for (const guildId of guildIds) {
    const config = getGuildConfig(guildId);
    const ytList = config.notifications.youtube;
    if (!ytList || ytList.length === 0) continue;

    for (const entry of ytList) {
      let video;
      try {
        video = await fetchLatestVideo(entry.channelId);
      } catch (err) {
        console.error(`[YouTube] Erreur pour ${entry.channelId} :`, err.message);
        continue;
      }
      if (!video) continue;

      if (entry.lastVideoId && entry.lastVideoId === video.videoId) {
        continue; // Rien de nouveau
      }

      const isFirstCheck = !entry.lastVideoId;

      updateGuildConfig(guildId, (cfg) => {
        const target = cfg.notifications.youtube.find(
          (e) => e.channelId === entry.channelId
        );
        if (target) target.lastVideoId = video.videoId;
      });

      // On ne notifie pas lors du tout premier check (sinon spam de l'historique)
      if (isFirstCheck) continue;

      const channel = client.channels.cache.get(entry.discordChannelId);
      if (channel) {
        const embed = buildVideoEmbed(video);
        const content = (entry.message || '📺 Nouvelle vidéo de {channel} !').replace(
          '{channel}',
          video.author
        );
        channel.send({ content, embeds: [embed] }).catch((e) =>
          console.error("[YouTube] Impossible d'envoyer le message :", e.message)
        );
      }
    }
  }
}

function startYoutubePolling(client) {
  const intervalMinutes = parseFloat(process.env.YOUTUBE_CHECK_INTERVAL || '5');
  console.log(`[YouTube] Polling toutes les ${intervalMinutes} minute(s).`);
  checkYoutubeChannels(client).catch((e) => console.error(e));
  setInterval(() => {
    checkYoutubeChannels(client).catch((e) => console.error(e));
  }, intervalMinutes * 60 * 1000);
}

module.exports = { startYoutubePolling, checkYoutubeChannels, fetchLatestVideo };
