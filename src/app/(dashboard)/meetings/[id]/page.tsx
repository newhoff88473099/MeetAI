import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import MeetingRealtimeStatus from '@/components/meetings/MeetingRealtimeStatus'
import ActionItemsClient from '@/components/meetings/ActionItemsClient'
import ExportButton from '@/components/meetings/ExportButton'

interface PageProps {
  params: Promise<{ id: string }>
}

const statusLabel: Record<string, string> = {
  pending: 'Aguardando processamento',
  processing: 'Transcrevendo e analisando...',
  completed: 'Concluído',
  failed: 'Falhou',
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  processing: 'secondary',
  completed: 'default',
  failed: 'destructive',
}

export default async function MeetingPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: meeting } = await supabase
    .from('meetings')
    .select('*')
    .eq('id', id)
    .eq('user_id', user!.id)
    .single()

  if (!meeting) notFound()

  const [{ data: transcript }, { data: summary }, { data: actionItems }] = await Promise.all([
    supabase.from('transcripts').select('*').eq('meeting_id', id).single(),
    supabase.from('summaries').select('*').eq('meeting_id', id).single(),
    supabase.from('action_items').select('*').eq('meeting_id', id).order('created_at'),
  ])

  const isProcessing = meeting.status === 'pending' || meeting.status === 'processing'

  return (
    <div className="p-8 max-w-4xl space-y-6">
      {/* Realtime subscription — refreshes page when meeting is done */}
      {isProcessing && <MeetingRealtimeStatus meetingId={id} />}

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{meeting.title}</h1>
          <p className="text-muted-foreground mt-1">
            {new Date(meeting.created_at).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
            {meeting.audio_size_bytes && (
              <span className="ml-3">
                · {(meeting.audio_size_bytes / 1024 / 1024).toFixed(1)} MB
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {meeting.status === 'completed' && (
            <span data-print-hidden>
              <ExportButton title={meeting.title} />
            </span>
          )}
          <Badge variant={statusVariant[meeting.status]}>
            {statusLabel[meeting.status]}
          </Badge>
        </div>
      </div>

      {/* Processing indicator */}
      {isProcessing && (
        <Card>
          <CardContent className="py-10 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="relative flex items-center justify-center">
                <div className="h-14 w-14 rounded-full border-4 border-muted border-t-primary animate-spin" />
                <span className="absolute text-2xl">🎙️</span>
              </div>
              <div>
                <p className="font-semibold text-lg">
                  {meeting.status === 'processing'
                    ? 'Analisando com IA...'
                    : 'Iniciando processamento...'}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  A página será atualizada automaticamente quando concluído.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Executive summary */}
      {summary && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              📋 Resumo executivo
              {summary.sentiment && (
                <Badge variant="outline" className="text-xs font-normal">
                  {summary.sentiment === 'positive' ? '😊 positivo' : summary.sentiment === 'negative' ? '😟 negativo' : '😐 neutro'}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="leading-relaxed">{summary.overview}</p>

            {Array.isArray(summary.key_decisions) && (summary.key_decisions as string[]).length > 0 && (
              <div>
                <h4 className="font-semibold mb-2 text-sm uppercase tracking-wide text-muted-foreground">
                  Decisões tomadas
                </h4>
                <ul className="space-y-1">
                  {(summary.key_decisions as string[]).map((d, i) => (
                    <li key={i} className="flex gap-2 text-sm">
                      <span className="text-primary mt-0.5">✓</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(summary.topics) && (summary.topics as Array<{ title: string; summary: string }>).length > 0 && (
              <div>
                <h4 className="font-semibold mb-2 text-sm uppercase tracking-wide text-muted-foreground">
                  Tópicos discutidos
                </h4>
                <div className="space-y-2">
                  {(summary.topics as Array<{ title: string; summary: string }>).map((t, i) => (
                    <div key={i} className="bg-muted/50 rounded-md p-3">
                      <p className="font-medium text-sm">{t.title}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{t.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {summary.next_steps && (
              <div>
                <h4 className="font-semibold mb-2 text-sm uppercase tracking-wide text-muted-foreground">
                  Próximos passos
                </h4>
                <p className="text-sm">{summary.next_steps as string}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action items */}
      {actionItems && actionItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>⚡ Action items ({actionItems.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ActionItemsClient items={actionItems} />
          </CardContent>
        </Card>
      )}

      {/* Transcript */}
      {transcript && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>📄 Transcrição</span>
              <span className="text-sm font-normal text-muted-foreground">
                {transcript.word_count?.toLocaleString('pt-BR')} palavras
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Array.isArray(transcript.segments) && (transcript.segments as Array<{ speaker: string; start: number; text: string }>).length > 0 ? (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                {(transcript.segments as Array<{ speaker: string; start: number; end: number; text: string }>).map((seg, i) => (
                  <div key={i} className="flex gap-3 text-sm">
                    <div className="shrink-0 w-24 text-right">
                      <span className="text-xs text-muted-foreground font-mono">
                        {formatTime(seg.start)}
                      </span>
                      <br />
                      <span className="text-xs font-medium text-primary">{seg.speaker}</span>
                    </div>
                    <p className="flex-1 leading-relaxed">{seg.text}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto">
                {transcript.full_text}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Error state */}
      {meeting.status === 'failed' && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="py-6">
            <div className="flex items-start gap-3">
              <span className="text-2xl">❌</span>
              <div>
                <p className="font-semibold text-destructive">Falha no processamento</p>
                {meeting.error_message && (
                  <p className="text-sm text-muted-foreground mt-1">{meeting.error_message}</p>
                )}
                <p className="text-sm text-muted-foreground mt-2">
                  Verifique se o arquivo de áudio é válido e tente novamente.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
