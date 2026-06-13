export interface NotificationHistoryEvent {
  id: string;
  title: string;
  message: string;
  channel: 'telegram';
  createdAt: string;
}

const STORAGE_KEY = 'host-dashboard-notification-history';

export function addNotificationHistoryEvent(event: Omit<NotificationHistoryEvent, 'id' | 'createdAt'>) {
  if (typeof window === 'undefined') return;

  const nextEvent: NotificationHistoryEvent = {
    ...event,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString()
  };

  const events = getNotificationHistoryEvents();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([nextEvent, ...events].slice(0, 50)));
}

export function getNotificationHistoryEvents(): NotificationHistoryEvent[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as NotificationHistoryEvent[]) : [];
  } catch {
    return [];
  }
}

export function clearNotificationHistoryEvents() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}
