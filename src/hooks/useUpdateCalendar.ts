import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesUpdate } from '@/types/database'

export function useUpdateCalendar(householdId: string | null | undefined) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: TablesUpdate<'calendars'> }) => {
      const { error } = await supabase.from('calendars').update(patch).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendars', householdId] })
    }
  })
}
