import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const [jobsResponse, resultsResponse] = await Promise.all([
    supabase
      .from('sync_jobs')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(50),
    supabase
      .from('sync_results')
      .select('*')
      .order('completed_at', { ascending: false, nullsFirst: true })
      .limit(50)
  ]);

  if (jobsResponse.error) {
    return Response.json({ error: jobsResponse.error.message }, { status: 500 });
  }

  if (resultsResponse.error) {
    return Response.json({ error: resultsResponse.error.message }, { status: 500 });
  }

  return Response.json({
    jobs: jobsResponse.data || [],
    results: resultsResponse.data || []
  });
}
