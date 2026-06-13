import type { Conversation } from '../domain/conversation';
import type { Lead } from '../domain/lead';
import type { TelegramGuestMessage } from '../domain/telegram-message';
import type { NotificationService } from './notification-service';
import type { TelegramAssistant } from './telegram-assistant';
import type { ConversationRepository } from '../interfaces/conversation-repository';
import type { LeadRepository } from '../interfaces/lead-repository';
import type { RoomRepository } from '../interfaces/room-repository';
import { logger } from './logger';

const STEPS = {
  start: 'start',
  askContact: 'ask_contact',
  askName: 'ask_name',
  complete: 'complete'
} as const;

const INQUIRY_TERMS = [
  'book',
  'booking',
  'reserve',
  'reservation',
  'inquiry',
  'enquiry',
  'stay',
  'room',
  'available',
  'availability',
  'price',
  'rate',
  'night',
  'weekend',
  'check-in',
  'checkin',
  'check out',
  'checkout'
];

export interface TelegramMessageHandlerOptions {
  conversationRepo: ConversationRepository;
  leadRepo: LeadRepository;
  roomRepo: RoomRepository;
  notificationService: NotificationService;
  assistant: TelegramAssistant;
}

export interface TelegramMessageHandleResult {
  chatId: string;
  step: string;
  response: string;
  lead?: Lead & { roomName?: string };
  notifiedHost: boolean;
}

interface ParsedLeadData extends Record<string, unknown> {
  roomId?: string;
  roomName?: string;
  checkIn?: string;
  checkOut?: string;
  guestName?: string;
  guestContact?: string;
  message?: string;
  leadId?: string;
}

export class TelegramMessageHandler {
  constructor(private options: TelegramMessageHandlerOptions) {}

  async handle(message: TelegramGuestMessage): Promise<TelegramMessageHandleResult> {
    const conversation = await this.options.conversationRepo.getOrCreate(message.chatId, 'guest', 'telegram');
    const collectedData = this.readCollectedData(conversation);
    const previousData = { ...collectedData };
    const parsedData = await this.parseMessage(message, collectedData);
    const mergedData = this.compact({ ...collectedData, ...parsedData });
    const inquiryDetected = this.hasInquiryIntent(message.text, mergedData);

    if (!inquiryDetected) {
      const response = await this.options.assistant.reply({
        message: message.text,
        collectedData: mergedData,
        inquiryDetected: false
      });

      return {
        chatId: message.chatId,
        step: this.readStep(conversation),
        response,
        notifiedHost: false
      };
    }

    const lead = await this.createOrUpdateLead(mergedData);
    const updatedData = this.compact({ ...mergedData, leadId: lead.id });
    const step = this.getNextStep(updatedData);
    const shouldNotifyHost = this.shouldNotifyHost(previousData, updatedData);

    if (shouldNotifyHost) {
      await this.options.notificationService.notifyNewLead(lead);
    }

    await this.options.conversationRepo.update(message.chatId, step, updatedData);

    const response = await this.options.assistant.reply({
      message: message.text,
      collectedData: updatedData,
      inquiryDetected: true,
      missingField: this.getMissingField(step)
    });

    if (shouldNotifyHost) {
      logger.info(`Telegram host notification sent for lead ${lead.id}`);
    }

    return {
      chatId: message.chatId,
      step,
      response,
      lead,
      notifiedHost: shouldNotifyHost
    };
  }

  private async parseMessage(message: TelegramGuestMessage, existing: Record<string, unknown>): Promise<ParsedLeadData> {
    const dates = this.extractDates(message.text);
    const room = await this.extractRoom(message.text, existing);
    const telegramName = [message.firstName, message.lastName].filter(Boolean).join(' ') || undefined;
    const contact = this.extractGuestContact(message.text, existing, message);
    const name = this.extractGuestName(message.text, existing, telegramName);
    const isFieldOnlyMessage = this.isLikelyContact(message.text) || this.isLikelyName(message.text);
    const previousMessage = this.asString(existing.message);

    return {
      ...dates,
      ...room,
      guestName: this.asString(existing.guestName) || name,
      guestContact: this.asString(existing.guestContact) || contact,
      message: previousMessage && !isFieldOnlyMessage ? `${previousMessage}\n\n${message.text}` : previousMessage || message.text
    };
  }

