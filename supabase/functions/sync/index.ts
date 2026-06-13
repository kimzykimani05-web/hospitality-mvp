import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { BookingSyncService } from '../../../src/application/booking-sync-service.ts';
import { BookingCalendarAdapter } from '../../../src/infrastructure/booking-calendar-adapter.ts';
import type { Availability } from '../../../src/domain/availability.ts';
import type { Room as RoomEntity } from '../../../src/domain/room.ts';
import type { SyncJob } from '../../../src/domain/sync-job.ts';
import type { SyncResult } from '../../../src/domain/sync-result.ts';
import type { AvailabilityRepository } from '../../../src/interfaces/availability-repository.ts';
import type { SyncResultRepository } from '../../../src/interfaces/sync-result-repository.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

type SupabaseClient = ReturnType<typeof createClient>;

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

serve(async request => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') || '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
  );

  const syncService = new BookingSyncService(
    new BookingCalendarAdapter(),
    new EdgeAvailabilityRepository(supabase),
    new EdgeSyncResultRepository(supabase)
  );

  const body = await readJson(request);
  const job = body?.job as SyncJob | undefined;

  if (job) {
    const result = await syncService.run(job);
    return json({ ok: true, result }, { headers: corsHeaders });
  }

  const result = await runDueJobs(supabase, syncService);
  return json({ ok: true, ...result }, { headers: corsHeaders });
});

async function runDueJobs(supabase: SupabaseClient, syncService: BookingSyncService) {
  const now = new Date();
  const response = await supabase
    .from('sync_jobs')
    .select('*')
    .in('status', ['pending', 'failed'])
    .lte('next_sync_at', now.toISOString())
    .order('next_sync_at', { ascending: true })
    .limit(25);

  const rows = ((response as { data?: SyncJobRow[] | null; error?: { message: string } | null }).data || []) as SyncJobRow[];
  const error = (response as { error?: { message: string } | null }).error;

  if (error) {
    return { processed: 0, failed: 1, error: error.message };
  }

  const dueJobs = (rows || [])
    .filter(row => Number(row.retry_count || 0) < Number(row.max_retries || 5))
    .map(row => ({ row, job: toSyncJob(row) }));

  const results: Array<{ jobId?: string; status: SyncResult['status'] }> = [];

  for (const item of dueJobs) {
    const result = await syncService.run(item.job);
    await updateSyncJob(supabase, item.row, result, now);
    results.push({ jobId: item.job.id, status: result.status });
  }

  return {
    processed: results.length,
    failed: results.filter(result => result.status === 'failed').length
  };
}

async function updateSyncJob(supabase: SupabaseClient, row: SyncJobRow, result: SyncResult, now: Date) {
  const retryCount = Number(row.retry_count || 0) + (result.status === 'failed' ? 1 : 0);
  const maxRetries = Number(row.max_retries || 5);
  const intervalMinutes = Number(Deno.env.get('SYNC_INTERVAL_MINUTES') || 15);
  const nextSyncAt = result.status === 'success'
    ? addMinutes(now, intervalMinutes)
    : retryCount >= maxRetries
      ? null
      : addMinutes(now, retryDelayMinutes(retryCount));

  await supabase
    .from('sync_jobs')
    .update({
      status: result.status === 'success' ? 'pending' : 'failed',
      retry_count: retryCount,
      last_sync_at: now.toISOString(),
      next_sync_at: nextSyncAt?.toISOString() || null,
      updated_at: now.toISOString()
    })
    .eq('id', row.id);
}

class EdgeAvailabilityRepository implements AvailabilityRepository {
  constructor(private supabase: SupabaseClient) {}

  async findAvailableRooms(): Promise<RoomEntity[]> {
    const { data } = await this.supabase.from('rooms').select('*').eq('is_available', true);
    return (data || []) as RoomEntity[];
  }

  async setRoomAvailability(roomId: string, dates: string[], isAvailable: boolean): Promise<void> {
    const records = dates.map(date => ({
      room_id: roomId,
      date,
      is_available: isAvailable
    }));

    if (records.length === 0) return;

    const { error } = await this.supabase.from('availability').upsert(records);
    if (error) throw new Error(error.message);
  }

  async getRoomAvailability(roomId: string): Promise<Availability[]> {
    const { data } = await this.supabase.from('availability').select('*').eq('room_id', roomId);
    return (data || []) as Availability[];
  }
}

class EdgeSyncResultRepository implements SyncResultRepository {
  constructor(private supabase: SupabaseClient) {}

  async create(result: SyncResult): Promise<SyncResult> {
    const { data, error } = await this.supabase
      .from('sync_results')
      .insert({
        job_id: result.jobId,
        provider: asString(result.metadata?.provider),
        status: result.status,
        message: result.message,
        changes_applied: result.changesApplied || 0,
        started_at: result.startedAt?.toISOString(),
        completed_at: result.completedAt?.toISOString(),
        error: result.error,
        metadata: result.metadata || {}
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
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
    lastSyncAt: row.last_sync_at ? new Date(row.last_sync_at) : undefined,
    nextSyncAt: row.next_sync_at ? new Date(row.next_sync_at) : undefined,
    metadata: row.metadata || {}
  };
}

function retryDelayMinutes(retryCount: number): number {
  return Math.min(30, 5 * 2 ** Math.max(0, retryCount - 1));
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function asString(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  return undefined;
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function json(value: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');

  return new Response(JSON.stringify(value), {
    ...init,
    headers
  });
}
