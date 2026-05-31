import { createClient, createServiceClient } from '@/lib/supabase/server'
import { sendSlackNotification } from '@/lib/integrations/slack'
import { safeDecrypt } from '@/lib/crypto'
import { getSubscription, getPlan, checkIntegrationAccess } from '@/lib/billing'
import { NextResponse } from 'next/server'
import type { SummaryPayload, ActionItemPayload } from '@/types'

/**
 * POST /api/integrations/slack/notify
 * Body: { meeting_id: string }
 *
 * Can be called:
 * - By the process route (service role) after a meeting is completed
 * - Manually by the user to re-send a notification
 */
export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization') ?? ''
  const isServiceCall = authHeader.replace('Bearer ', '') === process.env.SUPABASE_SERVICE_ROLE_KEY

  let userId: string
  let body: { meeting_id?: string }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid body.' }, { status: 400 })
  }

  const meetingId = body.meeting_id
  if (!meetingId) {
    return NextResponse.json({ error: 'meeting_id obrigatório.' }, { status: 400 })
  }

  if (isServiceCall) {
    const svc = await createServiceClient()
    const { data: m } = await svc.from('meetings').select('user_id').eq('id', meetingId).single()
    if (!m) return NextResponse.json({ error: 'Meeting not found.' }, { status: 404 })
    userId = m.user_id
  } else {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
    userId = user.id
  }

  const supabase = await createServiceClient()

  // ── Gate: Pro plan required ──────────────────────────────────────────────────
  const subscription = await getSubscription(supabase, userId)
  const planGate = checkIntegrationAccess(getPlan(subscription))
  if (!planGate.allowed) {
    return NextResponse.json({ skipped: true, reason: planGate.reason })
  }

  // ── Get Slack integration ───────────────────────────────────────────────────
  const { data: integration } = await supabase
    .from('integrations')
    .select('config')
    .eq('user_id', userId)
    .eq('provider', 'slack')
    .eq('is_active', true)
    .single()

  if (!integration) {
    return NextResponse.json({ skipped: true, reason: 'Slack não conectado.' })
  }

  const config = integration.config as { webhook_url?: string }
  const webhookUrl = safeDecrypt(config.webhook_url)
  if (!webhookUrl) {
    return NextResponse.json({ error: 'Webhook URL inválida.' }, { status: 500 })
  }

  // ── Fetch meeting + summary + action items ──────────────────────────────────
  const [{ data: meeting }, { data: summary }, { data: actionItems }] = await Promise.all([
    supabase.from('meetings').select('*').eq('id', meetingId).single(),
    supabase.from('summaries').select('*').eq('meeting_id', meetingId).single(),
    supabase.from('action_items').select('*').eq('meeting_id', meetingId).order('created_at'),
  ])

  if (!meeting || !summary) {
    return NextResponse.json({ error: 'Dados da reunião incompletos.' }, { status: 422 })
  }

  await sendSlackNotification(webhookUrl, {
    meetingTitle: meeting.title,
    meetingId,
    summary: summary as unknown as SummaryPayload,
    actionItems: (actionItems ?? []) as unknown as ActionItemPayload[],
  })

  return NextResponse.json({ success: true })
}
