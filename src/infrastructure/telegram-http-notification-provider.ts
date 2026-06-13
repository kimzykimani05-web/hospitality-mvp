import type { NotificationProvider } from '../interfaces/notification-provider';
import { logger } from '../application/logger';

export class TelegramHttpNotificationProvider implements NotificationProvider {
  async send(to: string, message: string, retries = 3, delay = 1000): Promise<boolean> {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token || !to) return false;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: to,
            text: message,
            disable_web_page_preview: true
          })
        });

        if (response.ok) return true;

        const body = await response.text();
        logger.warn(`Telegram send attempt ${attempt} failed:`, body);
      } catch (error) {
        logger.warn(`Telegram send attempt ${attempt} failed:`, error);
      }

      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, delay * attempt));
      }
    }

    return false;
  }

  async notifyHost(lead: { guestName?: string; guestContact?: string; checkIn?: string; checkOut?: string }): Promise<void> {
    const hostChatId = process.env.HOST_CHAT_ID?.trim();
    if (!hostChatId) return;

    const detailedLead = lead as typeof lead & { message?: string; roomName?: string };
    await this.send(hostChatId, this.formatLeadMessage(detailedLead));
  }

  private formatLeadMessage(lead: { guestName?: string; guestContact?: string; checkIn?: string; checkOut?: string; message?: string; roomName?: string }): string {
    const lines = [
      'New inquiry',
      `Guest: ${lead.guestName || 'Anonymous'}`,
      `Contact: ${lead.guestContact || 'Not provided'}`,
      `Dates: ${lead.checkIn || 'Flexible'} to ${lead.checkOut || 'Flexible'}`
    ];

    if (lead.roomName) lines.push(`Room: ${lead.roomName}`);
    if (lead.message) lines.push(`Message: ${lead.message}`);

    return lines.join('\n');
  }
}
