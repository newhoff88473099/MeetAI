import { createServiceClient } from '@/lib/supabase/server'
import { transcribeAudio } from '@/lib/ai/transcribe'
import { analyzeMeeting } from '@/lib/ai/summarize'
import { sendMeetingProcessedEmail } from '@/lib/email'
import { NextResponse } from 'next/server'

export const maxDuration = 300 // 5 min — Vercel Pro max

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/meetings/[id]/process
 *
 * Caller: upload route (fire-and-forget) OR Supabase Database Webhook.
 * Auth: Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>
 */
export async function POST(request: Request, { params }: RouteParams) {
  // Validate internal secret so only trusted callers trigger processing
  const auth = request.headers.get('authorization') ?? ''
  const token = auth.replace('Bearer ', '')
  if (token !== process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const { id: meetingId } = await params
  const supabase = await createServiceClient()

  // ── 1. Lock the job ────────────────────────────────────────────────────────
  const { data: job, error: jobErr } = await supabase
    .from('jobs')
    .select('*')
    .eq('meeting_id', meetingId)
    .eq('status', 'queued')
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (jobErr || !job) {
    // Already processed or no job found — idempotent, not an error
    return NextResponse.json({ skipped: true })
  }

  // Mark job + meeting as running
  await Promise.all([
    supabase.from('jobs').update({ status: 'running', started_at: new Date().toISOString(), attempts: job.attempts + 1 }).eq('id', job.id),
    supabase.from('meetings').update({ status: 'processing' }).eq('id', meetingId),
  ])

  // ── 2. Fetch meeting details ───────────────────────────────────────────────
  const { data: meeting } = await supabase
    .from('meetings')
    .select('*')
    .eq('id', meetingId)
    .single()

  if (!meeting?.audio_path) {
    await failJob(supabase, job.id, meetingId, 'audio_path ausente na reunião.')
    return NextResponse.json({ error: 'audio_path ausente.' }, { status: 422 })
  }

  try {
    // ── 3. Download audio from Supabase Storage ──────────────────────────────
    const { data: audioData, error: dlErr } = await supabase.storage
      .from('audio-files')
      .download(meeting.audio_path)

    if (dlErr || !audioData) {
      throw new Error(`Falha ao baixar áudio: ${dlErr?.message}`)
    }

    const audioBuffer = Buffer.from(await audioData.arrayBuffer())
    const filename = meeting.audio_path.split('/').pop() ?? 'audio.mp3'

    // ── 4. Transcribe with Whisper ───────────────────────────────────────────
    console.log(`[process-meeting] Transcrevendo ${filename} (${(audioBuffer.byteLength / 1024 / 1024).toFixed(1)} MB)`)

    const transcription = await transcribeAudio(
      audioBuffer,
      filename,
      meeting.language === 'pt-BR' ? 'pt' : 'en'
    )

    // Save transcript
    const { error: transcriptErr } = await supabase.from('transcripts').insert({
      meeting_id: meetingId,
      full_text: transcription.fullText,
      segments: transcription.segments as unknown as import('@/types').Json,
      word_count: transcription.wordCount,
      provider: 'whisper',
    })

    if (transcriptErr) throw new Error(`Erro ao salvar transcrição: ${transcriptErr.message}`)

    // ── 5. Analyze with Claude ───────────────────────────────────────────────
    console.log(`[process-meeting] Analisando transcrição com Claude (${transcription.wordCount} palavras)`)

    const analysis = await analyzeMeeting(transcription.fullText)

    // Save summary
    const { error: summaryErr } = await supabase.from('summaries').insert({
      meeting_id: meetingId,
      overview: analysis.summary.overview,
      key_decisions: analysis.summary.key_decisions as unknown as import('@/types').Json,
      topics: analysis.summary.topics as unknown as import('@/types').Json,
      next_steps: analysis.summary.next_steps ?? null,
      sentiment: analysis.summary.sentiment,
    })

    if (summaryErr) throw new Error(`Erro ao salvar resumo: ${summaryErr.message}`)

    // Save action items
    if (analysis.actionItems.length > 0) {
      const { error: aiErr } = await supabase.from('action_items').insert(
        analysis.actionItems.map((item) => ({
          meeting_id: meetingId,
          description: item.description,
          assignee: item.assignee ?? null,
          due_date: item.due_date ?? null,
          priority: item.priority,
          status: 'open',
        }))
      )
      if (aiErr) throw new Error(`Erro ao salvar action items: ${aiErr.message}`)
    }

    // ── 6. Mark completed ────────────────────────────────────────────────────
    await Promise.all([
      supabase.from('meetings').update({ status: 'completed' }).eq('id', meetingId),
      supabase.from('jobs').update({ status: 'done', completed_at: new Date().toISOString() }).eq('id', job.id),
    ])

    console.log(`[process-meeting] ✓ Reunião ${meetingId} processada com sucesso`)

    // ── 7. Post-processing hooks (fire-and-forget) ────────────────────────────
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL!
    const serviceHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    }

    // HubSpot sync
    fetch(`${baseUrl}/api/integrations/hubspot/sync/${meetingId}`, {
      method: 'POST',
      headers: serviceHeaders,
    }).catch((err) => console.error('[process-meeting] HubSpot sync error:', err))

    // Slack notification
    fetch(`${baseUrl}/api/integrations/slack/notify`, {
      method: 'POST',
      headers: serviceHeaders,
      body: JSON.stringify({ meeting_id: meetingId }),
    }).catch((err) => console.error('[process-meeting] Slack notify error:', err))

    // Email notification to meeting owner
    const { data: authUser } = await supabase.auth.admin.getUserById(meeting.user_id)
    if (authUser?.user?.email) {
      sendMeetingProcessedEmail(
        authUser.user.email,
        meeting.title,
        meetingId,
        analysis.actionItems.length
      ).catch((err: unknown) => console.error('[process-meeting] Email error:', err))
    }

    return NextResponse.json({ success: true, meetingId })

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[process-meeting] ✗ Erro:`, message)

    // Retry logic: if under max_attempts, re-queue; otherwise fail
    const newAttempts = job.attempts + 1
    if (newAttempts < job.max_attempts) {
      await Promise.all([
        supabase.from('jobs').update({ status: 'queued', error: message, attempts: newAttempts }).eq('id', job.id),
        supabase.from('meetings').update({ status: 'pending' }).eq('id', meetingId),
      ])
      return NextResponse.json({ retrying: true, attempt: newAttempts })
    }

    await failJob(supabase, job.id, meetingId, message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

async function failJob(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  jobId: string,
  meetingId: string,
  errorMessage: string
) {
  await Promise.all([
    supabase.from('jobs').update({ status: 'failed', error: errorMessage, completed_at: new Date().toISOString() }).eq('id', jobId),
    supabase.from('meetings').update({ status: 'failed', error_message: errorMessage }).eq('id', meetingId),
  ])
}
