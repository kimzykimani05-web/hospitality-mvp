import { createClient } from '@supabase/supabase-js';
import type { Database } from '../database.types';
import type { SyncResult } from '../domain/sync-result';
import type { SyncResultRepository } from '../interfaces/sync-result-repository';

interface SyncResultsDatabase extends Database {
  public: {
    Tables: {
      sync_results: {
        Row: {
          id: string;
          job_id: string | null;
          provider: string | null;
          status: string | null;
          message: string | null;
          changes_applied: number | null;
          started_at: string | null;
          completed_at: string | null;
          error: string | null;
          metadata: Record<string, unknown> | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          job_id?: string | null;
          provider?: string | null;
          status?: string | null;
          message?: string | null;
          changes_applied?: number | null;
          started_at?: string | null;
          completed_at?: string | null;
          error?: string | null;
          metadata?: Record<string, unknown> | null;
          created_at?: string | null;
        };
      };
    };
  };
}

export class SupabaseSyncResultRepository implements SyncResultRepository {
  private client = createClient<SyncResultsDatabase>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  async create(result: SyncResult): Promise<SyncResult> {
    const { data, error } = await this.client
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

function asString(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  return undefined;
}
