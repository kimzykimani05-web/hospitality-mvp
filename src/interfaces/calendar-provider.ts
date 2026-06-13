import type { SyncJob } from '../domain/sync-job';

export interface CalendarAvailability {
  externalId: string;
  start: Date;
  end: Date;
  isAvailable: boolean;
  metadata?: Record<string, unknown>;
}

export interface CalendarAvailabilityQuery {
  job: SyncJob;
  start: Date;
  end: Date;
}

export interface CalendarAvailabilityChange {
  job: SyncJob;
  availability: CalendarAvailability;
}

export interface CalendarAvailabilityDelete {
  job: SyncJob;
  externalId: string;
}

export interface CalendarProvider {
  id: string;
  name: string;
  getAvailability(query: CalendarAvailabilityQuery): Promise<CalendarAvailability[]>;
  upsertAvailability(change: CalendarAvailabilityChange): Promise<CalendarAvailability>;
  deleteAvailability(deleteRequest: CalendarAvailabilityDelete): Promise<void>;
}
