'use client';

import { useEffect, useState } from 'react';
import { Button, EmptyState, PageHeader, StatusPill } from '@/app/components/dashboard-components';
import { clearNotificationHistoryEvents, getNotificationHistoryEvents, type NotificationHistoryEvent } from '@/app/components/notification-history';

export default function NotificationsPage() {
  const [events, setEvents] = useState<NotificationHistoryEvent[]>([]);

  useEffect(() => {
    setEvents(getNotificationHistoryEvents());
  }, []);

  const refresh = () => setEvents(getNotificationHistoryEvents());
  const clear = () => {
    clearNotificationHistoryEvents();
    setEvents([]);
  };

  return (
    <div>
      <PageHeader
        title="Notification history"
        description="Recent host dashboard actions recorded on this device."
        action={<Button variant="secondary" onClick={refresh}>Refresh</Button>}
      />

      {events.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="Lead updates, room changes, and availability edits will appear here for quick review."
          action={<Button variant="secondary" onClick={clear}>Clear history</Button>}
        />
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm text-slate-500">{events.length} recent event{events.length === 1 ? '' : 's'}</p>
            <Button variant="secondary" onClick={clear}>Clear</Button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-3 font-semibold">Action</th>
                    <th className="px-3 py-3 font-semibold">Channel</th>
                    <th className="px-3 py-3 font-semibold">Details</th>
                    <th className="px-3 py-3 font-semibold">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map(event => (
                    <tr key={event.id}>
                      <td className="px-3 py-3 font-semibold text-slate-950">{event.title}</td>
                      <td className="px-3 py-3"><StatusPill status={event.channel} /></td>
                      <td className="px-3 py-3 text-slate-600">{event.message}</td>
                      <td className="px-3 py-3 text-slate-500">{formatTime(event.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function formatTime(value: string) {
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  } catch {
    return value;
  }
}
