import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { useOfflineQueue } from '@/context/OfflineQueueContext'
import { householdDateString } from '@/lib/timezone'
import type { PetTask, PetTaskLog } from '@/types/domain'

export function usePetTasks(householdId: string | null | undefined) {
  const query = useQuery({
    queryKey: ['pet_tasks', householdId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pet_tasks')
        .select('*')
        .eq('household_id', householdId!)
        .eq('is_active', true)
      if (error) throw error
      return data as PetTask[]
    },
    enabled: !!householdId
  })
  return { petTasks: query.data ?? [], isLoading: query.isLoading }
}

export function useTodayPetTaskLogs(householdId: string | null | undefined, timezone: string) {
  const today = householdDateString(timezone)
  const queryKey = ['pet_task_logs', householdId, today]

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pet_task_logs')
        .select('*')
        .eq('household_id', householdId!)
        .eq('household_date', today)
        .is('undone_at', null)
      if (error) throw error
      return data as PetTaskLog[]
    },
    enabled: !!householdId
  })

  useRealtimeTable('pet_task_logs', householdId, queryKey)

  const logsByTaskId = useMemo(() => {
    const map = new Map<string, PetTaskLog[]>()
    for (const log of query.data ?? []) {
      const list = map.get(log.pet_task_id) ?? []
      list.push(log)
      map.set(log.pet_task_id, list)
    }
    return map
  }, [query.data])

  return { logs: query.data ?? [], logsByTaskId, isLoading: query.isLoading }
}

export interface LogPetTaskResult {
  ok: boolean
  conflict?: { performedByProfileId: string; performedAt: string }
}

export function useLogPetTask(householdId: string | null | undefined, timezone: string) {
  const queryClient = useQueryClient()
  const { runOrQueue } = useOfflineQueue()
  const today = householdDateString(timezone)

  return useMutation({
    mutationFn: async ({
      petTaskId,
      performedByProfileId
    }: {
      petTaskId: string
      performedByProfileId: string
    }): Promise<LogPetTaskResult> => {
      // While offline there's no way to detect a same-day conflict until
      // this replays after reconnecting (handled by OfflineQueueContext's
      // conflict callback), so just queue it optimistically.
      if (!navigator.onLine) {
        await runOrQueue(
          'log_pet_task',
          { householdId: householdId!, petTaskId, performedByProfileId, householdDate: today },
          () => Promise.resolve()
        )
        return { ok: true }
      }

      // task_frequency is intentionally omitted -- the pet_task_logs_set_frequency
      // trigger fills it in from the referenced pet_tasks row, which is what
      // scopes the "no double logging" unique index to daily_once tasks only.
      const { error } = await supabase.from('pet_task_logs').insert({
        household_id: householdId!,
        pet_task_id: petTaskId,
        performed_by_profile_id: performedByProfileId,
        household_date: today
      })

      if (error) {
        // Unique violation -- someone already logged this today (PRD section 13/17).
        if (error.code === '23505') {
          const { data: existing } = await supabase
            .from('pet_task_logs')
            .select('performed_by_profile_id, performed_at')
            .eq('pet_task_id', petTaskId)
            .eq('household_date', today)
            .is('undone_at', null)
            .maybeSingle()
          return {
            ok: false,
            conflict: existing
              ? { performedByProfileId: existing.performed_by_profile_id, performedAt: existing.performed_at }
              : undefined
          }
        }
        throw error
      }
      return { ok: true }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pet_task_logs', householdId, today] })
    }
  })
}

export function useUndoPetTaskLog(householdId: string | null | undefined, timezone: string) {
  const queryClient = useQueryClient()
  const today = householdDateString(timezone)

  return useMutation({
    mutationFn: async ({ logId, undoneByProfileId }: { logId: string; undoneByProfileId: string }) => {
      const { error } = await supabase
        .from('pet_task_logs')
        .update({ undone_at: new Date().toISOString(), undone_by_profile_id: undoneByProfileId })
        .eq('id', logId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pet_task_logs', householdId, today] })
    }
  })
}
