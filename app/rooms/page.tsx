'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Button, EmptyState, PageHeader, StatusPill } from '@/app/components/dashboard-components';
import { addNotificationHistoryEvent } from '@/app/components/notification-history';

interface Room {
  id?: string;
  name?: string;
  description?: string;
  maxGuests?: number;
  isAvailable?: boolean;
  is_available?: boolean;
}

type Status = 'idle' | 'loading' | 'ready' | 'error';

export default function RoomsPage() {
  const [status, setStatus] = useState<Status>('loading');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<Room>>({});
  const [message, setMessage] = useState('');
  const [newRoom, setNewRoom] = useState({ name: '', description: '', maxGuests: 1 });

  useEffect(() => {
    loadRooms();
  }, []);

  const loadRooms = async () => {
    setStatus('loading');
    const response = await fetch('/api/rooms');
    if (!response.ok) {
      setStatus('error');
      return;
    }
    const data = (await response.json()) as Room[];
    setRooms(data);
    setStatus('ready');
  };

  const submitNewRoom = async (event: FormEvent) => {
    event.preventDefault();
    if (!newRoom.name.trim()) return;

    const response = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRoom)
    });

    if (!response.ok) {
      setMessage('Room could not be added');
      return;
    }

    const created = (await response.json()) as Room;
    setRooms([created, ...rooms]);
    setNewRoom({ name: '', description: '', maxGuests: 1 });
    setMessage('Room added');
    addNotificationHistoryEvent({ channel: 'telegram', title: 'Room added', message: created.name || 'Untitled room' });
  };

  const startEdit = (room: Room) => {
    setEditingId(room.id || null);
    setDraft({ ...room });
  };

  const saveRoom = async (room: Room) => {
    if (!room.id) return;

    const response = await fetch(`/api/rooms/${room.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: draft.name,
        description: draft.description,
        maxGuests: draft.maxGuests
      })
    });

    if (!response.ok) {
      setMessage('Room could not be saved');
      return;
    }

    const updated = (await response.json()) as Room;
    setRooms(rooms.map(item => item.id === room.id ? updated : item));
    setEditingId(null);
    setDraft({});
    setMessage('Room saved');
    addNotificationHistoryEvent({ channel: 'telegram', title: 'Room updated', message: updated.name || 'Untitled room' });
  };

  const archiveRoom = async (room: Room) => {
    if (!room.id || !confirm(`Archive ${room.name}?`)) return;

    const response = await fetch(`/api/rooms/${room.id}`, { method: 'DELETE' });
    if (!response.ok) {
      setMessage('Room could not be archived');
      return;
    }

    setRooms(rooms.filter(item => item.id !== room.id));
    setMessage('Room archived');
    addNotificationHistoryEvent({ channel: 'telegram', title: 'Room archived', message: room.name || 'Untitled room' });
  };

  const activeRooms = rooms.filter(room => room.isAvailable !== false && room.is_available !== false).length;

  return (
    <div>
      <PageHeader title="Rooms" description="Manage room names, capacity, and archive status." />

      <form onSubmit={submitNewRoom} className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-3">
          <input value={newRoom.name} onChange={e => setNewRoom({ ...newRoom, name: e.target.value })} placeholder="Room name" required className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <input value={newRoom.description} onChange={e => setNewRoom({ ...newRoom, description: e.target.value })} placeholder="Description" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <input type="number" min={1} value={newRoom.maxGuests} onChange={e => setNewRoom({ ...newRoom, maxGuests: Number(e.target.value) })} placeholder="Max guests" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <Button type="submit">Add room</Button>
        </div>
      </form>

      {message && <p className="mb-3 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">{message}</p>}

      {status === 'error' && <EmptyState title="Rooms could not load" description="Try again when the API is reachable." action={<Button onClick={loadRooms}>Retry</Button>} />}

      {status !== 'error' && rooms.length === 0 && <EmptyState title="No rooms yet" description="Add your first room so guests can inquire about it." />}

      {status === 'ready' && rooms.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-3 font-semibold">Room</th>
                  <th className="px-3 py-3 font-semibold">Guests</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rooms.map(room => {
                  const isEditing = editingId === room.id;
                  const isAvailable = room.isAvailable !== false && room.is_available !== false;

                  return (
                    <tr key={room.id} className="align-top">
                      <td className="px-3 py-3">
                        {isEditing ? (
                          <div className="space-y-2">
                            <input value={draft.name || ''} onChange={e => setDraft({ ...draft, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                            <input value={draft.description || ''} onChange={e => setDraft({ ...draft, description: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold text-slate-950">{room.name || 'Untitled room'}</p>
                            {room.description && <p className="mt-1 text-slate-500">{room.description}</p>}
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {isEditing ? (
                          <input type="number" min={1} value={draft.maxGuests || 1} onChange={e => setDraft({ ...draft, maxGuests: Number(e.target.value) })} className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                        ) : (
                          <span className="text-slate-700">{room.maxGuests || 1}</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={isAvailable ? 'available' : 'archived'} />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-2">
                          {isEditing ? (
                            <>
                              <Button onClick={() => saveRoom(room)}>Save</Button>
                              <Button variant="secondary" onClick={() => { setEditingId(null); setDraft({}); }}>Cancel</Button>
                            </>
                          ) : (
                            <>
                              <Button variant="secondary" onClick={() => startEdit(room)}>Edit</Button>
                              <Button variant="danger" onClick={() => archiveRoom(room)}>Archive</Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
            {activeRooms} active room{activeRooms === 1 ? '' : 's'} · {rooms.length - activeRooms} archived
          </div>
        </div>
      )}
    </div>
  );
}
