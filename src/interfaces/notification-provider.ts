import { Notification } from '../domain/notification';

export interface NotificationProvider {
  send(to: string, message: string): Promise<boolean>;
  notifyHost(lead: {
    guestName?: string;
    guestContact?: string;
    checkIn?: string;
    checkOut?: string;
    message?: string;
    roomName?: string;
  }): Promise<void>;
}
