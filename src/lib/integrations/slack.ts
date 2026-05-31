import type { SummaryPayload, ActionItemPayload } from '@/types'

// ─── OAuth helpers ────────────────────────────────────────────────────────────

export function getSlackAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.SLACK_CLIENT_ID!,
    scope: 'incoming-webhook,chat:write',
    redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/slack/callback`,
    state,
  })
  return `https://slack.com/oauth/v2/authorize?${params}`
}

export interface SlackOAuthResponse {
  ok: boolean
  access_token?: string
  incoming_webhook?: {
    url: string
    channel: string
    channel_id: string
  }
  error?: string
}

export async function exchangeSlackCode(code: string): Promise<SlackOAuthResponse> {
  const res = await fetch('https://slack.com/api/oauth.v2.access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.SLACK_CLIENT_ID!,
      client_secret: process.env.SLACK_CLIENT_SECRET!,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/slack/callback`,
      code,
    }),
  })
  return res.json()
}

// ─── Block Kit notification ───────────────────────────────────────────────────

export interface SlackNotificationPayload {
  meetingTitle: string
  meetingId: string
  summary: SummaryPayload
  actionItems: ActionItemPayload[]
}

export function buildSlackBlocks(payload: SlackNotificationPayload) {
  const { meetingTitle, meetingId, summary, actionItems } = payload
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? ''

  const blocks: object[] = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `📋 Reunião processada: ${meetingTitle}`,
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Resumo:*\n${summary.overview}`,
      },
    },
  ]

  // Key decisions
  if (summary.key_decisions.length > 0) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Decisões:*\n${summary.key_decisions.map((d) => `• ${d}`).join('\n')}`,
      },
    })
  }

  // Action items (max 5 to avoid Slack block limits)
  if (actionItems.length > 0) {
    const displayed = actionItems.slice(0, 5)
    const remaining = actionItems.length - displayed.length
    const priorityEmoji = (p: string) =>
      p === 'high' ? '🔴' : p === 'medium' ? '🟡' : '🟢'

    const list = displayed
      .map((item) => {
        const assignee = item.assignee ? ` — *${item.assignee}*` : ''
        return `${priorityEmoji(item.priority)} ${item.description}${assignee}`
      })
      .join('\n')

    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Action items (${actionItems.length}):*\n${list}${remaining > 0 ? `\n_...e mais ${remaining}_` : ''}`,
      },
    })
  }

  // CTA button
  blocks.push(
    { type: 'divider' },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: 'Ver reunião completa', emoji: true },
          url: `${appUrl}/meetings/${meetingId}`,
          action_id: 'view_meeting',
          style: 'primary',
        },
      ],
    }
  )

  return blocks
}

export async function sendSlackNotification(
  webhookUrl: string,
  payload: SlackNotificationPayload
): Promise<void> {
  const blocks = buildSlackBlocks(payload)

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `📋 Reunião processada: ${payload.meetingTitle}`,
      blocks,
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Slack webhook failed: ${res.status} — ${body}`)
  }
}
