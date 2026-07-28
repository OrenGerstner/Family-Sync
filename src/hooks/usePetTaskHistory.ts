import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import type { PetTaskLog } from '@/types/domain'

export function usePetTaskHistory(householdId: string | null | undefined, days = 7) {
  const queryKey = ['pet_task_logs_history', householdId, days]
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pet_task_logs')
        .select('*')
        .eq('household_id', householdId!)
        .gte('performed_at', since)
        .order('performed_at', { ascending: false })
      if (error) throw error
      return data as PetTaskLog[]
    },
    enabled: !!householdId
  })

  useRealtimeTable('pet_task_logs', householdId, queryKey)

  return { logs: query.data ?? [], isLoading: query.isLoading }
}
