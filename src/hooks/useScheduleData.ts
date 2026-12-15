import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { DateTime } from 'luxon'
import { supabase } from '@/lib/supabase'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { isReferenceProfile, type Calendar, type HiddenCalendarEvent, type Profile } from '@/types/domain'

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
  /** True for events synced from a "reference" calendar (e.g. a school
   * calendar) -- these can be individually muted from EventDetailModal.
   * calendarId/googleEventId are only set alongside this, since hiding
   * needs both to record which calendar+occurrence (or title) to match. */
  hideable?: boolean
  calendarId?: string
  googleEventId?: string
}

function normalizeTitle(title: string): string {
  return title.trim().toLowerCase()
}

/** Loads events (Google-synced + app-created) for the household over
 * `rangeDays` days starting at `targetDate`, and flattens them into
 * per-profile columns, per PRD section 6. Defaults to a single day (the
 * kiosk/mobile daily board); the weekly grid passes rangeDays: 7. */
export function useScheduleData(
  householdId: string | null | undefined,
  timezone: string,
  profiles: Profile[],
  targetDate: DateTime,
  rangeDays = 1
) {
  const dayStart = targetDate.setZone(timezone).startOf('day')
  const dayEnd = dayStart.plus({ days: rangeDays })
  const rangeKey = `${dayStart.toISODate()}:${rangeDays}`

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
    queryKey: ['events_cache', householdId, rangeKey],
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
    queryKey: ['app_events', householdId, rangeKey],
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

  // Not date-scoped -- hide rules are a small, household-wide list rather
  // than something that varies per day.
  const hiddenEventsQuery = useQuery({
    queryKey: ['hidden_calendar_events', householdId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hidden_calendar_events')
        .select('*')
        .eq('household_id', householdId!)
      if (error) throw error
      return data as HiddenCalendarEvent[]
    },
    enabled: !!householdId
  })

  useRealtimeTable('events_cache', householdId, ['events_cache', householdId, rangeKey])
  useRealtimeTable('app_events', householdId, ['app_events', householdId, rangeKey])
  useRealtimeTable('hidden_calendar_events', householdId, ['hidden_calendar_events', householdId])

  const familyProfileIds = useMemo(
    () => profiles.filter((p) => p.profile_type === 'family_member').map((p) => p.id),
    [profiles]
  )
  const petProfileIds = useMemo(
    () => profiles.filter((p) => p.profile_type === 'pet').map((p) => p.id),
    [profiles]
  )
  const referenceProfileIds = useMemo(
    () => new Set(profiles.filter(isReferenceProfile).map((p) => p.id)),
    [profiles]
  )

  const events = useMemo<ScheduleEvent[]>(() => {
    const calendarsById = new Map((calendarsQuery.data ?? []).map((c) => [c.id, c]))
    const hiddenEvents = hiddenEventsQuery.data ?? []
    const hiddenByEventKey = new Set(
      hiddenEvents.filter((h) => h.match_type === 'event').map((h) => `${h.calendar_id}:${h.google_event_id}`)
    )
    const hiddenByTitleKey = new Set(
      hiddenEvents.filter((h) => h.match_type === 'title').map((h) => `${h.calendar_id}:${normalizeTitle(h.title!)}`)
    )
    // Google events that an app_events row created; the app_events row is
    // rendered instead, so any cached copy of the same event is skipped.
    const appOwnedEventKeys = new Set<string>()
    for (const row of appEventsQuery.data ?? []) {
      if (row.target_calendar_id && row.google_event_id) {
        appOwnedEventKeys.add(`${row.target_calendar_id}:${row.google_event_id}`)
      }
      if (row.secondary_calendar_id && row.secondary_google_event_id) {
        appOwnedEventKeys.add(`${row.secondary_calendar_id}:${row.secondary_google_event_id}`)
      }
    }
    const result: ScheduleEvent[] = []

    for (const row of eventsCacheQuery.data ?? []) {
      if (appOwnedEventKeys.has(`${row.calendar_id}:${row.google_event_id}`)) continue
      if (hiddenByEventKey.has(`${row.calendar_id}:${row.google_event_id}`)) continue
      if (hiddenByTitleKey.has(`${row.calendar_id}:${normalizeTitle(row.title)}`)) continue

      const calendar = calendarsById.get(row.calendar_id)
      const columnProfileIds = calendarColumns(calendar, row.profile_id, familyProfileIds, petProfileIds)
      const hideable = !!calendar?.profile_id && referenceProfileIds.has(calendar.profile_id)
      result.push({
        id: `cache:${row.id}`,
        title: row.title,
        location: row.location,
        startIso: row.start_time,
        endIso: row.end_time,
        isAllDay: row.is_all_day,
        columnProfileIds,
        origin: 'google',
        hideable,
        calendarId: hideable ? row.calendar_id : undefined,
        googleEventId: hideable ? row.google_event_id : undefined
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
  }, [
    eventsCacheQuery.data,
    appEventsQuery.data,
    calendarsQuery.data,
    hiddenEventsQuery.data,
    familyProfileIds,
    petProfileIds,
    referenceProfileIds
  ])

  return {
    events,
    isLoading:
      calendarsQuery.isLoading || eventsCacheQuery.isLoading || appEventsQuery.isLoading || hiddenEventsQuery.isLoading,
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
