export type { Database, Json } from './database'

export interface MeetingParticipant {
  name: string
  email?: string
}

export interface TranscriptSegment {
  speaker: string
  start: number
  end: number
  text: string
}

export interface SummaryTopic {
  title: string
  summary: string
}

export interface ActionItemPayload {
  description: string
  assignee?: string | null
  due_date?: string | null
  priority: 'low' | 'medium' | 'high'
}

export interface SummaryPayload {
  overview: string
  key_decisions: string[]
  topics: SummaryTopic[]
  next_steps?: string
  sentiment: 'positive' | 'neutral' | 'negative'
}

export interface PlanLimitResult {
  allowed: boolean
  reason?: string
}

export type Plan = 'free' | 'pro' | 'business'
export type MeetingStatus = 'pending' | 'processing' | 'completed' | 'failed'
export type JobStatus = 'queued' | 'running' | 'done' | 'failed'
export type IntegrationProvider = 'hubspot' | 'slack' | 'salesforce'
