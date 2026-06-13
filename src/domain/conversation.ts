export interface Conversation {
  id?: string;
  chatId?: string;
  channel?: 'telegram' | 'whatsapp';
  role?: 'guest' | 'host';
  currentStep?: string;
  collectedData?: Record<string, unknown>;
  updatedAt?: Date;
}