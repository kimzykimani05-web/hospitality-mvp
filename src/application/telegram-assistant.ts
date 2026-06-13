import { logger } from './logger';

export interface TelegramAssistantInput {
  message: string;
  collectedData: Record<string, unknown>;
  inquiryDetected: boolean;
  missingField?: 'contact' | 'name';
}

export interface TelegramAssistant {
  reply(input: TelegramAssistantInput): Promise<string>;
}

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

export class OpenAiTelegramAssistant implements TelegramAssistant {
  async reply(input: TelegramAssistantInput): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      return this.fallback(input);
    }

    try {
      const response = await fetch(this.getChatCompletionsUrl(), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
          temperature: 0.3,
          messages: [
            {
              role: 'system',
              content: this.buildSystemPrompt()
            },
            {
              role: 'user',
              content: this.buildUserPrompt(input)
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error(`AI request failed with status ${response.status}`);
      }

      const data = (await response.json()) as OpenAiChatResponse;
      const content = data.choices?.[0]?.message?.content?.trim();
      return content || this.fallback(input);
    } catch (error) {
      logger.warn('AI assistant unavailable, using fallback response:', error);
      return this.fallback(input);
    }
  }

  private getChatCompletionsUrl(): string {
    const configuredUrl = process.env.OPENAI_CHAT_COMPLETIONS_URL?.trim();
    if (configuredUrl) return configuredUrl;

    const baseUrl = process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1';
    return `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  }

  private buildSystemPrompt(): string {
    const property = process.env.PROPERTY_NAME?.trim() || 'the property';
    return [
      `You are a concise hospitality assistant for ${property}.`,
      'Telegram is only the transport layer. Do not mention Telegram.',
      'Do not promise availability, prices, or confirmed bookings unless the host has provided that information.',
      'Keep replies short, warm, and useful for non-technical guests.',
      'When collecting missing lead details, ask for only one field at a time.'
    ].join(' ');
  }

  private buildUserPrompt(input: TelegramAssistantInput): string {
    const missing = input.missingField ? `Ask the guest for their ${input.missingField}.` : 'Answer the guest briefly.';
    return [
      missing,
      `Guest message: ${input.message}`,
      `Collected data: ${JSON.stringify(input.collectedData)}`,
      `Inquiry detected: ${input.inquiryDetected ? 'yes' : 'no'}`,
      'Return only the reply text.'
    ].join('\n');
  }

  private fallback(input: TelegramAssistantInput): string {
    if (input.missingField === 'contact') {
      return 'Thanks. What phone number or email should the host use to reply?';
    }

    if (input.missingField === 'name') {
      return 'Great. What name should the host use?';
    }

    if (input.inquiryDetected) {
      return 'Thanks, I have sent your inquiry to the host. They will reply soon.';
    }

    return 'Thanks for your message. The host will review it and reply soon.';
  }
}
