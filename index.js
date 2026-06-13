require('dotenv').config();
const db = require('./src/db');
const { createChannel } = require('./src/channels');
const { processMessage, processHostMessage } = require('./src/bot');

db.init();

const channel = createChannel('telegram', {
  botToken: process.env.TELEGRAM_BOT_TOKEN,
  hostChatId: process.env.HOST_CHAT_ID
});

channel.onMessage(async (message, chatId, ctx) => {
  if (chatId.toString() === process.env.HOST_CHAT_ID) {
    await processHostMessage(message, chatId, channel, ctx);
  } else {
    await processMessage(message, chatId, channel, ctx);
  }
});

channel.onCommand('start', async (chatId, ctx) => {
  if (chatId.toString() === process.env.HOST_CHAT_ID) {
    await channel.sendMessage(chatId, 'Host mode: Available commands:\n/addroom Name | Description | Max guests\n/inquiries - view all inquiries\n/unavailable RoomName - mark room unavailable');
  } else {
    await channel.sendMessage(chatId, 'Hi! I\'m your hospitality assistant. Ask about availability, amenities, or send an inquiry. How can I help?');
  }
});

channel.launch().then(() => {
  console.log('Bot started');
}).catch(err => {
  console.error('Failed to start:', err);
  process.exit(1);
});

process.once('SIGINT', () => channel.stop());
process.once('SIGTERM', () => channel.stop());