'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'

const statusLabel: Record<string, string> = {
  pending: 'Aguardando',
  processing: 'Processando',
  completed: 'Concluído',
  failed: 'Falhou',
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'outline',
  processing: 'secondary',
  completed: 'default',
  failed: 'destructive',
}

interface Meeting {
  id: string
  title: string
  status: string
  created_at: string
  audio_size_bytes: number | null
}

export default function MeetingsList({ meetings }: { meetings: Meeting[] }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    if (!q) return meetings
    return meetings.filter((m) => m.title.toLowerCase().includes(q))
  }, [meetings, query])

  return (
    <div className="space-y-4">
      <Input
        type="search"
        placeholder="Buscar reunião..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-sm"
      />

      {filtered.length === 0 && query ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          Nenhuma reunião encontrada para &ldquo;{query}&rdquo;.
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((meeting) => (
            <Link key={meeting.id} href={`/meetings/${meeting.id}`}>
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardContent className="flex items-center justify-between p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{meeting.title}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {new Date(meeting.created_at).toLocaleDateString('pt-BR', {
                        day: '2-digit', month: 'long', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                      {meeting.audio_size_bytes && (
                        <span className="ml-2">
                          · {(meeting.audio_size_bytes / 1024 / 1024).toFixed(1)} MB
                        </span>
                      )}
                    </p>
                  </div>
                  <Badge variant={statusVariant[meeting.status]}>
                    {statusLabel[meeting.status]}
                  </Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
