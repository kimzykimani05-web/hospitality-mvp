import type { SyncJob } from '../domain/sync-job';
import type { SyncResult } from '../domain/sync-result';

export interface SyncService {
  run(job: SyncJob): Promise<SyncResult>;
  schedule(job: SyncJob): Promise<SyncJob>;
  cancel(jobId: string): Promise<SyncResult>;
}
