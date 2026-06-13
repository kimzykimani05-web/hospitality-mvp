export interface Lead {
  id?: string;
  roomId?: string;
  checkIn?: string;
  checkOut?: string;
  guestName?: string;
  guestContact?: string;
  message?: string;
  status?: 'pending' | 'contacted' | 'confirmed' | 'rejected';
  createdAt?: Date;
  updatedAt?: Date;
}