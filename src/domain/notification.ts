export interface Notification {
  id?: string;
  leadId?: string;
  channel?: 'telegram' | 'whatsapp';
  recipientId?: string;
  message?: string;
  status?: 'sent' | 'failed' | 'pending';
  sentAt?: Date;
  createdAt?: Date;
}