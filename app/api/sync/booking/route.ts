import { BookingSyncService } from '@/src/application/booking-sync-service';
import { BookingCalendarAdapter } from '@/src/infrastructure/booking-calendar-adapter';
import { SupabaseAvailabilityRepository } from '@/src/infrastructure/supabase-availability-repository';
import { SupabaseSyncResultRepository } from '@/src/infrastructure/supabase-sync-result-repository';
import type { SyncJob } from '@/src/domain/sync-job';

const syncService = new BookingSyncService(
  new BookingCalendarAdapter(),
  new SupabaseAvailabilityRepository(),
  new SupabaseSyncResultRepository()
);

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const token = process.env.SYNC_API_TOKEN?.trim();
  if (token && request.headers.get('authorization') !== `Bearer ${token}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const job = (await request.json()) as SyncJob;
  const result = await syncService.run(job);
  const status = result.status === 'success' ? 200 : 500;

  return Response.json(result, { status });
}
