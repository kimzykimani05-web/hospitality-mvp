import type { Room } from '../domain/room';

export interface RoomRepository {
  create(room: Room): Promise<Room>;
  find(id: string): Promise<Room | null>;
  list(): Promise<Room[]>;
  update(id: string, data: Partial<Room>): Promise<Room | null>;
  archive(id: string): Promise<void>;
}