import type { LeadRepository } from '../interfaces/lead-repository';
import type { Lead } from '../domain/lead';
import { ok, err, type Result } from './result';

export class LeadService {
  constructor(private leadRepo: LeadRepository) {}

  async createLead(conversationId: string, data?: Partial<Omit<Lead, 'id'>>): Promise<Result<Lead>> {
    if (!conversationId) {
      return err('Conversation ID is required');
    }

    const lead: Lead = {
      conversationId,
      status: 'pending',
      ...data
    };

    try {
      const created = await this.leadRepo.create(lead);
      return ok(created);
    } catch (e) {
      return err(String(e));
    }
  }

  async updateStatus(id: string, status: Lead['status']): Promise<Result<Lead>> {
    try {
      const updated = await this.leadRepo.update(id, { status });
      if (!updated) return err('Lead not found');
      return ok(updated);
    } catch (e) {
      return err(String(e));
    }
  }

  async updateLead(id: string, data: Partial<Lead>): Promise<Result<Lead>> {
    try {
      const updated = await this.leadRepo.update(id, data);
      if (!updated) return err('Lead not found');
      return ok(updated);
    } catch (e) {
      return err(String(e));
    }
  }

  async getLeads(filter?: { status?: Lead['status'] }): Promise<Lead[]> {
    if (filter?.status) {
      const all = await this.leadRepo.findPending();
      return all.filter(l => l.status === filter.status);
    }
    return this.leadRepo.findPending();
  }

  async getLead(id: string): Promise<Lead | null> {
    return this.leadRepo.findById(id);
  }
}