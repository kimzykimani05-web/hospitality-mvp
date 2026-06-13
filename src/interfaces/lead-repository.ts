import { Lead } from '../domain/lead';

export interface LeadRepository {
  create(lead: Lead): Promise<Lead>;
  findById(id: string): Promise<Lead | null>;
  findPending(): Promise<Lead[]>;
  update(id: string, data: Partial<Lead>): Promise<Lead | null>;
}