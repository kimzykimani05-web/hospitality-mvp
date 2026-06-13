import type { SyncJob } from '../domain/sync-job';
import type { SyncResult } from '../domain/sync-result';
import type { AvailabilityRepository } from '../interfaces/availability-repository';
import type { SyncResultRepository } from '../interfaces/sync-result-repository';
import type { SyncService } from '../interfaces/sync-service';
import type { BookingCalendarAdapter } from '../infrastructure/booking-calendar-adapter';

export class BookingSyncService implements SyncService {
  constructor(
    private adapter: BookingCalendarAdapter,
    private availabilityRepo: AvailabilityRepository,
    private resultRepo: SyncResultRepository
  ) {}

  async run(job: SyncJob): Promise<SyncResult> {
    const startedAt = new Date();
    const start = job.startAt || startOfToday();
    const end = job.endAt || addDays(start, 90);

    if (!job.roomId) {
      return this.fail(job, 'Room ID is required for Booking.com sync', startedAt, new Date());
    }

    try {
      const events = await this.adapter.getAvailability({ job, start, end });
      let changesApplied = 0;

      for (const event of events) {
        const dates = datesBetween(event.start, event.end, false);
        await this.availabilityRepo.setRoomAvailability(job.roomId, dates, event.isAvailable);
        changesApplied += dates.length;
      }

      const result: SyncResult = {
        jobId: job.id,
        status: 'success',
        message: `Imported ${events.length} Booking.com calendar event${events.length === 1 ? '' : 's'}`,
        changesApplied,
        startedAt,
        completedAt: new Date(),
        metadata: {
          provider: this.adapter.id,
          events: events.length
        }
      };

      return this.resultRepo.create(result);
    } catch (error) {
      return this.fail(job, error instanceof Error ? error.message : String(error), startedAt, new Date());
    }
  }

  async schedule(job: SyncJob): Promise<SyncJob> {
    return {
      ...job,
      status: 'pending',
      nextSyncAt: job.nextSyncAt || addDays(new Date(), 1)
    };
  }

  async cancel(jobId: string): Promise<SyncResult> {
    const now = new Date();
    const result: SyncResult = {
      jobId,
      status: 'cancelled',
      message: 'Booking.com sync cancelled',
      startedAt: now,
      completedAt: now,
      metadata: { provider: 'booking.com' }
    };

    return this.resultRepo.create(result);
  }

  private async fail(job: SyncJob, error: string, startedAt: Date, completedAt: Date): Promise<SyncResult> {
    const result: SyncResult = {
      jobId: job.id,
      status: 'failed',
      error,
      startedAt,
      completedAt,
      metadata: { provider: 'booking.com' }
    };

    return this.resultRepo.create(result);
  }
}

function datesBetween(start: Date, end: Date, includeEnd: boolean): string[] {
  const dates: string[] = [];
  const current = startOfToday(start);

  while (includeEnd ? current <= end : current < end) {
    dates.push(formatDate(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

function startOfToday(date = new Date()): Date {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
