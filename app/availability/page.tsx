'use client';

import { useEffect, useState } from 'react';
import { Button, EmptyState, Input, PageHeader } from '@/app/components/dashboard-components';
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

export default function AvailabilityPage() {
  const [status, setStatus] = useState<Status>('loading');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomId, setRoomId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    if (rooms.length === 1 && !roomId) setRoomId(rooms[0].id || '');
  }, [rooms, roomId]);

  const loadRooms = async () => {
    const response = await fetch('/api/rooms');
    if (!response.ok) {
      setStatus('error');
      return;
    }
    const data = (await response.json()) as Room[];
    setRooms(data.filter(room => room.isAvailable !== false && room.is_available !== false));
    setStatus('ready');
  };

  const saveRange = async (available: boolean) => {
    if (!roomId || !startDate || !endDate) {
      setMessage('Select a room and date range first');
      return;
    }

    const response = await fetch('/api/availability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId, startDate, endDate, available })
    });

    if (!response.ok) {
      setMessage('Availability could not be saved');
      return;
    }

    const room = rooms.find(item => item.id === roomId);
    setMessage(`${available ? 'Dates freed' : 'Dates blocked'} for ${room?.name || 'selected room'}`);
    addNotificationHistoryEvent({
      channel: 'telegram',
      title: available ? 'Availability opened' : 'Availability blocked',
      message: `${room?.name || 'Selected room'} · ${formatDate(startDate)} to ${formatDate(endDate)}`
    });
  };

  const setNextWeek = () => {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + 7);
    setStartDate(formatDate(start));
    setEndDate(formatDate(end));
  };

  const setThisWeekend = () => {
    const start = new Date();
    const daysUntilFriday = (5 - start.getDay() + 7) % 7;
    start.setDate(start.getDate() + daysUntilFriday);
    const end = new Date(start);
    end.setDate(end.getDate() + 2);
    setStartDate(formatDate(start));
    setEndDate(formatDate(end));
  };

  const activeRoom = rooms.find(room => room.id === roomId);

  return (
    <div>
      <PageHeader title="Availability" description="Block or free date ranges in two taps." />

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-3">
          <label className="text-sm">
            <span className="mb-1 block font-medium text-slate-700">Room</span>
            <select value={roomId} onChange={e => setRoomId(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">Select room</option>
              {rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
            </select>
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input type="date" label="Start date" value={startDate} onChange={e => setStartDate(e.target.value)} />
            <Input type="date" label="End date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={setNextWeek}>Next 7 nights</Button>
            <Button variant="secondary" onClick={setThisWeekend}>This weekend</Button>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="danger" onClick={() => saveRange(false)} disabled={!activeRoom || !startDate || !endDate}>Block dates</Button>
            <Button onClick={() => saveRange(true)} disabled={!activeRoom || !startDate || !endDate}>Free up dates</Button>
          </div>
        </div>
      </div>

      {message && <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-700">{message}</p>}

      {status === 'error' && <EmptyState title="Rooms could not load" description="Availability needs at least one active room." />}

      {status !== 'error' && rooms.length === 0 && <EmptyState title="No active rooms" description="Add a room before managing availability." />}

      {activeRoom && startDate && endDate && (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Selected range</p>
          <p className="mt-1 font-semibold text-slate-950">{activeRoom.name}</p>
          <p className="text-sm text-slate-600">{formatDate(startDate)} to {formatDate(endDate)}</p>
        </div>
      )}
    </div>
  );
}

function formatDate(value: Date | string) {
  const date = typeof value === 'string' ? new Date(value) : value;
  return date.toISOString().slice(0, 10);
}