  private hasInquiryIntent(text: string, data: Record<string, unknown>): boolean {
    const normalized = text.toLowerCase();
    return INQUIRY_TERMS.some(term => normalized.includes(term)) || Boolean(data.checkIn || data.checkOut || data.roomId || data.guestContact);
  }

  private async createOrUpdateLead(data: Record<string, unknown>): Promise<Lead & { roomName?: string }> {
    const leadData: Lead = {
      roomId: this.asString(data.roomId),
      checkIn: this.asString(data.checkIn),
      checkOut: this.asString(data.checkOut),
      guestName: this.asString(data.guestName),
      guestContact: this.asString(data.guestContact),
      message: this.asString(data.message),
      status: 'pending'
    };

    const existingId = this.asString(data.leadId);
    let lead: Lead;

    if (existingId) {
      const updated = await this.options.leadRepo.update(existingId, leadData);
      lead = updated || leadData;
    } else {
      lead = await this.options.leadRepo.create(leadData);
    }

    const roomName = this.asString(data.roomName);
    return roomName ? { ...lead, roomName } : lead;
  }

  private shouldNotifyHost(previousData: Record<string, unknown>, currentData: Record<string, unknown>): boolean {
    if (!previousData.leadId) return true;
    if (!previousData.guestContact && currentData.guestContact) return true;
    if (!previousData.guestName && currentData.guestName) return true;
    return false;
  }

  private getNextStep(data: Record<string, unknown>): string {
    if (!this.asString(data.guestContact)) return STEPS.askContact;
    if (!this.asString(data.guestName)) return STEPS.askName;
    return STEPS.complete;
  }

  private getMissingField(step: string): 'contact' | 'name' | undefined {
    if (step === STEPS.askContact) return 'contact';
    if (step === STEPS.askName) return 'name';
    return undefined;
  }

  private readCollectedData(conversation: Conversation): Record<string, unknown> {
    const raw = conversation.collectedData || (conversation as Conversation & { collected_data?: unknown }).collected_data || {};
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
    return raw as Record<string, unknown>;
  }

  private readStep(conversation: Conversation): string {
    return conversation.currentStep || (conversation as Conversation & { current_step?: string }).current_step || STEPS.start;
  }

