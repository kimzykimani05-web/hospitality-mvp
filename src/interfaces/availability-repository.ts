import type { Availability } from '../domain/availability';
import type { Room } from '../domain/room';

export interface AvailabilityRepository {
  findAvailableRooms(checkIn?: string, checkOut?: string): Promise<Room[]>;
  setRoomAvailability(roomId: string, dates: string[], isAvailable: boolean): Promise<void>;
  getRoomAvailability(roomId: string): Promise<Availability[]>;
}