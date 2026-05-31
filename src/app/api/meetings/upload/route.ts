import { createClient, createServiceClient } from '@/lib/supabase/server'
import {
  getSubscription,
  getPlan,
  checkMeetingLimit,
  checkFileSizeLimit,
} from '@/lib/billing'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })

  const subscription = await getSubscription(supabase, user.id)
  const plan = getPlan(subscription)

  // ── Gate: meeting count ──────────────────────────────────────────────────────
  const meetingGate = await checkMeetingLimit(supabase, user.id)
  if (!meetingGate.allowed) {
    return NextResponse.json({ error: meetingGate.reason, upgrade: true }, { status: 403 })
  }

  // ── Parse form data ──────────────────────────────────────────────────────────
  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 })
  }

  const file = formData.get('file') as File | null
  const title = (formData.get('title') as string | null) ?? 'Reunião sem título'

  if (!file) return NextResponse.json({ error: 'Nenhum arquivo enviado.' }, { status: 400 })

  // ── Gate: file size ───────────────────────────────────────────────────────────
  const sizeGate = checkFileSizeLimit(plan, file.size)
  if (!sizeGate.allowed) {
    return NextResponse.json({ error: sizeGate.reason, upgrade: true }, { status: 400 })
  }

  // ── Create meeting record ────────────────────────────────────────────────────
  const { data: meeting, error: meetingError } = await supabase
    .from('meetings')
    .insert({ user_id: user.id, title, status: 'pending', audio_size_bytes: file.size })
    .select()
    .single()

  if (meetingError || !meeting) {
    return NextResponse.json({ error: 'Erro ao criar reunião.' }, { status: 500 })
  }

  // ── Upload to Supabase Storage ───────────────────────────────────────────────
  const audioPath = `${user.id}/${meeting.id}.mp3`
  const arrayBuffer = await file.arrayBuffer()
  const serviceClient = await createServiceClient()

  const { error: storageError } = await serviceClient.storage
    .from('audio-files')
    .upload(audioPath, arrayBuffer, {
      contentType: file.type || 'audio/mpeg',
      upsert: false,
    })

  if (storageError) {
    await supabase
      .from('meetings')
      .update({ status: 'failed', error_message: storageError.message })
      .eq('id', meeting.id)
    return NextResponse.json({ error: 'Erro ao armazenar arquivo de áudio.' }, { status: 500 })
  }

  // ── Enqueue job ───────────────────────────────────────────────────────────────
  await supabase.from('meetings').update({ audio_path: audioPath }).eq('id', meeting.id)
  await supabase.from('jobs').insert({
    meeting_id: meeting.id,
    type: 'process_meeting',
    status: 'queued',
    payload: { audio_path: audioPath, user_id: user.id },
  })

  // ── Fire-and-forget ───────────────────────────────────────────────────────────
  fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/meetings/${meeting.id}/process`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` },
  }).catch((err) => console.error('[upload] trigger error:', err))

  return NextResponse.json({ data: { meeting_id: meeting.id } })
}
