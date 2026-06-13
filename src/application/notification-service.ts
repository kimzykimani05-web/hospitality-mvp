import type { NotificationProvider } from '../interfaces/notification-provider';
import type { Lead } from '../domain/lead';

export class NotificationService {
  constructor(private provider: NotificationProvider) {}

  async notifyNewLead(lead: Lead): Promise<void> {
    await this.provider.notifyHost({
      guestName: lead.guestName,
      guestContact: lead.guestContact,
      checkIn: lead.checkIn,
      checkOut: lead.checkOut,
      message: lead.message,
      roomName: (lead as Lead & { roomName?: string }).roomName
    });
  }

  async sendMessage(to: string, message: string): Promise<boolean> {
    return this.provider.send(to, message);
  }

  async notifyAvailabilityInquiry(chatId: string, message: string): Promise<void> {
    await this.provider.send(chatId, `❓ ${message}`);
  }

  async escalate(lead: Lead, reason: string): Promise<void> {
    await this.provider.notifyHost({
      guestName: lead.guestName,
      guestContact: lead.guestContact,
      checkIn: lead.checkIn,
      checkOut: lead.checkOut
    });
  }
}