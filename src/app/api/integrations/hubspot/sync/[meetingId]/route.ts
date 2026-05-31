import { createClient, createServiceClient } from '@/lib/supabase/server'
import {
  HubSpotClient,
  formatMeetingNote,
  refreshAccessToken,
} from '@/lib/integrations/hubspot'
import { encrypt, safeDecrypt } from '@/lib/crypto'
import { getSubscription, getPlan, checkIntegrationAccess } from '@/lib/billing'
import { NextResponse } from 'next/server'
import type { SummaryPayload, ActionItemPayload } from '@/types'

interface RouteParams {
  params: Promise<{ meetingId: string }>
}

export async function POST(request: Request, { params }: RouteParams) {
  // Accepts both user-authed and service-role calls
  const authHeader = request.headers.get('authorization') ?? ''
  const isServiceCall = authHeader.replace('Bearer ', '') === process.env.SUPABASE_SERVICE_ROLE_KEY

  const { meetingId } = await params

  let userId: string

  if (isServiceCall) {
    // Service call: get userId from meeting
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

  // ── Get integration ─────────────────────────────────────────────────────────
  const { data: integration } = await supabase
    .from('integrations')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'hubspot')
    .eq('is_active', true)
    .single()

  if (!integration) {
    return NextResponse.json({ skipped: true, reason: 'HubSpot não conectado.' })
  }

  let accessToken = safeDecrypt(integration.access_token)
  if (!accessToken) {
    return NextResponse.json({ error: 'Token de acesso inválido.' }, { status: 500 })
  }

  // Auto-refresh token if expired (with 5-min buffer)
  const expiresAt = integration.expires_at ? new Date(integration.expires_at) : null
  if (expiresAt && expiresAt.getTime() < Date.now() + 5 * 60 * 1000) {
    const refreshToken = safeDecrypt(integration.refresh_token)
    if (!refreshToken) {
      return NextResponse.json({ error: 'Refresh token inválido.' }, { status: 500 })
    }
    try {
      const newTokens = await refreshAccessToken(refreshToken)
      accessToken = newTokens.access_token
      await supabase.from('integrations').update({
        access_token: encrypt(newTokens.access_token),
        refresh_token: encrypt(newTokens.refresh_token),
        expires_at: new Date(Date.now() + newTokens.expires_in * 1000).toISOString(),
      }).eq('id', integration.id)
    } catch (err) {
      console.error('[hubspot/sync] Token refresh failed:', err)
      return NextResponse.json({ error: 'Falha ao renovar token HubSpot.' }, { status: 500 })
    }
  }

  // ── Fetch meeting data ──────────────────────────────────────────────────────
  const [{ data: meeting }, { data: summary }, { data: actionItems }] = await Promise.all([
    supabase.from('meetings').select('*').eq('id', meetingId).single(),
    supabase.from('summaries').select('*').eq('meeting_id', meetingId).single(),
    supabase.from('action_items').select('*').eq('meeting_id', meetingId),
  ])

  if (!meeting || !summary) {
    return NextResponse.json({ error: 'Dados da reunião incompletos.' }, { status: 422 })
  }

  // ── Create HubSpot note ─────────────────────────────────────────────────────
  const hubspot = new HubSpotClient(accessToken)

  const noteBody = formatMeetingNote(
    meeting.title,
    summary as unknown as SummaryPayload,
    (actionItems ?? []) as unknown as ActionItemPayload[]
  )

  const noteId = await hubspot.createNote(noteBody)

  // Try to associate with contacts from participants
  const participants = (meeting.participants as Array<{ name?: string; email?: string }>) ?? []
  const associationResults: string[] = []

  for (const p of participants) {
    if (!p.email) continue
    const contactId = await hubspot.findContactByEmail(p.email)
    if (contactId) {
      await hubspot.associateNoteWithContact(noteId, contactId).catch(() => null)
      associationResults.push(p.email)
    }
  }

  console.log(
    `[hubspot/sync] Note ${noteId} created. Associated with: ${associationResults.join(', ') || 'none'}`
  )

  return NextResponse.json({
    success: true,
    noteId,
    associatedContacts: associationResults,
  })
}
