'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Database } from '@/types/database'

type ActionItem = Database['public']['Tables']['action_items']['Row']

const priorityVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  high: 'destructive',
  medium: 'secondary',
  low: 'outline',
}

const priorityLabel: Record<string, string> = {
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
}

export default function ActionItemsClient({ items }: { items: ActionItem[] }) {
  const supabase = createClient()
  const [statuses, setStatuses] = useState<Record<string, string>>(
    Object.fromEntries(items.map((i) => [i.id, i.status]))
  )

  async function toggleItem(id: string) {
    const current = statuses[id]
    const next = current === 'done' ? 'open' : 'done'
    setStatuses((prev) => ({ ...prev, [id]: next }))

    const { error } = await supabase
      .from('action_items')
      .update({ status: next })
      .eq('id', id)

    if (error) {
      // Revert on failure
      setStatuses((prev) => ({ ...prev, [id]: current }))
    }
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const done = statuses[item.id] === 'done'
        return (
          <li key={item.id} className="flex items-start gap-3">
            <button
              onClick={() => toggleItem(item.id)}
              className={cn(
                'mt-0.5 h-5 w-5 shrink-0 rounded border-2 flex items-center justify-center transition-colors',
                done
                  ? 'bg-primary border-primary text-primary-foreground'
                  : 'border-muted-foreground/30 hover:border-primary'
              )}
              aria-label={done ? 'Marcar como pendente' : 'Marcar como concluído'}
            >
              {done && (
                <svg className="h-3 w-3" viewBox="0 0 12 12" fill="currentColor">
                  <path d="M10 3L5 8.5 2 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
                </svg>
              )}
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className={cn('text-sm', done && 'line-through text-muted-foreground')}>
                  {item.description}
                </p>
                <Badge variant={priorityVariant[item.priority]} className="shrink-0 text-xs">
                  {priorityLabel[item.priority]}
                </Badge>
              </div>
              {(item.assignee || item.due_date) && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {item.assignee && <span>👤 {item.assignee}</span>}
                  {item.assignee && item.due_date && <span className="mx-1">·</span>}
                  {item.due_date && (
                    <span>
                      📅{' '}
                      {new Date(item.due_date + 'T00:00:00').toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </span>
                  )}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
