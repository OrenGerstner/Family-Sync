// Auto-generated from the live Supabase schema via
// `mcp__supabase__generate_typescript_types`. Regenerate after any migration
// (see supabase/migrations) rather than hand-editing this file.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_events: {
        Row: {
          activity_type: string
          assigned_profile_ids: string[]
          created_at: string
          created_by_profile_id: string
          deleted_at: string | null
          description: string | null
          end_time: string
          google_event_id: string | null
          household_id: string
          id: string
          last_sync_error: string | null
          location: string | null
          secondary_calendar_id: string | null
          secondary_google_event_id: string | null
          secondary_last_sync_error: string | null
          secondary_sync_status: string | null
          source: string
          start_time: string
          sync_status: string
          target_calendar_id: string | null
          timezone: string
          title: string
          updated_at: string
        }
        Insert: {
          activity_type: string
          assigned_profile_ids?: string[]
          created_at?: string
          created_by_profile_id: string
          deleted_at?: string | null
          description?: string | null
          end_time: string
          google_event_id?: string | null
          household_id: string
          id?: string
          last_sync_error?: string | null
          location?: string | null
          secondary_calendar_id?: string | null
          secondary_google_event_id?: string | null
          secondary_last_sync_error?: string | null
          secondary_sync_status?: string | null
          source: string
          start_time: string
          sync_status?: string
          target_calendar_id?: string | null
          timezone?: string
          title: string
          updated_at?: string
        }
        Update: {
          activity_type?: string
          assigned_profile_ids?: string[]
          created_at?: string
          created_by_profile_id?: string
          deleted_at?: string | null
          description?: string | null
          end_time?: string
          google_event_id?: string | null
          household_id?: string
          id?: string
          last_sync_error?: string | null
          location?: string | null
          secondary_calendar_id?: string | null
          secondary_google_event_id?: string | null
          secondary_last_sync_error?: string | null
          secondary_sync_status?: string | null
          source?: string
          start_time?: string
          sync_status?: string
          target_calendar_id?: string | null
          timezone?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_events_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_events_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_events_secondary_calendar_id_fkey"
            columns: ["secondary_calendar_id"]
            isOneToOne: false
            referencedRelation: "calendars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_events_target_calendar_id_fkey"
            columns: ["target_calendar_id"]
            isOneToOne: false
            referencedRelation: "calendars"
            referencedColumns: ["id"]
          },
        ]
      }
      calendars: {
        Row: {
          calendar_type: string
          can_read: boolean
          can_write: boolean
          color: string
          created_at: string
          display_name: string
          google_calendar_id: string | null
          household_id: string
          id: string
          is_enabled: boolean
          profile_id: string | null
          updated_at: string
        }
        Insert: {
          calendar_type: string
          can_read?: boolean
          can_write?: boolean
          color?: string
          created_at?: string
          display_name: string
          google_calendar_id?: string | null
          household_id: string
          id?: string
          is_enabled?: boolean
          profile_id?: string | null
          updated_at?: string
        }
        Update: {
          calendar_type?: string
          can_read?: boolean
          can_write?: boolean
          color?: string
          created_at?: string
          display_name?: string
          google_calendar_id?: string | null
          household_id?: string
          id?: string
          is_enabled?: boolean
          profile_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendars_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendars_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events_cache: {
        Row: {
          calendar_id: string
          created_at: string
          description: string | null
          end_time: string
          google_event_id: string
          household_id: string
          id: string
          is_all_day: boolean
          location: string | null
          profile_id: string | null
          source_updated_at: string | null
          start_time: string
          status: string
          timezone: string
          title: string
          updated_at: string
        }
        Insert: {
          calendar_id: string
          created_at?: string
          description?: string | null
          end_time: string
          google_event_id: string
          household_id: string
          id?: string
          is_all_day?: boolean
          location?: string | null
          profile_id?: string | null
          source_updated_at?: string | null
          start_time: string
          status?: string
          timezone?: string
          title: string
          updated_at?: string
        }
        Update: {
          calendar_id?: string
          created_at?: string
          description?: string | null
          end_time?: string
          google_event_id?: string
          household_id?: string
          id?: string
          is_all_day?: boolean
          location?: string | null
          profile_id?: string | null
          source_updated_at?: string | null
          start_time?: string
          status?: string
          timezone?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_cache_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "calendars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_cache_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_cache_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      grocery_items: {
        Row: {
          added_by_profile_id: string
          category: string | null
          checked_at: string | null
          checked_by_profile_id: string | null
          created_at: string
          deleted_at: string | null
          household_id: string
          id: string
          item_name: string
          notes: string | null
          quantity: string | null
          status: string
          updated_at: string
        }
        Insert: {
          added_by_profile_id: string
          category?: string | null
          checked_at?: string | null
          checked_by_profile_id?: string | null
          created_at?: string
          deleted_at?: string | null
          household_id: string
          id?: string
          item_name: string
          notes?: string | null
          quantity?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          added_by_profile_id?: string
          category?: string | null
          checked_at?: string | null
          checked_by_profile_id?: string | null
          created_at?: string
          deleted_at?: string | null
          household_id?: string
          id?: string
          item_name?: string
          notes?: string | null
          quantity?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grocery_items_added_by_profile_id_fkey"
            columns: ["added_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grocery_items_checked_by_profile_id_fkey"
            columns: ["checked_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grocery_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      hidden_calendar_events: {
        Row: {
          calendar_id: string
          google_event_id: string | null
          hidden_at: string
          hidden_by_profile_id: string
          household_id: string
          id: string
          match_type: string
          title: string | null
        }
        Insert: {
          calendar_id: string
          google_event_id?: string | null
          hidden_at?: string
          hidden_by_profile_id: string
          household_id: string
          id?: string
          match_type: string
          title?: string | null
        }
        Update: {
          calendar_id?: string
          google_event_id?: string | null
          hidden_at?: string
          hidden_by_profile_id?: string
          household_id?: string
          id?: string
          match_type?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hidden_calendar_events_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "calendars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hidden_calendar_events_hidden_by_profile_id_fkey"
            columns: ["hidden_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hidden_calendar_events_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      household_invites: {
        Row: {
          created_at: string
          email: string
          household_id: string
          profile_id: string
          role: string
        }
        Insert: {
          created_at?: string
          email: string
          household_id: string
          profile_id: string
          role: string
        }
        Update: {
          created_at?: string
          email?: string
          household_id?: string
          profile_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_invites_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "household_invites_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          admin_pin_hash: string | null
          created_at: string
          id: string
          kiosk_pin_hash: string | null
          kiosk_write_protection: string
          last_sync_attempt_at: string | null
          last_sync_error: string | null
          last_sync_status: string | null
          last_synced_at: string | null
          name: string
          timezone: string
          updated_at: string
        }
        Insert: {
          admin_pin_hash?: string | null
          created_at?: string
          id?: string
          kiosk_pin_hash?: string | null
          kiosk_write_protection?: string
          last_sync_attempt_at?: string | null
          last_sync_error?: string | null
          last_sync_status?: string | null
          last_synced_at?: string | null
          name: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          admin_pin_hash?: string | null
          created_at?: string
          id?: string
          kiosk_pin_hash?: string | null
          kiosk_write_protection?: string
          last_sync_attempt_at?: string | null
          last_sync_error?: string | null
          last_sync_status?: string | null
          last_synced_at?: string | null
          name?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      offline_mutation_log: {
        Row: {
          created_at: string
          error_message: string | null
          household_id: string
          id: string
          mutation_type: string
          payload: Json
          processed_at: string | null
          profile_id: string | null
          status: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          household_id: string
          id?: string
          mutation_type: string
          payload: Json
          processed_at?: string | null
          profile_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          household_id?: string
          id?: string
          mutation_type?: string
          payload?: Json
          processed_at?: string | null
          profile_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "offline_mutation_log_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offline_mutation_log_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_task_logs: {
        Row: {
          created_at: string
          household_date: string
          household_id: string
          id: string
          note: string | null
          performed_at: string
          performed_by_profile_id: string
          pet_task_id: string
          task_frequency: string
          undone_at: string | null
          undone_by_profile_id: string | null
        }
        Insert: {
          created_at?: string
          household_date: string
          household_id: string
          id?: string
          note?: string | null
          performed_at?: string
          performed_by_profile_id: string
          pet_task_id: string
          // Optional here (unlike the DB's NOT NULL column) because the
          // pet_task_logs_set_frequency trigger fills it in from pet_tasks
          // when omitted -- see supabase/migrations/0001_initial_schema.sql.
          task_frequency?: string
          undone_at?: string | null
          undone_by_profile_id?: string | null
        }
        Update: {
          created_at?: string
          household_date?: string
          household_id?: string
          id?: string
          note?: string | null
          performed_at?: string
          performed_by_profile_id?: string
          pet_task_id?: string
          task_frequency?: string
          undone_at?: string | null
          undone_by_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_task_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_task_logs_performed_by_profile_id_fkey"
            columns: ["performed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_task_logs_pet_task_id_fkey"
            columns: ["pet_task_id"]
            isOneToOne: false
            referencedRelation: "pet_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_task_logs_undone_by_profile_id_fkey"
            columns: ["undone_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_tasks: {
        Row: {
          created_at: string
          frequency: string
          household_id: string
          id: string
          is_active: boolean
          name: string
          pet_profile_id: string
          reset_time: string
          task_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          frequency: string
          household_id: string
          id?: string
          is_active?: boolean
          name: string
          pet_profile_id: string
          reset_time?: string
          task_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          frequency?: string
          household_id?: string
          id?: string
          is_active?: boolean
          name?: string
          pet_profile_id?: string
          reset_time?: string
          task_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_tasks_pet_profile_id_fkey"
            columns: ["pet_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_emoji: string | null
          avatar_fallback_type: string
          avatar_url: string | null
          can_log_pet_care: boolean
          color: string
          created_at: string
          display_name: string
          household_id: string
          id: string
          initials: string | null
          is_active: boolean
          is_admin: boolean
          profile_type: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          avatar_emoji?: string | null
          avatar_fallback_type?: string
          avatar_url?: string | null
          can_log_pet_care?: boolean
          color?: string
          created_at?: string
          display_name: string
          household_id: string
          id?: string
          initials?: string | null
          is_active?: boolean
          is_admin?: boolean
          profile_type: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          avatar_emoji?: string | null
          avatar_fallback_type?: string
          avatar_url?: string | null
          can_log_pet_care?: boolean
          color?: string
          created_at?: string
          display_name?: string
          household_id?: string
          id?: string
          initials?: string | null
          is_active?: boolean
          is_admin?: boolean
          profile_type?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      project_tasks: {
        Row: {
          assigned_to_profile_id: string | null
          calendar_visibility: string
          completed_at: string | null
          completed_by_profile_id: string | null
          created_at: string
          created_by_profile_id: string
          deleted_at: string | null
          description: string | null
          due_date: string | null
          household_id: string
          id: string
          linked_app_event_id: string | null
          linked_google_event_id: string | null
          project_id: string
          scheduled_end: string | null
          scheduled_start: string | null
          status: string
          target_calendar_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to_profile_id?: string | null
          calendar_visibility?: string
          completed_at?: string | null
          completed_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id: string
          deleted_at?: string | null
          description?: string | null
          due_date?: string | null
          household_id: string
          id?: string
          linked_app_event_id?: string | null
          linked_google_event_id?: string | null
          project_id: string
          scheduled_end?: string | null
          scheduled_start?: string | null
          status?: string
          target_calendar_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to_profile_id?: string | null
          calendar_visibility?: string
          completed_at?: string | null
          completed_by_profile_id?: string | null
          created_at?: string
          created_by_profile_id?: string
          deleted_at?: string | null
          description?: string | null
          due_date?: string | null
          household_id?: string
          id?: string
          linked_app_event_id?: string | null
          linked_google_event_id?: string | null
          project_id?: string
          scheduled_end?: string | null
          scheduled_start?: string | null
          status?: string
          target_calendar_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_tasks_assigned_to_profile_id_fkey"
            columns: ["assigned_to_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_completed_by_profile_id_fkey"
            columns: ["completed_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_linked_app_event_id_fkey"
            columns: ["linked_app_event_id"]
            isOneToOne: false
            referencedRelation: "app_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_tasks_target_calendar_id_fkey"
            columns: ["target_calendar_id"]
            isOneToOne: false
            referencedRelation: "calendars"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by_profile_id: string
          description: string | null
          household_id: string
          id: string
          name: string
          owner_profile_id: string | null
          start_date: string | null
          status: string
          target_date: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by_profile_id: string
          description?: string | null
          household_id: string
          id?: string
          name: string
          owner_profile_id?: string | null
          start_date?: string | null
          status?: string
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by_profile_id?: string
          description?: string | null
          household_id?: string
          id?: string
          name?: string
          owner_profile_id?: string | null
          start_date?: string | null
          status?: string
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          created_at: string
          household_id: string
          profile_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          household_id: string
          profile_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          household_id?: string
          profile_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_profiles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_household_admin: { Args: { hh_id: string }; Returns: boolean }
      is_household_kiosk: { Args: { hh_id: string }; Returns: boolean }
      is_household_member: { Args: { hh_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
