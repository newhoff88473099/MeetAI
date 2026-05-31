import type { SummaryPayload, ActionItemPayload } from '@/types'

const HUBSPOT_BASE = 'https://api.hubapi.com'

// ─── OAuth helpers ────────────────────────────────────────────────────────────

export function getHubSpotAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.HUBSPOT_CLIENT_ID!,
    redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/hubspot/callback`,
    scope: [
      'crm.objects.contacts.read',
      'crm.objects.companies.read',
      'crm.objects.notes.write',
      'crm.objects.notes.read',
    ].join(' '),
    state,
  })
  return `https://app.hubspot.com/oauth/authorize?${params}`
}

export interface HubSpotTokens {
  access_token: string
  refresh_token: string
  expires_in: number
  portal_id?: number
}

export async function exchangeCodeForTokens(code: string): Promise<HubSpotTokens> {
  const res = await fetch('https://api.hubapi.com/oauth/v1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: process.env.HUBSPOT_CLIENT_ID!,
      client_secret: process.env.HUBSPOT_CLIENT_SECRET!,
      redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/hubspot/callback`,
      code,
    }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`HubSpot token exchange failed: ${err}`)
  }
  return res.json()
}

export async function refreshAccessToken(refreshToken: string): Promise<HubSpotTokens> {
  const res = await fetch('https://api.hubapi.com/oauth/v1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: process.env.HUBSPOT_CLIENT_ID!,
      client_secret: process.env.HUBSPOT_CLIENT_SECRET!,
      refresh_token: refreshToken,
    }),
  })
  if (!res.ok) throw new Error('Failed to refresh HubSpot token.')
  return res.json()
}

export async function getPortalId(accessToken: string): Promise<number> {
  const res = await fetch(`${HUBSPOT_BASE}/oauth/v1/access-tokens/${accessToken}`)
  if (!res.ok) throw new Error('Failed to get HubSpot portal info.')
  const data = await res.json()
  return data.hub_id
}

// ─── CRM operations ───────────────────────────────────────────────────────────

export class HubSpotClient {
  constructor(private readonly accessToken: string) {}

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${HUBSPOT_BASE}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
    if (!res.ok) {
      const err = await res.text()
      throw new Error(`HubSpot API ${path} — ${res.status}: ${err}`)
    }
    return res.json() as Promise<T>
  }

  /** Search for a contact by email. Returns the contact ID or null. */
  async findContactByEmail(email: string): Promise<string | null> {
    try {
      const data = await this.request<{ results: { id: string }[] }>(
        '/crm/v3/objects/contacts/search',
        {
          method: 'POST',
          body: JSON.stringify({
            filterGroups: [
              {
                filters: [
                  { propertyName: 'email', operator: 'EQ', value: email },
                ],
              },
            ],
            properties: ['email', 'firstname', 'lastname'],
            limit: 1,
          }),
        }
      )
      return data.results[0]?.id ?? null
    } catch {
      return null
    }
  }

  /** Search for a company by name. Returns the company ID or null. */
  async findCompanyByName(name: string): Promise<string | null> {
    try {
      const data = await this.request<{ results: { id: string }[] }>(
        '/crm/v3/objects/companies/search',
        {
          method: 'POST',
          body: JSON.stringify({
            filterGroups: [
              {
                filters: [
                  { propertyName: 'name', operator: 'CONTAINS_TOKEN', value: name },
                ],
              },
            ],
            properties: ['name'],
            limit: 1,
          }),
        }
      )
      return data.results[0]?.id ?? null
    } catch {
      return null
    }
  }

  /** Create a note in HubSpot. Returns the created note ID. */
  async createNote(body: string): Promise<string> {
    const data = await this.request<{ id: string }>('/crm/v3/objects/notes', {
      method: 'POST',
      body: JSON.stringify({
        properties: {
          hs_note_body: body,
          hs_timestamp: new Date().toISOString(),
        },
      }),
    })
    return data.id
  }

  /** Associate a note with a contact. */
  async associateNoteWithContact(noteId: string, contactId: string): Promise<void> {
    await this.request(
      `/crm/v3/objects/notes/${noteId}/associations/contacts/${contactId}/202`,
      { method: 'PUT' }
    )
  }

  /** Associate a note with a company. */
  async associateNoteWithCompany(noteId: string, companyId: string): Promise<void> {
    await this.request(
      `/crm/v3/objects/notes/${noteId}/associations/companies/${companyId}/190`,
      { method: 'PUT' }
    )
  }
}

// ─── Note formatting ──────────────────────────────────────────────────────────

export function formatMeetingNote(
  meetingTitle: string,
  summary: SummaryPayload,
  actionItems: ActionItemPayload[]
): string {
  const lines: string[] = [
    `<h2>📋 ${meetingTitle}</h2>`,
    '',
    `<h3>Resumo</h3>`,
    `<p>${summary.overview}</p>`,
  ]

  if (summary.key_decisions.length > 0) {
    lines.push('<h3>Decisões tomadas</h3>', '<ul>')
    summary.key_decisions.forEach((d) => lines.push(`  <li>${d}</li>`))
    lines.push('</ul>')
  }

  if (actionItems.length > 0) {
    lines.push('<h3>Action items</h3>', '<ul>')
    actionItems.forEach((item) => {
      const priority = item.priority === 'high' ? '🔴' : item.priority === 'medium' ? '🟡' : '🟢'
      const assignee = item.assignee ? ` — ${item.assignee}` : ''
      const dueDate = item.due_date ? ` (prazo: ${item.due_date})` : ''
      lines.push(`  <li>${priority} ${item.description}${assignee}${dueDate}</li>`)
    })
    lines.push('</ul>')
  }

  if (summary.next_steps) {
    lines.push('<h3>Próximos passos</h3>', `<p>${summary.next_steps}</p>`)
  }

  return lines.join('\n')
}
