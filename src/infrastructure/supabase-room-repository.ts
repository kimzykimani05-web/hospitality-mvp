import { createClient } from '@supabase/supabase-js';
import type { Database } from '../database.types';
import type { RoomRepository } from '../interfaces/room-repository';
import type { Room } from '../domain/room';

export class SupabaseRoomRepository implements RoomRepository {
  private client = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  async create(room: Room): Promise<Room> {
    const { data, error } = await this.client
      .from('rooms')
      .insert(room)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async find(id: string): Promise<Room | null> {
    const { data } = await this.client
      .from('rooms')
      .select()
      .eq('id', id)
      .single();

    return data || null;
  }

  async list(): Promise<Room[]> {
    const { data } = await this.client
      .from('rooms')
      .select()
      .order('created_at', { ascending: false });

    return data || [];
  }

  async update(id: string, data: Partial<Room>): Promise<Room | null> {
    const { data: updated } = await this.client
      .from('rooms')
      .update(data)
      .eq('id', id)
      .select()
      .single();

    return updated || null;
  }

  async archive(id: string): Promise<void> {
    await this.client
      .from('rooms')
      .update({ is_available: false })
      .eq('id', id);
  }
}