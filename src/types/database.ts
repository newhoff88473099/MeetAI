export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          company: string | null
          timezone: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          company?: string | null
          timezone?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          avatar_url?: string | null
          company?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          plan: 'free' | 'pro' | 'business'
          status: 'active' | 'canceled' | 'past_due' | 'trialing'
          current_period_end: string | null
          cancel_at_period_end: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          plan?: 'free' | 'pro' | 'business'
          status?: 'active' | 'canceled' | 'past_due' | 'trialing'
          current_period_end?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          plan?: 'free' | 'pro' | 'business'
          status?: 'active' | 'canceled' | 'past_due' | 'trialing'
          current_period_end?: string | null
          cancel_at_period_end?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      meetings: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          audio_path: string | null
          audio_duration_seconds: number | null
          audio_size_bytes: number | null
          language: string
          status: 'pending' | 'processing' | 'completed' | 'failed'
          error_message: string | null
          participants: Json
          recorded_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title?: string
          description?: string | null
          audio_path?: string | null
          audio_duration_seconds?: number | null
          audio_size_bytes?: number | null
          language?: string
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          participants?: Json
          recorded_at?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          description?: string | null
          audio_path?: string | null
          audio_duration_seconds?: number | null
          audio_size_bytes?: number | null
          language?: string
          status?: 'pending' | 'processing' | 'completed' | 'failed'
          error_message?: string | null
          participants?: Json
          updated_at?: string
        }
        Relationships: []
      }
      transcripts: {
        Row: {
          id: string
          meeting_id: string
          full_text: string
          segments: Json
          word_count: number | null
          provider: 'whisper' | 'assemblyai'
          created_at: string
        }
        Insert: {
          id?: string
          meeting_id: string
          full_text: string
          segments?: Json
          word_count?: number | null
          provider?: 'whisper' | 'assemblyai'
          created_at?: string
        }
        Update: {
          full_text?: string
          segments?: Json
          word_count?: number | null
          provider?: 'whisper' | 'assemblyai'
        }
        Relationships: []
      }
      summaries: {
        Row: {
          id: string
          meeting_id: string
          overview: string
          key_decisions: Json
          topics: Json
          next_steps: string | null
          sentiment: 'positive' | 'neutral' | 'negative' | null
          created_at: string
        }
        Insert: {
          id?: string
          meeting_id: string
          overview: string
          key_decisions?: Json
          topics?: Json
          next_steps?: string | null
          sentiment?: 'positive' | 'neutral' | 'negative' | null
          created_at?: string
        }
        Update: {
          overview?: string
          key_decisions?: Json
          topics?: Json
          next_steps?: string | null
          sentiment?: 'positive' | 'neutral' | 'negative' | null
        }
        Relationships: []
      }
      action_items: {
        Row: {
          id: string
          meeting_id: string
          description: string
          assignee: string | null
          due_date: string | null
          priority: 'low' | 'medium' | 'high'
          status: 'open' | 'done' | 'canceled'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          meeting_id: string
          description: string
          assignee?: string | null
          due_date?: string | null
          priority?: 'low' | 'medium' | 'high'
          status?: 'open' | 'done' | 'canceled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          description?: string
          assignee?: string | null
          due_date?: string | null
          priority?: 'low' | 'medium' | 'high'
          status?: 'open' | 'done' | 'canceled'
          updated_at?: string
        }
        Relationships: []
      }
      integrations: {
        Row: {
          id: string
          user_id: string
          provider: 'hubspot' | 'slack' | 'salesforce'
          access_token: string | null
          refresh_token: string | null
          expires_at: string | null
          config: Json
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          provider: 'hubspot' | 'slack' | 'salesforce'
          access_token?: string | null
          refresh_token?: string | null
          expires_at?: string | null
          config?: Json
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          refresh_token?: string | null
          expires_at?: string | null
          config?: Json
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      jobs: {
        Row: {
          id: string
          meeting_id: string
          type: string
          status: 'queued' | 'running' | 'done' | 'failed'
          attempts: number
          max_attempts: number
          payload: Json
          error: string | null
          started_at: string | null
          completed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          meeting_id: string
          type?: string
          status?: 'queued' | 'running' | 'done' | 'failed'
          attempts?: number
          max_attempts?: number
          payload?: Json
          error?: string | null
          started_at?: string | null
          completed_at?: string | null
          created_at?: string
        }
        Update: {
          status?: 'queued' | 'running' | 'done' | 'failed'
          attempts?: number
          payload?: Json
          error?: string | null
          started_at?: string | null
          completed_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
