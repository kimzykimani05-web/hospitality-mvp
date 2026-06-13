export interface Room {
  id?: string;
  propertyId?: string;
  name?: string;
  description?: string;
  maxGuests?: number;
  basePrice?: number;
  createdAt?: Date;
  updatedAt?: Date;
}