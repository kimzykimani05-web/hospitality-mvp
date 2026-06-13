export interface BookingCalendarEvent {
  externalId: string;
  start: Date;
  end: Date;
  isAvailable: boolean;
  summary?: string;
}
