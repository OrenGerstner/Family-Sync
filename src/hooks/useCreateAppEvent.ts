import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useOfflineQueue } from '@/context/OfflineQueueContext'
import type { ActivityType, AppEvent, EventSource } from '@/types/domain'

/** Fetches a single app_events row in full, for prefilling the edit form
 * (the schedule list only carries a trimmed-down ScheduleEvent). */
export function useAppEvent(appEventId: string | null | undefined) {
  return useQuery({
    queryKey: ['app_event', appEventId],
    queryFn: async () => {
      const { data, error } = await supabase.from('app_events').select('*').eq('id', appEventId!).single()
      if (error) throw error
      return data as AppEvent
    },
    enabled: !!appEventId
  })
}

export interface CreateAppEventInput {
  householdId: string
  title: string
  description: string | null
  location: string | null
  activityType: ActivityType
  assignedProfileIds: string[]
  targetCalendarId: string | null
  /** Pet activities sync to both the pet's own calendar (primary) and an
   * accompanying human's calendar (secondary) -- see AddActivityModal's
   * calendar-resolution logic. Every other activity type only uses primary. */
  secondaryCalendarId: string | null
  startIso: string
  endIso: string
  timezone: string
  createdByProfileId: string
  source: EventSource
  attemptSync: boolean
}

export function useCreateAppEvent() {
  const queryClient = useQueryClient()
  const { runOrQueue } = useOfflineQueue()

  return useMutation({
    mutationFn: async (input: CreateAppEventInput) => {
      if (!navigator.onLine) {
        // The Google push itself can't happen while offline, but the
        // calendar destination(s) still travel with the queued mutation so
        // the replay (once back online) pushes it through automatically --
        // no activity is meant to stay "app only" permanently.
        const id = crypto.randomUUID()
        await runOrQueue(
          'create_app_event',
          {
            id,
            householdId: input.householdId,
            title: input.title,
            activityType: input.activityType,
            assignedProfileIds: input.assignedProfileIds,
            targetCalendarId: input.targetCalendarId,
            startIso: input.startIso,
            endIso: input.endIso,
            timezone: input.timezone,
            createdByProfileId: input.createdByProfileId,
            source: input.source
          },
          () => Promise.resolve()
        )
        return null
      }

      const { data: inserted, error } = await supabase
        .from('app_events')
        .insert({
          household_id: input.householdId,
          title: input.title,
          description: input.description,
          location: input.location,
          activity_type: input.activityType,
          assigned_profile_ids: input.assignedProfileIds,
          target_calendar_id: input.targetCalendarId,
          secondary_calendar_id: input.secondaryCalendarId,
          start_time: input.startIso,
          end_time: input.endIso,
          timezone: input.timezone,
          created_by_profile_id: input.createdByProfileId,
          source: input.source,
          sync_status: input.attemptSync && input.targetCalendarId ? 'pending' : 'draft',
          secondary_sync_status: input.attemptSync && input.secondaryCalendarId ? 'pending' : null
        })
        .select()
        .single()

      if (error) throw error

      if (input.attemptSync && (input.targetCalendarId || input.secondaryCalendarId)) {
        const { error: fnError } = await supabase.functions.invoke('create-google-calendar-event', {
          body: { app_event_id: inserted.id }
        })
        if (fnError) {
          // The edge function already records failure state on the row;
          // surfacing fnError here would just be network/transport noise.
          console.warn('create-google-calendar-event invoke error', fnError)
        }
      }

      return inserted
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app_events'] })
      queryClient.invalidateQueries({ queryKey: ['events_cache'] })
    }
  })
}

export function useRetryAppEventSync() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (appEventId: string) => {
      const { error } = await supabase.functions.invoke('create-google-calendar-event', {
        body: { app_event_id: appEventId }
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app_events'] })
      queryClient.invalidateQueries({ queryKey: ['events_cache'] })
    }
  })
}

