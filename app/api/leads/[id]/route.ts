import { LeadService } from '@/src/application/lead-service';
import { SupabaseLeadRepository } from '@/src/infrastructure/supabase-lead-repository';

const leadService = new LeadService(new SupabaseLeadRepository());

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const lead = await leadService.getLead(params.id);
  if (!lead) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json(lead);
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const data = await request.json();
  const result = await leadService.updateLead(params.id, data);
  
  if (!result.success) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return Response.json(result.data);
}