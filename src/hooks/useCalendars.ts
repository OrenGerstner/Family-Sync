import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Calendar } from '@/types/domain'

export function useCalendars(householdId: string | null | undefined) {
  const query = useQuery({
    queryKey: ['calendars', householdId],
    queryFn: async () => {
      const { data, error } = await supabase.from('calendars').select('*').eq('household_id', householdId!)
      if (error) throw error
      return data as Calendar[]
    },
    enabled: !!householdId
  })
  return { calendars: query.data ?? [], isLoading: query.isLoading }
}
