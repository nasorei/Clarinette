const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const GUILDS_DIR = path.join(DATA_DIR, 'guilds');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(GUILDS_DIR)) fs.mkdirSync(GUILDS_DIR, { recursive: true });

const DEFAULT_CONFIG = {
  admin: {
    logsChannelId: null,
  },
  level: {
    enabled: true,
    announceChannelId: null, // null = annonce dans le salon où le message a été envoyé
    levelUpMessage: 'GG {user} ! Tu passes au niveau **{level}** ! 🎉',
    xpMin: 15,
    xpMax: 25,
    cooldownSeconds: 60,
    rewards: [], // [{ level: 5, roleId: '123' }]
    ignoredChannels: [],
  },
  notifications: {
    twitch: [], // [{ login: 'streamer', discordChannelId, message, isLive: false, lastNotifiedAt: null }]
    youtube: [], // [{ channelId: 'UCxxxx', name, discordChannelId, message, lastVideoId }]
  },
};

function deepMerge(base, override) {
  const result = Array.isArray(base) ? [...base] : { ...base };
  for (const key of Object.keys(override || {})) {
    if (
      override[key] &&
      typeof override[key] === 'object' &&
      !Array.isArray(override[key]) &&
      base[key] &&
      typeof base[key] === 'object'
    ) {
      result[key] = deepMerge(base[key], override[key]);
    } else {
      result[key] = override[key];
    }
  }
  return result;
}

function guildFilePath(guildId) {
  return path.join(GUILDS_DIR, `${guildId}.json`);
}

function getGuildConfig(guildId) {
  const filePath = guildFilePath(guildId);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(DEFAULT_CONFIG, null, 2));
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return deepMerge(DEFAULT_CONFIG, raw);
}

function saveGuildConfig(guildId, config) {
  fs.writeFileSync(guildFilePath(guildId), JSON.stringify(config, null, 2));
}

function updateGuildConfig(guildId, updaterFn) {
  const config = getGuildConfig(guildId);
  updaterFn(config);
  saveGuildConfig(guildId, config);
  return config;
}

function getAllGuildIds() {
  return fs
    .readdirSync(GUILDS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace('.json', ''));
}

module.exports = {
  getGuildConfig,
  saveGuildConfig,
  updateGuildConfig,
  getAllGuildIds,
};
