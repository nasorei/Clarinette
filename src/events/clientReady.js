const { startTwitchPolling } = require('../utils/twitch');
const { startYoutubePolling } = require('../utils/youtube');

module.exports = {
  name: 'clientReady',
  once: true,
  execute(client) {
    console.log(`✅ Connecté en tant que ${client.user.tag}`);
    client.user.setActivity('Les lives en chaussons 👀', { type: 3 }); // Watching

    startTwitchPolling(client);
    startYoutubePolling(client);
  },
};
