export type SyncResultStatus = 'success' | 'failed' | 'cancelled';

export interface SyncResult {
  id?: string;
  jobId?: string;
  status: SyncResultStatus;
  message?: string;
  changesApplied?: number;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  metadata?: Record<string, unknown>;
}
