import { Conversation } from '../domain/conversation';

export interface ConversationRepository {
  getOrCreate(chatId: string, role: string, channel: string): Promise<Conversation>;
  update(chatId: string, step: string, data: Record<string, unknown>): Promise<void>;
  getByChatId(chatId: string): Promise<Conversation | null>;
}