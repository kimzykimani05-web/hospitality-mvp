import type { RoomRepository } from '../interfaces/room-repository';
import type { Room } from '../domain/room';
import { ok, err, type Result } from './result';

export class RoomService {
  constructor(private roomRepo: RoomRepository) {}

  async createRoom(room: Room): Promise<Result<Room>> {
    if (!room.name) {
      return err('Room name is required');
    }
    try {
      const created = await this.roomRepo.create(room);
      return ok(created);
    } catch (e) {
      return err(String(e));
    }
  }

  async getRooms(): Promise<Room[]> {
    return this.roomRepo.list();
  }

  async getRoom(id: string): Promise<Room | null> {
    return this.roomRepo.find(id);
  }

  async updateRoom(id: string, data: Partial<Room>): Promise<Result<Room>> {
    try {
      const updated = await this.roomRepo.update(id, data);
      if (!updated) return err('Room not found');
      return ok(updated);
    } catch (e) {
      return err(String(e));
    }
  }

  async archiveRoom(id: string): Promise<Result<void>> {
    try {
      await this.roomRepo.archive(id);
      return ok(undefined);
    } catch (e) {
      return err(String(e));
    }
  }
}