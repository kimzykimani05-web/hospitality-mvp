import { createClient } from '@supabase/supabase-js';
import type { SyncJob } from '@/src/domain/sync-job';

interface SyncJobRow {
  id: string;
  provider: string;
  room_id: string | null;
  external_calendar_id: string | null;
  start_at: string | null;
  end_at: string | null;
  status: string | null;
  retry_count: number | null;
  max_retries: number | null;
  last_sync_at: string | null;
  next_sync_at: string | null;
  metadata: Record<string, unknown> | null;
}

export const dynamic = 'force-dynamic';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: row } = await supabase
    .from('sync_jobs')
    .select('*')
    .eq('id', params.id)
    .single();

  if (!row) {
    return Response.json({ error: 'Sync job not found' }, { status: 404 });
  }

  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
    },
    body: JSON.stringify({ job: toSyncJob(row) })
  });

  const body = await response.json().catch(() => ({}));
  return Response.json(body, { status: response.status });
}

function toSyncJob(row: SyncJobRow): SyncJob {
  return {
    id: row.id,
    provider: row.provider,
    roomId: row.room_id || undefined,
    externalCalendarId: row.external_calendar_id || undefined,
    startAt: row.start_at ? new Date(row.start_at) : undefined,
    endAt: row.end_at ? new Date(row.end_at) : undefined,
    status: row.status as SyncJob['status'],
    retryCount: row.retry_count || 0,
    maxRetries: row.max_retries || 5,
    lastSyncAt: row.last_sync_at ? new Date(row.last_sync_at) : undefined,
    nextSyncAt: row.next_sync_at ? new Date(row.next_sync_at) : undefined,
    metadata: row.metadata || {}
  };
}
