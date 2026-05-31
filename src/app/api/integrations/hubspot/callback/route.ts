import { createClient } from '@/lib/supabase/server'
import {
  exchangeCodeForTokens,
  getPortalId,
} from '@/lib/integrations/hubspot'
import { encrypt } from '@/lib/crypto'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const appUrl = process.env.NEXT_PUBLIC_APP_URL!

  if (error) {
    return NextResponse.redirect(
      `${appUrl}/settings/integrations?error=hubspot_denied`
    )
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${appUrl}/settings/integrations?error=hubspot_invalid`
    )
  }

  // Decode & validate state
  let userId: string
  try {
    const decoded = JSON.parse(Buffer.from(state, 'base64url').toString())
    userId = decoded.userId
    if (!userId) throw new Error('no userId in state')
  } catch {
    return NextResponse.redirect(
      `${appUrl}/settings/integrations?error=hubspot_state`
    )
  }

  // Verify session matches state userId
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.id !== userId) {
    return NextResponse.redirect(`${appUrl}/login`)
  }

  try {
    const tokens = await exchangeCodeForTokens(code)
    const portalId = await getPortalId(tokens.access_token)

    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

    await supabase.from('integrations').upsert(
      {
        user_id: user.id,
        provider: 'hubspot',
        access_token: encrypt(tokens.access_token),
        refresh_token: encrypt(tokens.refresh_token),
        expires_at: expiresAt,
        config: { portal_id: portalId },
        is_active: true,
      },
      { onConflict: 'user_id,provider' }
    )

    return NextResponse.redirect(`${appUrl}/settings/integrations?success=hubspot`)
  } catch (err) {
    console.error('[hubspot/callback]', err)
    return NextResponse.redirect(
      `${appUrl}/settings/integrations?error=hubspot_token`
    )
  }
}
