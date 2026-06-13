import { RoomService } from '@/src/application/room-service';
import { SupabaseRoomRepository } from '@/src/infrastructure/supabase-room-repository';

const roomService = new RoomService(new SupabaseRoomRepository());

export async function GET() {
  const rooms = await roomService.getRooms();
  return Response.json(rooms);
}

export async function POST(request: Request) {
  const data = await request.json();
  const result = await roomService.createRoom(data);
  
  if (!result.success) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return Response.json(result.data);
}