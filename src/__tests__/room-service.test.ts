import { RoomService } from '../application/room-service';
import { MockRoomRepository } from '../infrastructure/__mocks__/room-repository-mock';

describe('RoomService', () => {
  let service: RoomService;
  
  beforeEach(() => {
    service = new RoomService(new MockRoomRepository());
  });

  it('creates room with name', async () => {
    const result = await service.createRoom({ name: 'Deluxe Suite' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Deluxe Suite');
    }
  });

  it('rejects room without name', async () => {
    const result = await service.createRoom({ description: 'No name room' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain('name is required');
    }
  });
});