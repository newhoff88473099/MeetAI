import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import type { Plan, PlanLimitResult } from '@/types'

// ─── Plan definitions ─────────────────────────────────────────────────────────

export const PLAN_LIMITS = {
  free: {
    meetings_per_month: 5,
    max_duration_minutes: 30,
    max_file_mb: 100,
    storage_days: 7,
    integrations: false,
    members: 1,
    label: 'Free',
    price_brl: 0,
  },
  pro: {
    meetings_per_month: null, // unlimited
    max_duration_minutes: 180,
    max_file_mb: 500,
    storage_days: 90,
    integrations: true,
    members: 1,
    label: 'Pro',
    price_brl: 89,
  },
  business: {
    meetings_per_month: null,
    max_duration_minutes: 180,
    max_file_mb: 500,
    storage_days: 365,
    integrations: true,
    members: 10,
    label: 'Business',
    price_brl: 159,
  },
} as const satisfies Record<Plan, object>

export type PlanLimits = (typeof PLAN_LIMITS)[Plan]

// ─── Subscription helpers ─────────────────────────────────────────────────────

type DB = Database

export async function getSubscription(
  supabase: SupabaseClient<DB>,
  userId: string
) {
  const { data } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .single()

  return data
}

export function getPlan(subscription: { plan: string } | null): Plan {
  const p = subscription?.plan
  if (p === 'pro' || p === 'business') return p
  return 'free'
}

export function getLimits(plan: Plan): PlanLimits {
  return PLAN_LIMITS[plan]
}

// ─── Feature gates ────────────────────────────────────────────────────────────

/** Returns start of the current calendar month in ISO string. */
export function startOfMonth(): string {
  const d = new Date()
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

/** Count meetings created this month for a user. */
export async function getMeetingsThisMonth(
  supabase: SupabaseClient<DB>,
  userId: string
): Promise<number> {
  const { count } = await supabase
    .from('meetings')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfMonth())

  return count ?? 0
}

/** Check if the user can create another meeting this month. */
export async function checkMeetingLimit(
  supabase: SupabaseClient<DB>,
  userId: string
): Promise<PlanLimitResult> {
  const subscription = await getSubscription(supabase, userId)
  const plan = getPlan(subscription)
  const limits = getLimits(plan)

  if (limits.meetings_per_month === null) return { allowed: true }

  const count = await getMeetingsThisMonth(supabase, userId)
  if (count >= limits.meetings_per_month) {
    return {
      allowed: false,
      reason: `Limite de ${limits.meetings_per_month} reuniões/mês no plano ${limits.label} atingido. Faça upgrade para continuar.`,
    }
  }

  return { allowed: true }
}

/** Check if audio file size is within plan limits. */
export function checkFileSizeLimit(plan: Plan, sizeBytes: number): PlanLimitResult {
  const maxBytes = getLimits(plan).max_file_mb * 1024 * 1024
  if (sizeBytes > maxBytes) {
    return {
      allowed: false,
      reason: `Arquivo excede o limite do plano ${PLAN_LIMITS[plan].label} (${PLAN_LIMITS[plan].max_file_mb} MB).`,
    }
  }
  return { allowed: true }
}

/** Check if the user's plan allows integrations (HubSpot, Slack). */
export function checkIntegrationAccess(plan: Plan): PlanLimitResult {
  if (!getLimits(plan).integrations) {
    return {
      allowed: false,
      reason: 'Integrações estão disponíveis nos planos Pro e Business. Faça upgrade para continuar.',
    }
  }
  return { allowed: true }
}

/** Check audio duration against plan limits (duration in seconds). */
export function checkDurationLimit(plan: Plan, durationSeconds: number): PlanLimitResult {
  const maxMinutes = getLimits(plan).max_duration_minutes
  const durationMinutes = Math.ceil(durationSeconds / 60)
  if (durationMinutes > maxMinutes) {
    return {
      allowed: false,
      reason: `Áudio de ${durationMinutes} min excede o limite de ${maxMinutes} min do plano ${PLAN_LIMITS[plan].label}.`,
    }
  }
  return { allowed: true }
}
