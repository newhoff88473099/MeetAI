'use client'

import { useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface MeetingRealtimeStatusProps {
  meetingId: string
  /** Called when status changes to 'completed' or 'failed' */
  onStatusChange?: (status: string) => void
}

/**
 * Invisible component that subscribes to Supabase Realtime for a meeting.
 * Refreshes the page when the meeting status changes (completed / failed).
 */
export default function MeetingRealtimeStatus({
  meetingId,
  onStatusChange,
}: MeetingRealtimeStatusProps) {
  const router = useRouter()

  const handleRefresh = useCallback(
    (status: string) => {
      onStatusChange?.(status)
      // Refresh Server Component data without full page reload
      router.refresh()
    },
    [router, onStatusChange]
  )

  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel(`meeting-status-${meetingId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'meetings',
          filter: `id=eq.${meetingId}`,
        },
        (payload) => {
          const newStatus = payload.new?.status as string | undefined
          if (newStatus && ['completed', 'failed'].includes(newStatus)) {
            handleRefresh(newStatus)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [meetingId, handleRefresh])

  return null
}
