'use client';

import { useEffect, useState } from 'react';
import { Button, EmptyState, PageHeader, StatusPill, StatCard } from '@/app/components/dashboard-components';

interface SyncJob {
  id: string;
  provider: string;
  room_id?: string;
  status: string;
  retry_count: number;
  max_retries: number;
  last_sync_at?: string;
  next_sync_at?: string;
  updated_at?: string;
  metadata?: Record<string, unknown>;
}

interface SyncResult {
  id: string;
  job_id?: string;
  provider?: string;
  status: string;
  message?: string;
  changes_applied?: number;
  started_at?: string;
  completed_at?: string;
  error?: string;
}

interface SyncStatusData {
  jobs: SyncJob[];
  results: SyncResult[];
}

type Status = 'idle' | 'loading' | 'ready' | 'error';

export default function SyncPage() {
  const [status, setStatus] = useState<Status>('loading');
  const [data, setData] = useState<SyncStatusData>({ jobs: [], results: [] });
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    setStatus('loading');
    const response = await fetch('/api/sync/status');
    if (!response.ok) {
      setStatus('error');
      return;
    }
    const body = (await response.json()) as SyncStatusData;
    setData(body);
    setStatus('ready');
  };

  const retry = async (job: SyncJob) => {
    setRetryingId(job.id);
    setMessage('');
    const response = await fetch(`/api/sync/jobs/${job.id}/retry`, { method: 'POST' });
    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      setMessage(body.error || 'Sync retry failed');
    } else {
      setMessage('Sync retry started');
      await loadStatus();
    }

    setRetryingId(null);
  };

  const failedJobs = data.jobs.filter(job => job.status === 'failed');
  const pendingJobs = data.jobs.filter(job => job.status === 'pending' || job.status === 'running');
  const lastResult = data.results[0];
  const lastSuccess = data.results.find(result => result.status === 'success');

  return (
    <div>
      <PageHeader
        title="Synchronization"
        description="Monitor calendar sync health, failed runs, and retry stalled jobs."
        action={<Button variant="secondary" onClick={loadStatus} disabled={status === 'loading'}>Refresh</Button>}
      />

      {message && <p className="mb-3 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">{message}</p>}

      {status === 'error' && <EmptyState title="Sync status could not load" description="Check that Supabase sync tables exist and try again." action={<Button onClick={loadStatus}>Retry</Button>} />}

      {status !== 'error' && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <StatCard label="Total jobs" value={data.jobs.length} detail="Tracked sync jobs" />
            <StatCard label="Pending or running" value={pendingJobs.length} detail="Due for attention" />
            <StatCard label="Failed jobs" value={failedJobs.length} detail="Manual retry available" />
            <StatCard label="Last result" value={lastResult?.status || 'None'} detail={lastResult ? formatDateTime(lastResult.completed_at || lastResult.started_at) : 'No sync history yet'} />
          </div>

          {lastSuccess && (
            <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              Last successful sync: {formatDateTime(lastSuccess.completed_at || lastSuccess.started_at)} · {lastSuccess.changes_applied || 0} date changes applied
            </div>
          )}

          <section className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-4">
              <h2 className="text-base font-bold text-slate-950">Sync jobs</h2>
              <p className="mt-1 text-sm text-slate-500">Last updated times and retry counts.</p>
            </div>

            {data.jobs.length === 0 ? (
              <div className="p-4">
                <EmptyState title="No sync jobs yet" description="Scheduled sync jobs will appear here after they are created." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-3 font-semibold">Provider</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 font-semibold">Retries</th>
                      <th className="px-3 py-3 font-semibold">Last sync</th>
                      <th className="px-3 py-3 font-semibold">Next sync</th>
                      <th className="px-3 py-3 font-semibold">Updated</th>
                      <th className="px-3 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.jobs.map(job => (
                      <tr key={job.id}>
                        <td className="px-3 py-3 font-semibold text-slate-950">{job.provider}</td>
                        <td className="px-3 py-3"><StatusPill status={job.status} /></td>
                        <td className="px-3 py-3 text-slate-600">{job.retry_count}/{job.max_retries}</td>
                        <td className="px-3 py-3 text-slate-500">{job.last_sync_at ? formatDateTime(job.last_sync_at) : 'Never'}</td>
                        <td className="px-3 py-3 text-slate-500">{job.next_sync_at ? formatDateTime(job.next_sync_at) : 'Not scheduled'}</td>
                        <td className="px-3 py-3 text-slate-500">{job.updated_at ? formatDateTime(job.updated_at) : 'Unknown'}</td>
                        <td className="px-3 py-3">
                          <Button variant="secondary" onClick={() => retry(job)} disabled={retryingId === job.id || job.status !== 'failed'}>
                            {retryingId === job.id ? 'Retrying' : 'Retry'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-4">
              <h2 className="text-base font-bold text-slate-950">Failed syncs</h2>
              <p className="mt-1 text-sm text-slate-500">Recent failures that need review.</p>
            </div>

            {failedJobs.length === 0 ? (
              <div className="p-4">
                <EmptyState title="No failed syncs" description="All tracked sync jobs are healthy or waiting for their next run." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-3 font-semibold">Provider</th>
                      <th className="px-3 py-3 font-semibold">Retries</th>
                      <th className="px-3 py-3 font-semibold">Last sync</th>
                      <th className="px-3 py-3 font-semibold">Next sync</th>
                      <th className="px-3 py-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {failedJobs.map(job => (
                      <tr key={job.id}>
                        <td className="px-3 py-3 font-semibold text-slate-950">{job.provider}</td>
                        <td className="px-3 py-3 text-slate-600">{job.retry_count}/{job.max_retries}</td>
                        <td className="px-3 py-3 text-slate-500">{job.last_sync_at ? formatDateTime(job.last_sync_at) : 'Never'}</td>
                        <td className="px-3 py-3 text-slate-500">{job.next_sync_at ? formatDateTime(job.next_sync_at) : 'Exhausted'}</td>
                        <td className="px-3 py-3">
                          <Button variant="secondary" onClick={() => retry(job)} disabled={retryingId === job.id}>
                            {retryingId === job.id ? 'Retrying' : 'Retry'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="mt-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-4">
              <h2 className="text-base font-bold text-slate-950">Sync history</h2>
              <p className="mt-1 text-sm text-slate-500">Latest sync results and applied changes.</p>
            </div>

            {data.results.length === 0 ? (
              <div className="p-4">
                <EmptyState title="No sync history yet" description="Sync results will appear here after scheduled or manual runs." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-3 font-semibold">Provider</th>
                      <th className="px-3 py-3 font-semibold">Result</th>
                      <th className="px-3 py-3 font-semibold">Changes</th>
                      <th className="px-3 py-3 font-semibold">Completed</th>
                      <th className="px-3 py-3 font-semibold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.results.map(result => (
                      <tr key={result.id}>
                        <td className="px-3 py-3 font-semibold text-slate-950">{result.provider || 'Unknown'}</td>
                        <td className="px-3 py-3"><StatusPill status={result.status} /></td>
                        <td className="px-3 py-3 text-slate-600">{result.changes_applied || 0}</td>
                        <td className="px-3 py-3 text-slate-500">{result.completed_at ? formatDateTime(result.completed_at) : 'Running'}</td>
                        <td className="px-3 py-3 text-slate-600">{result.error || result.message || 'No details'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function formatDateTime(value?: string) {
  if (!value) return 'Unknown';
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return value;
  }
}
