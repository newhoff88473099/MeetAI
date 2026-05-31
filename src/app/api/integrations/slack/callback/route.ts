import { createClient } from '@/lib/supabase/server'
import { exchangeSlackCode } from '@/lib/integrations/slack'
import { encrypt } from '@/lib/crypto'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const appUrl = process.env.NEXT_PUBLIC_APP_URL!

  if (error) {
    return NextResponse.redirect(`${appUrl}/settings/integrations?error=slack_denied`)
  }

  if (!code || !state) {
    return NextResponse.redirect(`${appUrl}/settings/integrations?error=slack_invalid`)
  }

  let userId: string
  try {
    const decoded = JSON.parse(Buffer.from(state, 'base64url').toString())
    userId = decoded.userId
    if (!userId) throw new Error('no userId')
  } catch {
    return NextResponse.redirect(`${appUrl}/settings/integrations?error=slack_state`)
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.id !== userId) {
    return NextResponse.redirect(`${appUrl}/login`)
  }

  try {
    const oauthResp = await exchangeSlackCode(code)

    if (!oauthResp.ok || !oauthResp.incoming_webhook) {
      throw new Error(oauthResp.error ?? 'Slack OAuth failed')
    }

    const webhook = oauthResp.incoming_webhook

    await supabase.from('integrations').upsert(
      {
        user_id: user.id,
        provider: 'slack',
        access_token: oauthResp.access_token ? encrypt(oauthResp.access_token) : null,
        config: {
          webhook_url: encrypt(webhook.url), // encrypt the webhook URL too
          channel_id: webhook.channel_id,
          channel_name: webhook.channel.replace('#', ''),
        },
        is_active: true,
      },
      { onConflict: 'user_id,provider' }
    )

    return NextResponse.redirect(`${appUrl}/settings/integrations?success=slack`)
  } catch (err) {
    console.error('[slack/callback]', err)
    return NextResponse.redirect(`${appUrl}/settings/integrations?error=slack_token`)
  }
}
