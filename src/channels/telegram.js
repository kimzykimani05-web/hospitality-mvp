const { Telegraf } = require('telegraf');

class TelegramChannel {
  constructor(botToken, hostChatId) {
    this.bot = new Telegraf(botToken);
    this.hostChatId = hostChatId;
  }

  onMessage(handler) {
    this.bot.on('text', async (ctx) => {
      await handler(ctx.message.text, ctx.from.id, ctx);
    });
  }

  onCommand(command, handler) {
    this.bot.command(command, async (ctx) => {
      await handler(ctx.from.id, ctx);
    });
  }

  async sendMessage(chatId, text) {
    await this.bot.telegram.sendMessage(chatId, text);
  }

  async sendToHost(text) {
    await this.sendMessage(this.hostChatId, text);
  }

  launch() {
    return this.bot.launch();
  }

  stop() {
    return this.bot.stop();
  }
}

module.exports = TelegramChannel;