  private async extractRoom(text: string, existing: Record<string, unknown>): Promise<{ roomId?: string; roomName?: string }> {
    if (this.asString(existing.roomId) || this.asString(existing.roomName)) {
      return {
        roomId: this.asString(existing.roomId),
        roomName: this.asString(existing.roomName)
      };
    }

    const explicitRoom = text.match(/\broom\s*(?:#|number)?\s*(\d+)\b/i);
    if (explicitRoom) {
      return { roomId: explicitRoom[1] };
    }

    try {
      const rooms = await this.options.roomRepo.list();
      const normalizedText = text.toLowerCase();
      const match = rooms
        .find(room => {
          if (!room.id) return false;
          const roomName = room.name?.toLowerCase();
          return Boolean(roomName && (normalizedText.includes(roomName) || normalizedText.includes(`room ${room.id}`)));
        });

      return match ? { roomId: match.id, roomName: match.name || undefined } : {};
    } catch (error) {
      logger.warn('Unable to load rooms for Telegram room matching:', error);
      return {};
    }
  }

  private extractGuestContact(text: string, existing: Record<string, unknown>, message: TelegramGuestMessage): string | undefined {
    if (this.asString(existing.guestContact)) return this.asString(existing.guestContact);

    const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
    if (email) return email;

    const phone = text.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0];
    if (phone) return phone.replace(/\s+/g, ' ').trim();

    return message.username ? `@${message.username}` : undefined;
  }

  private extractGuestName(text: string, existing: Record<string, unknown>, telegramName?: string): string | undefined {
    if (this.asString(existing.guestName)) return this.asString(existing.guestName);

    const patterns = [
      /\bmy name is\s+([a-z][a-z'\- .]{1,40})/i,
      /\bcall me\s+([a-z][a-z'\- .]{1,40})/i
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) return match[1].trim();
    }

    return telegramName;
  }

  private extractDates(text: string): { checkIn?: string; checkOut?: string } {
    const dates = this.extractCalendarDates(text);
    let checkIn: string | undefined;
    let checkOut: string | undefined;

    if (!checkIn && /\b(check[-\s]?in|arrive|arrival|from|starting|after)\b/i.test(text)) {
      checkIn = this.extractRelativeDate(text);
    }

    if (!checkOut && /\b(check[-\s]?out|depart|departure|to|until|till|before)\b/i.test(text)) {
      checkOut = dates[dates.length - 1] || this.extractRelativeDate(text);
    }

    if (checkIn && !checkOut) {
      checkOut = this.addDuration(checkIn, text);
    }

    return { checkIn, checkOut };
  }

  private extractCalendarDates(text: string): string[] {
    const dates: string[] = [];
    const isoPattern = /\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/g;

    for (const match of text.matchAll(isoPattern)) {
      const date = this.toIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));
      if (date) dates.push(date);
    }

    const numericPattern = /(?<!\d)(\d{1,2})[./-](\d{1,2})(?:[./-](20\d{2}))?(?!\d)/g;
    for (const match of text.matchAll(numericPattern)) {
      const first = Number(match[1]);
      const second = Number(match[2]);
      const year = Number(match[3] || new Date().getFullYear());
      const month = first <= 12 ? first : second;
      const day = first <= 12 ? second : first;
      const date = this.toIsoDate(year, month, day);
      if (date) dates.push(date);
    }

    const monthNames: Record<string, number> = {
      jan: 0,
      feb: 1,
      mar: 2,
      apr: 3,
      may: 4,
      jun: 5,
      jul: 6,
      aug: 7,
      sep: 8,
      oct: 9,
      nov: 10,
      dec: 11
    };

    const monthPattern = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*(?:to|-|until)\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?)?/ig;
    for (const match of text.matchAll(monthPattern)) {
      const year = new Date().getFullYear();
      const firstDate = this.toIsoDate(year, monthNames[match[1].toLowerCase()], Number(match[2]));
      if (firstDate) dates.push(firstDate);

      if (match[3] && match[4]) {
        const secondDate = this.toIsoDate(year, monthNames[match[3].toLowerCase()], Number(match[4]));
        if (secondDate) dates.push(secondDate);
      }
    }

    return dates.filter((date, index) => dates.indexOf(date) === index);
  }

  private extractRelativeDate(text: string): string | undefined {
    const today = this.startOfToday();

    if (/\btomorrow\b/i.test(text)) {
      today.setDate(today.getDate() + 1);
      return this.formatDate(today);
    }

    if (/\bnext weekend\b/i.test(text)) {
      const daysUntilSaturday = (6 - today.getDay() + 7) % 7 || 7;
      today.setDate(today.getDate() + daysUntilSaturday);
      return this.formatDate(today);
    }

    return undefined;
  }

  private addDuration(checkIn: string, text: string): string | undefined {
    const nights = text.match(/\b(\d+)\s*nights?\b/i)?.[1];
    if (!nights) return undefined;

    const date = new Date(`${checkIn}T00:00:00`);
    date.setDate(date.getDate() + Number(nights));
    return this.formatDate(date);
  }

  private toIsoDate(year: number, month: number, day: number): string | undefined {
    if (!year || !month || !day) return undefined;
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return undefined;
    }
    return this.formatDate(date);
  }

  private formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private startOfToday(): Date {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }

  private isLikelyContact(text: string): boolean {
    return Boolean(text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || text.match(/(?:\+?\d[\d\s().-]{7,}\d)/) || /^@\w{3,32}$/i.test(text));
  }

  private isLikelyName(text: string): boolean {
    const trimmed = text.trim();
    return trimmed.length > 1 && trimmed.length < 40 && /^[a-z][a-z'\- .]+$/i.test(trimmed) && !INQUIRY_TERMS.some(term => trimmed.toLowerCase().includes(term));
  }

  private asString(value: unknown): string | undefined {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed || undefined;
    }

    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return undefined;
  }

  private compact(data: Record<string, unknown>): Record<string, unknown> {
    return Object.entries(data).reduce<Record<string, unknown>>((acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        acc[key] = value;
      }
      return acc;
    }, {});
  }
}
