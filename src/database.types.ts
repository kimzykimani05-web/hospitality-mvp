export interface Database {
  public: {
    Tables: {
      properties: {
        Row: {
          id: string;
          name: string | null;
          description: string | null;
          address: string | null;
          host_chat_id: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          name?: string | null;
          description?: string | null;
          address?: string | null;
          host_chat_id?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
      rooms: {
        Row: {
          id: string;
          property_id: string | null;
          name: string | null;
          description: string | null;
          max_guests: number | null;
          base_price: number | null;
          is_available: boolean | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          property_id?: string | null;
          name?: string | null;
          description?: string | null;
          max_guests?: number | null;
          base_price?: number | null;
          is_available?: boolean | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
      availability: {
        Row: {
          id: string;
          room_id: string | null;
          date: string | null;
          is_available: boolean | null;
          price: number | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          room_id?: string | null;
          date?: string | null;
          is_available?: boolean | null;
          price?: number | null;
          created_at?: string | null;
        };
      };
      leads: {
        Row: {
          id: string;
          room_id: string | null;
          check_in: string | null;
          check_out: string | null;
          guest_name: string | null;
          guest_contact: string | null;
          message: string | null;
          status: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          room_id?: string | null;
          check_in?: string | null;
          check_out?: string | null;
          guest_name?: string | null;
          guest_contact?: string | null;
          message?: string | null;
          status?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
      conversations: {
        Row: {
          id: string;
          chat_id: string | null;
          channel: string | null;
          role: string | null;
          current_step: string | null;
          collected_data: Record<string, unknown> | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          chat_id?: string | null;
          channel?: string | null;
          role?: string | null;
          current_step?: string | null;
          collected_data?: Record<string, unknown> | null;
          updated_at?: string | null;
        };
      };
      notifications: {
        Row: {
          id: string;
          lead_id: string | null;
          channel: string | null;
          recipient_id: string | null;
          message: string | null;
          status: string | null;
          sent_at: string | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          lead_id?: string | null;
          channel?: string | null;
          recipient_id?: string | null;
          message?: string | null;
          status?: string | null;
          sent_at?: string | null;
          created_at?: string | null;
        };
      };
    };
  };
}