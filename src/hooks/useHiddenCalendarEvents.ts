import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { HiddenCalendarEvent, HiddenEventMatchType } from '@/types/domain'

export function useHiddenCalendarEvents(householdId: string | null | undefined) {
  const query = useQuery({
    queryKey: ['hidden_calendar_events', householdId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hidden_calendar_events')
        .select('*')
        .eq('household_id', householdId!)
        .order('hidden_at', { ascending: false })
      if (error) throw error
      return data as HiddenCalendarEvent[]
    },
    enabled: !!householdId
  })
  return { hiddenEvents: query.data ?? [], isLoading: query.isLoading }
}

export interface HideCalendarEventInput {
  householdId: string
  calendarId: string
  matchType: HiddenEventMatchType
  /** Required when matchType is 'event'. */
  googleEventId?: string
  /** Always sent for display purposes (e.g. Admin's Unhide list); only used
   * for matching when matchType is 'title'. */
  title: string
  hiddenByProfileId: string
}

export function useHideCalendarEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: HideCalendarEventInput) => {
      const { error } = await supabase.from('hidden_calendar_events').insert({
        household_id: input.householdId,
        calendar_id: input.calendarId,
        match_type: input.matchType,
        google_event_id: input.matchType === 'event' ? input.googleEventId : null,
        title: input.title,
        hidden_by_profile_id: input.hiddenByProfileId
      })
      if (error) throw error
    },
    onSuccess: (_data, input) => {
      queryClient.invalidateQueries({ queryKey: ['hidden_calendar_events', input.householdId] })
    }
  })
}

export function useUnhideCalendarEvent(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hidden_calendar_events').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hidden_calendar_events', householdId] })
    }
  })
}
