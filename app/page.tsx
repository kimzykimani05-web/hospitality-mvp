'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, EmptyState, LinkButton, PageHeader, StatCard } from '@/app/components/dashboard-components';

interface Room {
  id?: string;
  name?: string;
  description?: string;
  maxGuests?: number;
  isAvailable?: boolean;
  is_available?: boolean;
}

interface Lead {
  id?: string;
  guestName?: string;
  guestContact?: string;
  checkIn?: string;
  checkOut?: string;
  status?: string;
  createdAt?: string;
}

type Status = 'idle' | 'loading' | 'ready' | 'error';

export default function OverviewPage() {
  const [status, setStatus] = useState<Status>('loading');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);

  useEffect(() => {
    Promise.all([fetch('/api/rooms'), fetch('/api/leads')])
      .then(async ([roomsResponse, leadsResponse]) => {
        if (!roomsResponse.ok || !leadsResponse.ok) throw new Error('Unable to load dashboard data');
        return Promise.all([roomsResponse.json(), leadsResponse.json()]);
      })
      .then(([roomData, leadData]) => {
        setRooms(roomData);
        setLeads(leadData);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const pendingLeads = leads.filter(lead => lead.status === 'pending').length;
  const availableRooms = rooms.filter(room => room.isAvailable !== false && room.is_available !== false).length;
  const archivedRooms = rooms.filter(room => room.isAvailable === false || room.is_available === false).length;
  const recentLeads = [...leads].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()).slice(0, 4);

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Today's host commands at a glance."
        action={<LinkButton href="/leads">View inquiries</LinkButton>}
      />

      {status === 'error' && <EmptyState title="Dashboard could not load" description="Check that the API is reachable and try again." action={<Button onClick={() => window.location.reload()}>Retry</Button>} />}

      {status !== 'error' && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Pending inquiries" value={pendingLeads} detail="Need host attention" />
            <StatCard label="Available rooms" value={availableRooms} detail={`${rooms.length - archivedRooms} active rooms`} />
            <StatCard label="Archived rooms" value={archivedRooms} detail="Hidden from guests" />
          </div>

          <section className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-950">Recent inquiries</h2>
                <Link href="/leads" className="text-sm font-semibold text-blue-600">Open all</Link>
              </div>

              {recentLeads.length === 0 ? (
                <EmptyState title="No inquiries yet" description="New Telegram inquiries will appear here as soon as guests message the bot." action={<LinkButton href="/notifications">Notification history</LinkButton>} />
              ) : (
                <div className="space-y-3">
                  {recentLeads.map(lead => (
                    <article key={lead.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-950">{lead.guestName || 'Anonymous guest'}</p>
                          <p className="text-sm text-slate-500">{lead.checkIn || 'Flexible dates'} to {lead.checkOut || 'Flexible dates'}</p>
                        </div>
                        <span className="rounded-full bg-yellow-100 px-2 py-1 text-xs font-semibold text-yellow-800 capitalize">{lead.status || 'pending'}</span>
                      </div>
                      {lead.guestContact && <p className="mt-2 text-sm text-slate-600">{lead.guestContact}</p>}
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-base font-bold text-slate-950">Quick actions</h2>
              <div className="mt-4 grid gap-3">
                <Link href="/leads" className="rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-700">Review and update leads</Link>
                <Link href="/availability" className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700">Block or free dates</Link>
                <Link href="/rooms" className="rounded-xl bg-slate-100 p-3 text-sm font-semibold text-slate-700">Edit room details</Link>
                <Link href="/notifications" className="rounded-xl bg-purple-50 p-3 text-sm font-semibold text-purple-700">Open notification history</Link>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
