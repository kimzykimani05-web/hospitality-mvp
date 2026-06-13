import type { NotificationProvider } from '../interfaces/notification-provider';
import { logger } from '../application/logger';

export class TelegramNotificationProvider implements NotificationProvider {
  private bot: any;

  constructor(botToken: string) {
    const { Telegraf } = require('telegraf');
    this.bot = new Telegraf(botToken);
  }

  async send(to: string, message: string, retries = 3, delay = 1000): Promise<boolean> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        await this.bot.telegram.sendMessage(to, message);
        return true;
      } catch (error) {
        logger.warn(`Telegram send attempt ${attempt} failed:`, error);
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, delay * attempt));
        }
      }
    }
    return false;
  }

  async notifyHost(lead: { guestName?: string; guestContact?: string; checkIn?: string; checkOut?: string; message?: string; roomName?: string }): Promise<void> {
    const hostChatId = process.env.HOST_CHAT_ID;
    if (!hostChatId) return;

    const msg = this.formatLeadMessage(lead);
    await this.send(hostChatId, msg);
  }

  private formatLeadMessage(lead: { guestName?: string; guestContact?: string; checkIn?: string; checkOut?: string; message?: string; roomName?: string }): string {
    return `🏨 New Inquiry\n👤 ${lead.guestName || 'Anonymous guest'}\n📞 ${lead.guestContact || 'No contact provided'}\n📅 ${lead.checkIn || '?'} to ${lead.checkOut || '?'}`;
  }
}