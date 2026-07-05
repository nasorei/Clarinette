const fs = require('fs');
const path = require('path');

const LEVELS_FILE = path.join(__dirname, '..', '..', 'data', 'levels.json');

if (!fs.existsSync(LEVELS_FILE)) {
  fs.writeFileSync(LEVELS_FILE, JSON.stringify({}, null, 2));
}

function readAll() {
  return JSON.parse(fs.readFileSync(LEVELS_FILE, 'utf8'));
}

function writeAll(data) {
  fs.writeFileSync(LEVELS_FILE, JSON.stringify(data, null, 2));
}

// XP nécessaire pour atteindre un niveau donné (courbe progressive classique)
function xpForLevel(level) {
  return 5 * (level ** 2) + 50 * level + 100;
}

function levelFromXp(totalXp) {
  let level = 0;
  let remaining = totalXp;
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  return level;
}

function getUser(guildId, userId) {
  const data = readAll();
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { xp: 0, level: 0, lastMessageAt: 0 };
  }
  return data[guildId][userId];
}

function getLeaderboard(guildId, limit = 10) {
  const data = readAll();
  const guildData = data[guildId] || {};
  return Object.entries(guildData)
    .map(([userId, stats]) => ({ userId, ...stats }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, limit);
}

/**
 * Ajoute de l'XP à un utilisateur.
 * Retourne { leveledUp, oldLevel, newLevel, xp }
 */
function addXp(guildId, userId, amount) {
  const data = readAll();
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { xp: 0, level: 0, lastMessageAt: 0 };
  }

  const user = data[guildId][userId];
  const oldLevel = user.level;
  user.xp += amount;
  user.level = levelFromXp(user.xp);
  writeAll(data);

  return {
    leveledUp: user.level > oldLevel,
    oldLevel,
    newLevel: user.level,
    xp: user.xp,
  };
}

function setLevel(guildId, userId, level) {
  const data = readAll();
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { xp: 0, level: 0, lastMessageAt: 0 };
  }
  // On calcule l'XP minimum correspondant au niveau demandé
  let xp = 0;
  for (let i = 0; i < level; i++) xp += xpForLevel(i);
  data[guildId][userId].xp = xp;
  data[guildId][userId].level = level;
  writeAll(data);
  return data[guildId][userId];
}

function canGainXp(guildId, userId, cooldownSeconds) {
  const data = readAll();
  const user = data[guildId]?.[userId];
  if (!user) return true;
  const now = Date.now();
  return now - (user.lastMessageAt || 0) >= cooldownSeconds * 1000;
}

function updateLastMessageAt(guildId, userId) {
  const data = readAll();
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { xp: 0, level: 0, lastMessageAt: 0 };
  }
  data[guildId][userId].lastMessageAt = Date.now();
  writeAll(data);
}

module.exports = {
  xpForLevel,
  levelFromXp,
  getUser,
  getLeaderboard,
  addXp,
  setLevel,
  canGainXp,
  updateLastMessageAt,
};
