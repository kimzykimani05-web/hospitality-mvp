import type { RoomRepository } from '../../interfaces/room-repository';
import type { Room } from '../../domain/room';

export class MockRoomRepository implements RoomRepository {
  private rooms: Room[] = [
    { id: '1', name: 'Deluxe Suite', description: 'Spacious suite', maxGuests: 4, isAvailable: true },
    { id: '2', name: 'Cozy Room', description: 'Small room', maxGuests: 2, isAvailable: true }
  ];

  async create(room: Room): Promise<Room> {
    const newRoom = { ...room, id: String(this.rooms.length + 1) };
    this.rooms.push(newRoom);
    return newRoom;
  }

  async find(id: string): Promise<Room | null> {
    return this.rooms.find(r => r.id === id) || null;
  }

  async list(): Promise<Room[]> {
    return this.rooms;
  }

  async update(id: string, data: Partial<Room>): Promise<Room | null> {
    const room = await this.find(id);
    if (!room) return null;
    Object.assign(room, data);
    return room;
  }

  async archive(id: string): Promise<void> {
    const room = await this.find(id);
    if (room) room.isAvailable = false;
  }
}