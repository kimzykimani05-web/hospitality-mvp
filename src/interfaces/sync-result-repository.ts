import type { SyncResult } from '../domain/sync-result';

export interface SyncResultRepository {
  create(result: SyncResult): Promise<SyncResult>;
}
