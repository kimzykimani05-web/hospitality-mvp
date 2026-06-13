import type { CalendarAvailability, CalendarAvailabilityChange, CalendarAvailabilityDelete, CalendarAvailabilityQuery, CalendarProvider } from '../interfaces/calendar-provider';
import type { SyncJob } from '../domain/sync-job';
import type { BookingCalendarEvent } from '../domain/booking-calendar-event';

export class BookingCalendarAdapter implements CalendarProvider {
  readonly id = 'booking.com';
  readonly name = 'Booking.com';

  async getAvailability(query: CalendarAvailabilityQuery): Promise<CalendarAvailability[]> {
    const icalUrl = this.getIcalUrl(query.job);
    const response = await fetch(icalUrl);

    if (!response.ok) {
      throw new Error(`Booking.com iCal import failed with status ${response.status}`);
    }

    const body = await response.text();
    return parseBookingIcal(body)
      .filter(event => event.end > query.start && event.start < query.end)
      .map(event => ({
        externalId: event.externalId,
        start: event.start,
        end: event.end,
        isAvailable: event.isAvailable,
        metadata: {
          provider: this.id,
          summary: event.summary
        }
      }));
  }

  async upsertAvailability(change: CalendarAvailabilityChange): Promise<CalendarAvailability> {
    return change.availability;
  }

  async deleteAvailability(_deleteRequest: CalendarAvailabilityDelete): Promise<void> {
    return;
  }

  private getIcalUrl(job: SyncJob): string {
    const metadata = job.metadata || {};
    const configuredUrl = asString(metadata.bookingIcalUrl) || asString(metadata.icalUrl);
    const url = job.externalCalendarId || configuredUrl;

    if (!url) {
      throw new Error('Booking.com iCal URL is required');
    }

    return url;
  }
}

export function parseBookingIcal(body: string): BookingCalendarEvent[] {
  return splitEvents(body)
    .map(parseEvent)
    .filter((event): event is BookingCalendarEvent => Boolean(event));
}

function splitEvents(body: string): string[] {
  return unfoldIcalLines(body)
    .split(/\r?\nBEGIN:VEVENT/i)
    .slice(1)
    .map(eventBody => `BEGIN:VEVENT${eventBody}`);
}

function parseEvent(eventBody: string): BookingCalendarEvent | null {
  const fields = readFields(eventBody);
  const uid = first(fields.uid);
  const startValue = first(fields.dtstart);
  const endValue = first(fields.dtend);
  const summary = first(fields.summary);
  const status = first(fields.status)?.toUpperCase();

  if (!uid || !startValue) return null;

  const start = parseIcalDate(startValue);
  if (!start) return null;

  const end = endValue ? parseIcalDate(endValue) : addDays(start, 1);
  if (!end || end <= start) return null;

  return {
    externalId: uid,
    start,
    end,
    summary,
    isAvailable: status === 'CANCELLED'
  };
}

function readFields(eventBody: string): Record<string, string[]> {
  const fields: Record<string, string[]> = {};

  for (const line of unfoldIcalLines(eventBody).split(/\r?\n/)) {
    if (!line || line.toUpperCase().startsWith('BEGIN:') || line.toUpperCase().startsWith('END:')) continue;

    const separatorIndex = line.indexOf(':');
    if (separatorIndex === -1) continue;

    const name = line.slice(0, separatorIndex).split(';')[0].toUpperCase();
    const value = line.slice(separatorIndex + 1);
    fields[name] = fields[name] || [];
    fields[name].push(value);
  }

  return fields;
}

function unfoldIcalLines(value: string): string {
  return value.replace(/\r?\n[ \t]/g, '').replace(/\r\n/g, '\n');
}

function parseIcalDate(value: string): Date | null {
  const trimmed = value.trim();

  if (/^\d{8}$/.test(trimmed)) {
    return parseAllDayDate(trimmed);
  }

  if (/^\d{8}T\d{6}Z$/.test(trimmed)) {
    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (/^\d{8}T\d{6}$/.test(trimmed)) {
    return parseLocalDateTime(trimmed);
  }

  return null;
}

function parseAllDayDate(value: string): Date | null {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(4, 6));
  const day = Number(value.slice(6, 8));
  const date = new Date(Date.UTC(year, month - 1, day));

  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }

  return date;
}

function parseLocalDateTime(value: string): Date {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(4, 6));
  const day = Number(value.slice(6, 8));
  const hour = Number(value.slice(9, 11));
  const minute = Number(value.slice(11, 13));
  const second = Number(value.slice(13, 15));
  return new Date(year, month - 1, day, hour, minute, second);
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function first(values?: string[]): string | undefined {
  return values?.[0];
}

function asString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || undefined;
  }

  return undefined;
}
