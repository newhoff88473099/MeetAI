import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })

  await supabase
    .from('integrations')
    .update({ is_active: false, access_token: null, refresh_token: null })
    .eq('user_id', user.id)
    .eq('provider', 'hubspot')

  return NextResponse.json({ success: true })
}