export interface UpdateAppEventInput {
  id: string
  title: string
  description: string | null
  location: string | null
  activityType: ActivityType
  assignedProfileIds: string[]
  targetCalendarId: string | null
  secondaryCalendarId: string | null
  startIso: string
  endIso: string
  attemptSync: boolean
}

/**
 * Updates every field the Add Activity form can set (the edit form is the
 * same component as the create form). For each of the two calendar slots
 * (primary/secondary) independently: if its calendar destination changed
 * and it already had a Google event there, the old event is removed
 * (best-effort, via delete-google-calendar-event's standalone unlink mode)
 * and that slot's google_event_id is cleared so the next sync creates a
 * fresh event in the new calendar rather than patching the wrong one. This
 * is a delete+recreate "move", not a seamless one -- if the unlink call
 * fails, the old event can be left behind on Google's side needing manual
 * cleanup there.
 */
export function useUpdateAppEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: UpdateAppEventInput) => {
      const { data: previous, error: fetchError } = await supabase
        .from('app_events')
        .select('target_calendar_id, google_event_id, secondary_calendar_id, secondary_google_event_id')
        .eq('id', input.id)
        .single()
      if (fetchError) throw fetchError

      const primaryChanged = previous.target_calendar_id !== input.targetCalendarId
      const secondaryChanged = previous.secondary_calendar_id !== input.secondaryCalendarId

      const { error } = await supabase
        .from('app_events')
        .update({
          title: input.title,
          description: input.description,
          location: input.location,
          activity_type: input.activityType,
          assigned_profile_ids: input.assignedProfileIds,
          target_calendar_id: input.targetCalendarId,
          secondary_calendar_id: input.secondaryCalendarId,
          start_time: input.startIso,
          end_time: input.endIso,
          ...(primaryChanged ? { google_event_id: null, sync_status: 'draft', last_sync_error: null } : {}),
          ...(secondaryChanged ? { secondary_google_event_id: null, secondary_sync_status: null, secondary_last_sync_error: null } : {})
        })
        .eq('id', input.id)
      if (error) throw error

      if (primaryChanged && previous.google_event_id && previous.target_calendar_id) {
        const { error: unlinkError } = await supabase.functions.invoke('delete-google-calendar-event', {
          body: { calendar_id: previous.target_calendar_id, google_event_id: previous.google_event_id }
        })
        if (unlinkError) console.warn('delete-google-calendar-event unlink error (primary)', unlinkError)
      }
      if (secondaryChanged && previous.secondary_google_event_id && previous.secondary_calendar_id) {
        const { error: unlinkError } = await supabase.functions.invoke('delete-google-calendar-event', {
          body: { calendar_id: previous.secondary_calendar_id, google_event_id: previous.secondary_google_event_id }
        })
        if (unlinkError) console.warn('delete-google-calendar-event unlink error (secondary)', unlinkError)
      }

      if (input.attemptSync && (input.targetCalendarId || input.secondaryCalendarId)) {
        const { error: fnError } = await supabase.functions.invoke('create-google-calendar-event', {
          body: { app_event_id: input.id }
        })
        if (fnError) console.warn('create-google-calendar-event invoke error', fnError)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app_events'] })
      queryClient.invalidateQueries({ queryKey: ['events_cache'] })
    }
  })
}

/** Soft-deletes the local row first (instant UI feedback), then asks
 * delete-google-calendar-event to remove the linked Google event(s), if
 * any, on both calendar slots. */
export function useDeleteAppEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (appEventId: string) => {
      const { error } = await supabase
        .from('app_events')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', appEventId)
      if (error) throw error

      const { error: fnError } = await supabase.functions.invoke('delete-google-calendar-event', {
        body: { app_event_id: appEventId }
      })
      if (fnError) console.warn('delete-google-calendar-event invoke error', fnError)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['app_events'] })
      queryClient.invalidateQueries({ queryKey: ['events_cache'] })
    }
  })
}
