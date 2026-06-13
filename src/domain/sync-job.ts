export type SyncJobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface SyncJob {
  id?: string;
  name?: string;
  provider: string;
  roomId?: string;
  externalCalendarId?: string;
  startAt?: Date;
  endAt?: Date;
  status?: SyncJobStatus;
  retryCount?: number;
  maxRetries?: number;
  lastSyncAt?: Date;
  nextSyncAt?: Date;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}
