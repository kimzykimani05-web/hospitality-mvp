import { AvailabilityService } from '@/src/application/availability-service';
import { SupabaseAvailabilityRepository } from '@/src/infrastructure/supabase-availability-repository';

const availabilityService = new AvailabilityService(new SupabaseAvailabilityRepository());

export async function GET(request: Request) {
  const url = new URL(request.url);
  const roomId = url.searchParams.get('roomId');
  
  if (!roomId) {
    return Response.json({ error: 'roomId required' }, { status: 400 });
  }
  
  const availability = await availabilityService.getAvailability(roomId);
  return Response.json(availability);
}

export async function POST(request: Request) {
  const data = await request.json();
  const { roomId, startDate, endDate, available } = data;
  
  const result = available
    ? await availabilityService.setAvailable(roomId, startDate, endDate)
    : await availabilityService.setUnavailable(roomId, startDate, endDate);
  
  if (!result.success) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  
  return Response.json({ success: true });
}