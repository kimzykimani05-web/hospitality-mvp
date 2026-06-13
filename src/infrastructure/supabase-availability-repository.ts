import { createClient } from '@supabase/supabase-js';
import type { Database } from '../database.types';
import type { AvailabilityRepository } from '../interfaces/availability-repository';
import type { Room } from '../domain/room';
import type { Availability } from '../domain/availability';

export class SupabaseAvailabilityRepository implements AvailabilityRepository {
  private client = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  async findAvailableRooms(checkIn?: string, checkOut?: string): Promise<Room[]> {
    const { data } = await this.client
      .from('rooms')
      .select('*')
      .eq('is_available', true);
    
    return data || [];
  }

  async setRoomAvailability(roomId: string, dates: string[], isAvailable: boolean): Promise<void> {
    const records = dates.map(date => ({
      room_id: roomId,
      date,
      is_available: isAvailable
    }));

    await this.client.from('availability').upsert(records);
  }

  async getRoomAvailability(roomId: string): Promise<Availability[]> {
    const { data } = await this.client
      .from('availability')
      .select()
      .eq('room_id', roomId);
    
    return data || [];
  }
}