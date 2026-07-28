import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/domain'

/** Admin-only view of every profile in the household, including inactive
 * ones (HouseholdContext's list is active-only, for display purposes). */
export function useAllProfiles(householdId: string | null | undefined) {
  const query = useQuery({
    queryKey: ['all_profiles', householdId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('household_id', householdId!)
        .order('sort_order', { ascending: true })
      if (error) throw error
      return data as Profile[]
    },
    enabled: !!householdId
  })
  return { profiles: query.data ?? [], isLoading: query.isLoading }
}
