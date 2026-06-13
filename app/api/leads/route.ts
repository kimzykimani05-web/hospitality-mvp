import { LeadService } from '@/src/application/lead-service';
import { SupabaseLeadRepository } from '@/src/infrastructure/supabase-lead-repository';

const leadService = new LeadService(new SupabaseLeadRepository());

export async function GET() {
  const leads = await leadService.getLeads();
  return Response.json(leads);
}

export async function POST(request: Request) {
  const data = await request.json();
  const result = await leadService.createLead(data.conversationId, data);
  
  if (!result.success) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return Response.json(result.data);
}