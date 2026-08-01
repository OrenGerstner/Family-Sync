import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

/**
 * Subscribes to Postgres changes for a household-scoped table and
 * invalidates the matching React Query cache key so views refetch. This is
 * the plumbing behind PRD section 16 (Realtime Requirements) -- kiosk and
 * mobile update without a full page refresh.
 */
export function useRealtimeTable(table: string, householdId: string | null | undefined, queryKey: unknown[]) {
  const queryClient = useQueryClient()
  // Supabase's client dedupes channels by topic string, returning the same
  // (already-subscribed) channel instance to any later caller with an
  // identical topic. Multiple hooks can watch the same table concurrently
  // (e.g. pet_task_logs is read by both useTodayPetTaskLogs and
  // usePetTaskHistory), so each hook instance needs its own unique topic.
  const instanceIdRef = useRef(crypto.randomUUID())

  useEffect(() => {
    if (!householdId) return

    const channel = supabase
      .channel(`realtime:${table}:${householdId}:${instanceIdRef.current}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter: `household_id=eq.${householdId}` },
        () => {
          queryClient.invalidateQueries({ queryKey })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, householdId, JSON.stringify(queryKey)])
}
