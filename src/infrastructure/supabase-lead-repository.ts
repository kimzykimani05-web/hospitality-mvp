import { createClient } from '@supabase/supabase-js';
import type { Database } from '../database.types';
import type { LeadRepository } from '../interfaces/lead-repository';
import type { Lead } from '../domain/lead';

export class SupabaseLeadRepository implements LeadRepository {
  private client = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  async create(lead: Lead): Promise<Lead> {
    const { data, error } = await this.client
      .from('leads')
      .insert(lead)
      .select()
      .single();
    
    if (error) throw new Error(error.message);
    return data;
  }

  async findById(id: string): Promise<Lead | null> {
    const { data } = await this.client
      .from('leads')
      .select()
      .eq('id', id)
      .single();
    
    return data || null;
  }

  async findPending(): Promise<Lead[]> {
    const { data } = await this.client
      .from('leads')
      .select()
      .eq('status', 'pending');
    
    return data || [];
  }

  async update(id: string, data: Partial<Lead>): Promise<Lead | null> {
    const { data: updated } = await this.client
      .from('leads')
      .update(data)
      .eq('id', id)
      .select()
      .single();
    
    return updated || null;
  }
}