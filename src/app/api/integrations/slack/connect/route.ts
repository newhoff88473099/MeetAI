import { createClient } from '@/lib/supabase/server'
import { getSlackAuthUrl } from '@/lib/integrations/slack'
import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(new URL('/login', process.env.NEXT_PUBLIC_APP_URL))
  }

  if (!process.env.SLACK_CLIENT_ID) {
    return NextResponse.json(
      { error: 'SLACK_CLIENT_ID não configurado.' },
      { status: 500 }
    )
  }

  const nonce = randomBytes(8).toString('hex')
  const state = Buffer.from(JSON.stringify({ userId: user.id, nonce })).toString('base64url')

  return NextResponse.redirect(getSlackAuthUrl(state))
}
