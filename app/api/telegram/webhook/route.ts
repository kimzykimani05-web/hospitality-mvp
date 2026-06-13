import { NotificationService } from '@/src/application/notification-service';
import { TelegramMessageHandler } from '@/src/application/telegram-message-handler';
import { OpenAiTelegramAssistant } from '@/src/application/telegram-assistant';
import { SupabaseConversationRepository } from '@/src/infrastructure/supabase-conversation-repository';
import { TelegramHttpNotificationProvider } from '@/src/infrastructure/telegram-http-notification-provider';
import { SupabaseLeadRepository } from '@/src/infrastructure/supabase-lead-repository';
import { SupabaseRoomRepository } from '@/src/infrastructure/supabase-room-repository';
import type { TelegramGuestMessage, TelegramUpdate } from '@/src/domain/telegram-message';
import { logger } from '@/src/application/logger';

const conversationRepo = new SupabaseConversationRepository();
const leadRepo = new SupabaseLeadRepository();
const roomRepo = new SupabaseRoomRepository();
const notificationService = new NotificationService(new TelegramHttpNotificationProvider());
const assistant = new OpenAiTelegramAssistant();
const messageHandler = new TelegramMessageHandler({
  conversationRepo,
  leadRepo,
  roomRepo,
  notificationService,
  assistant
});

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ ok: true });
}

export async function POST(request: Request) {
  try {
    const update = (await request.json()) as TelegramUpdate;
    const message = toGuestMessage(update);

    if (!message) {
      return Response.json({ ok: true });
    }

    const result = await messageHandler.handle(message);
    const delivered = await notificationService.sendMessage(message.chatId, result.response);
    if (!delivered) {
      logger.warn(`Telegram guest response was not delivered to ${message.chatId}`);
    }

    return Response.json({ ok: true, result });
  } catch (error) {
    logger.error('Telegram webhook failed:', error);
    return Response.json({ ok: false, error: 'Webhook processing failed' }, { status: 500 });
  }
}

function toGuestMessage(update: TelegramUpdate): TelegramGuestMessage | null {
  const message = update.message || update.edited_message;
  if (!message?.text || !message.from || message.from.is_bot) return null;

  return {
    chatId: String(message.chat.id),
    userId: String(message.from.id),
    text: message.text.trim(),
    firstName: message.from.first_name,
    lastName: message.from.last_name,
    username: message.from.username
  };
}
