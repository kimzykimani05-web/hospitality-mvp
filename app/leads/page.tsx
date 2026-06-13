'use client';

import { useEffect, useState } from 'react';
import { Button, EmptyState, PageHeader, StatusPill } from '@/app/components/dashboard-components';
import { addNotificationHistoryEvent } from '@/app/components/notification-history';

interface Lead {
  id?: string;
  roomId?: string;
  checkIn?: string;
  checkOut?: string;
  guestName?: string;
  guestContact?: string;
  message?: string;
  status?: 'pending' | 'contacted' | 'confirmed' | 'rejected';
  createdAt?: string;
}

type Status = 'idle' | 'loading' | 'ready' | 'error';

const statuses = ['pending', 'contacted', 'confirmed', 'rejected'] as const;

export default function LeadsPage() {
  const [status, setStatus] = useState<Status>('loading');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<Lead>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadLeads();
  }, []);

  const loadLeads = async () => {
    setStatus('loading');
    const response = await fetch('/api/leads');
    if (!response.ok) {
      setStatus('error');
      return;
    }
    const data = (await response.json()) as Lead[];
    setLeads(data.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()));
    setStatus('ready');
  };

  const updateStatus = async (id: string, nextStatus: Lead['status']) => {
    const response = await fetch(`/api/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus })
    });

    if (!response.ok) {
      setMessage('Status could not be updated');
      return;
    }

    const updated = (await response.json()) as Lead;
    setLeads(leads.map(lead => lead.id === id ? updated : lead));
    setMessage(`Lead marked ${nextStatus}`);
    addNotificationHistoryEvent({ channel: 'telegram', title: 'Lead updated', message: `${updated.guestName || 'Guest'} is ${nextStatus}` });
  };

  const startEdit = (lead: Lead) => {
    setEditingId(lead.id || null);
    setDraft(lead);
  };

  const saveEdit = async (id: string) => {
    const response = await fetch(`/api/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft)
    });

    if (!response.ok) {
      setMessage('Lead could not be saved');
      return;
    }

    const updated = (await response.json()) as Lead;
    setLeads(leads.map(lead => lead.id === id ? updated : lead));
    setEditingId(null);
    setDraft({});
    setMessage('Lead saved');
    addNotificationHistoryEvent({ channel: 'telegram', title: 'Lead edited', message: updated.guestName || 'Guest details updated' });
  };

  const visibleLeads = leads.filter(lead => filter === 'all' || lead.status === filter);
  const pendingCount = leads.filter(lead => lead.status === 'pending').length;

  return (
    <div>
      <PageHeader title="Leads" description="Review inquiries, update details, and move guests forward." />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {['all', ...statuses].map(item => (
          <button key={item} onClick={() => setFilter(item)} className={`rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap ${filter === item ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-300'}`}>
            {item === 'all' ? 'All' : item}
          </button>
        ))}
      </div>

      {message && <p className="mb-3 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">{message}</p>}

      {status === 'error' && <EmptyState title="Leads could not load" description="Try again when the API is reachable." action={<Button onClick={loadLeads}>Retry</Button>} />}

      {status !== 'error' && visibleLeads.length === 0 && <EmptyState title="No leads in this view" description="New guest inquiries will appear here with partial or complete details." />}

      {status === 'ready' && visibleLeads.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-600">{pendingCount} pending inquiry{pendingCount === 1 ? '' : 's'} need attention</p>
              <button onClick={loadLeads} className="text-sm font-semibold text-blue-600">Refresh</button>
            </div>

            <div className="space-y-3">
              {visibleLeads.map(lead => {
                const isEditing = editingId === lead.id;
                return (
                  <article key={lead.id} className="rounded-xl border border-slate-200 p-3">
                    {isEditing ? (
                      <div className="space-y-3">
                        <input value={draft.guestName || ''} onChange={e => setDraft({ ...draft, guestName: e.target.value })} placeholder="Guest name" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                        <input value={draft.guestContact || ''} onChange={e => setDraft({ ...draft, guestContact: e.target.value })} placeholder="Contact" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                        <textarea value={draft.message || ''} onChange={e => setDraft({ ...draft, message: e.target.value })} placeholder="Message" className="min-h-24 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                        <div className="flex flex-wrap gap-2">
                          <Button onClick={() => saveEdit(lead.id!)}>Save</Button>
                          <Button variant="secondary" onClick={() => { setEditingId(null); setDraft({}); }}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h2 className="font-semibold text-slate-950">{lead.guestName || 'Anonymous guest'}</h2>
                            <p className="text-sm text-slate-500">{lead.guestContact || 'No contact provided'} · {lead.checkIn || 'Flexible'} to {lead.checkOut || 'Flexible'}</p>
                          </div>
                          <StatusPill status={lead.status || 'pending'} />
                        </div>
                        {lead.message && <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{lead.message}</p>}
                        <div className="mt-3 flex flex-wrap gap-2">
                          {statuses.map(item => (
                            <button key={item} onClick={() => updateStatus(lead.id!, item)} className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${lead.status === item ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                              {item}
                            </button>
                          ))}
                          <button onClick={() => startEdit(lead)} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">Edit details</button>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
