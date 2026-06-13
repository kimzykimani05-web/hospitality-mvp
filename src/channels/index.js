const TelegramChannel = require('./telegram');

const createChannel = (type, config) => {
  switch (type) {
    case 'telegram':
      return new TelegramChannel(config.botToken, config.hostChatId);
    default:
      throw new Error(`Unknown channel type: ${type}`);
  }
};

module.exports = { createChannel };