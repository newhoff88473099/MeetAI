import { createClient } from '@/lib/supabase/server'
import { getHubSpotAuthUrl } from '@/lib/integrations/hubspot'
import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', process.env.NEXT_PUBLIC_APP_URL))
  }

  if (!process.env.HUBSPOT_CLIENT_ID) {
    return NextResponse.json(
      { error: 'HUBSPOT_CLIENT_ID não configurado.' },
      { status: 500 }
    )
  }

  // CSRF state: encode userId so we can verify it in the callback
  const nonce = randomBytes(8).toString('hex')
  const state = Buffer.from(JSON.stringify({ userId: user.id, nonce })).toString('base64url')

  return NextResponse.redirect(getHubSpotAuthUrl(state))
}
