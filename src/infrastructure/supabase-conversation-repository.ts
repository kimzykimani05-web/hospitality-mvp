import { createClient } from '@supabase/supabase-js';
import type { Database } from '../database.types';
import type { ConversationRepository } from '../interfaces/conversation-repository';
import type { Conversation } from '../domain/conversation';

export class SupabaseConversationRepository implements ConversationRepository {
  private client = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  async getOrCreate(chatId: string, role: string, channel: string): Promise<Conversation> {
    const { data } = await this.client
      .from('conversations')
      .select()
      .eq('chat_id', chatId)
      .single();

    if (data) return data;

    const { data: created } = await this.client
      .from('conversations')
      .insert({ chat_id: chatId, role, channel, current_step: 'start', collected_data: {} })
      .select()
      .single();

    return created;
  }

  async update(chatId: string, step: string, data: Record<string, unknown>): Promise<void> {
    await this.client
      .from('conversations')
      .update({ current_step: step, collected_data: data })
      .eq('chat_id', chatId);
  }

  async getByChatId(chatId: string): Promise<Conversation | null> {
    const { data } = await this.client
      .from('conversations')
      .select()
      .eq('chat_id', chatId)
      .single();

    return data || null;
  }
}