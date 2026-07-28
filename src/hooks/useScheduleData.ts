import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { DateTime } from 'luxon'
import { supabase } from '@/lib/supabase'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import type { Calendar, Profile } from '@/types/domain'

export interface ScheduleEvent {
  id: string
  title: string
  description?: string | null
  location: string | null
  startIso: string
  endIso: string
  isAllDay: boolean
  columnProfileIds: string[]
  origin: 'google' | 'app'
  syncStatus?: string
  lastSyncError?: string | null
  appEventId?: string
}

/** Loads a given day's events (Google-synced + app-created) for the
 * household and flattens them into per-profile columns, per PRD section 6.
 * `targetDate` defaults to "now" but the kiosk's date navigation can pass
 * any day to browse. */
export function useScheduleData(
  householdId: string | null | undefined,
  timezone: string,
  profiles: Profile[],
  targetDate: DateTime
) {
  const dayStart = targetDate.setZone(timezone).startOf('day')
  const dayEnd = dayStart.plus({ days: 1 })

  const calendarsQuery = useQuery({
    queryKey: ['calendars', householdId],
    queryFn: async () => {
      const { data, error } = await supabase.from('calendars').select('*').eq('household_id', householdId!)
      if (error) throw error
      return data as Calendar[]
    },
    enabled: !!householdId
  })

  const eventsCacheQuery = useQuery({
    queryKey: ['events_cache', householdId, dayStart.toISODate()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('events_cache')
        .select('*')
        .eq('household_id', householdId!)
        .neq('status', 'cancelled')
        .lt('start_time', dayEnd.toISO()!)
        .gt('end_time', dayStart.toISO()!)
      if (error) throw error
      return data
    },
    enabled: !!householdId
  })

  const appEventsQuery = useQuery({
    queryKey: ['app_events', householdId, dayStart.toISODate()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('app_events')
        .select('*')
        .eq('household_id', householdId!)
        .is('deleted_at', null)
        .lt('start_time', dayEnd.toISO()!)
        .gt('end_time', dayStart.toISO()!)
      if (error) throw error
      return data
    },
    enabled: !!householdId
  })

  useRealtimeTable('events_cache', householdId, ['events_cache', householdId, dayStart.toISODate()])
  useRealtimeTable('app_events', householdId, ['app_events', householdId, dayStart.toISODate()])

  const familyProfileIds = useMemo(
    () => profiles.filter((p) => p.profile_type === 'family_member').map((p) => p.id),
    [profiles]
  )
  const petProfileIds = useMemo(
    () => profiles.filter((p) => p.profile_type === 'pet').map((p) => p.id),
    [profiles]
  )

  const events = useMemo<ScheduleEvent[]>(() => {
    const calendarsById = new Map((calendarsQuery.data ?? []).map((c) => [c.id, c]))
    const result: ScheduleEvent[] = []

    for (const row of eventsCacheQuery.data ?? []) {
      const calendar = calendarsById.get(row.calendar_id)
      const columnProfileIds = calendarColumns(calendar, row.profile_id, familyProfileIds, petProfileIds)
      result.push({
        id: `cache:${row.id}`,
        title: row.title,
        location: row.location,
        startIso: row.start_time,
        endIso: row.end_time,
        isAllDay: row.is_all_day,
        columnProfileIds,
        origin: 'google'
      })
    }

    for (const row of appEventsQuery.data ?? []) {
      const columnProfileIds = appEventColumns(row.activity_type, row.assigned_profile_ids, familyProfileIds, petProfileIds)
      result.push({
        id: `app:${row.id}`,
        title: row.title,
        description: row.description,
        location: row.location,
        startIso: row.start_time,
        endIso: row.end_time,
        isAllDay: false,
        columnProfileIds,
        origin: 'app',
        syncStatus: row.sync_status,
        lastSyncError: row.last_sync_error,
        appEventId: row.id
      })
    }

    return result.sort((a, b) => a.startIso.localeCompare(b.startIso))
  }, [eventsCacheQuery.data, appEventsQuery.data, calendarsQuery.data, familyProfileIds, petProfileIds])

  return {
    events,
    isLoading: calendarsQuery.isLoading || eventsCacheQuery.isLoading || appEventsQuery.isLoading,
    calendars: calendarsQuery.data ?? []
  }
}

function calendarColumns(
  calendar: Calendar | undefined,
  eventProfileId: string | null,
  familyProfileIds: string[],
  petProfileIds: string[]
): string[] {
  if (!calendar) return eventProfileId ? [eventProfileId] : []
  switch (calendar.calendar_type) {
    case 'family':
      return familyProfileIds
    case 'individual':
      return calendar.profile_id ? [calendar.profile_id] : []
    case 'pet':
      return calendar.profile_id ? [calendar.profile_id] : petProfileIds
    case 'project':
      return eventProfileId ? [eventProfileId] : []
    default:
      return []
  }
}

function appEventColumns(
  activityType: string,
  assignedProfileIds: string[],
  familyProfileIds: string[],
  petProfileIds: string[]
): string[] {
  if (assignedProfileIds && assignedProfileIds.length > 0) return assignedProfileIds
  if (activityType === 'family') return familyProfileIds
  if (activityType === 'pet') return petProfileIds
  return []
}
