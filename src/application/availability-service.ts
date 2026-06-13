import type { AvailabilityRepository } from '../interfaces/availability-repository';
import type { Availability } from '../domain/availability';
import { ok, err, type Result } from './result';
import { dateHelpers } from './date-helpers';

export class AvailabilityService {
  constructor(private availabilityRepo: AvailabilityRepository) {}

  async setUnavailable(roomId: string, startDate: string, endDate: string): Promise<Result<void>> {
    const dates = this.getDatesInRange(startDate, endDate);
    await this.availabilityRepo.setRoomAvailability(roomId, dates, false);
    return ok(undefined);
  }

  async setAvailable(roomId: string, startDate: string, endDate: string): Promise<Result<void>> {
    const dates = this.getDatesInRange(startDate, endDate);
    await this.availabilityRepo.setRoomAvailability(roomId, dates, true);
    return ok(undefined);
  }

  async getAvailability(roomId: string): Promise<Availability[]> {
    return this.availabilityRepo.getRoomAvailability(roomId);
  }

  private getDatesInRange(start: string, end: string): string[] {
    const dates: string[] = [];
    const current = new Date(start);
    const endDate = new Date(end);
    
    while (current <= endDate) {
      dates.push(dateHelpers.format(current));
      current.setDate(current.getDate() + 1);
    }
    
    return dates;
  }
}