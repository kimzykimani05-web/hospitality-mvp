import { RoomService } from '@/src/application/room-service';
import { SupabaseRoomRepository } from '@/src/infrastructure/supabase-room-repository';

const roomService = new RoomService(new SupabaseRoomRepository());

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const room = await roomService.getRoom(params.id);
  if (!room) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json(room);
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const data = await request.json();
  const result = await roomService.updateRoom(params.id, data);
  
  if (!result.success) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return Response.json(result.data);
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  await roomService.archiveRoom(params.id);
  return Response.json({ success: true });
}