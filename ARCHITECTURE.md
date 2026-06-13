# Architecture

## Clean Architecture Layers

```
domain/          - Entities (Property, Room, Availability, Lead, Conversation, Notification)
application/     - Utilities (Result, logger, date-helpers)
interfaces/      - Repository and provider interfaces
infrastructure/  - Supabase repositories, Telegram provider
app/             - Next.js API routes
```

## Channel Abstraction

All communication channels implement `NotificationProvider`. Current: Telegram. Future: WhatsApp.

```typescript
// To add WhatsApp, create:
class WhatsAppNotificationProvider implements NotificationProvider { ... }

// Then instantiate via:
const provider = channel === 'whatsapp' 
  ? new WhatsAppNotificationProvider(config) 
  : new TelegramNotificationProvider(config);
```

## Database

Supabase PostgreSQL with simple schema. All non-critical fields nullable. RLS policies provide owner-based access.