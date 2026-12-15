import { useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { useScheduleData, type ScheduleEvent } from '@/hooks/useScheduleData'
import { layoutDayEvents } from '@/lib/calendarLayout'
import { startOfWeek } from '@/lib/timezone'
import { EventDetailModal } from '@/routes/kiosk/EventDetailModal'
import {
  DEFAULT_START_HOUR,
  DEFAULT_END_HOUR,
  PX_PER_MINUTE,
  MIN_EVENT_HEIGHT_PX,
  EventPill,
  formatHourLabel
} from '@/routes/kiosk/ParallelCalendar'
import type { EventSource, Profile } from '@/types/domain'

const SHARED_EVENT_COLOR = '#64748b'

/** A 7-day-wide sibling of ParallelCalendar: instead of one column per
 * person for a single day, every visible person's events are merged into
 * one column per day of the week, told apart by a per-owner color tint
 * (see EventPill's `color` prop) instead of by column. There's no
 * quick-add-by-tapping-an-empty-cell here -- unlike a daily column, a
 * day-column has no single "owner" to assign a new activity to. */
export function WeeklyCalendar({
  selectedDate,
  source,
  createdByProfileId,
  visibleProfileIds
}: {
  selectedDate: DateTime
  source: EventSource
  createdByProfileId: string | null
  visibleProfileIds?: string[]
}) {
  const { household, profiles } = useHousehold()
  const timezone = household!.timezone
  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(null)

  const profilesById = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles])
  const visibleProfileIdSet = useMemo(
    () => (visibleProfileIds ? new Set(visibleProfileIds) : null),
    [visibleProfileIds]
  )

  const weekStart = useMemo(() => startOfWeek(selectedDate.setZone(timezone)), [selectedDate, timezone])

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => weekStart.plus({ days: i })), [weekStart])

  const { events, isLoading } = useScheduleData(household!.id, timezone, profiles, weekStart, 7)

  const visibleEvents = useMemo(
    () =>
      visibleProfileIdSet
        ? events.filter((e) => e.columnProfileIds.some((id) => visibleProfileIdSet.has(id)))
        : events,
    [events, visibleProfileIdSet]
  )

  const { hours, timelineStartMinutes, timelineHeightPx, allDayByDay, layoutByDay } = useMemo(() => {
    let minMinutes = DEFAULT_START_HOUR * 60
    let maxMinutes = DEFAULT_END_HOUR * 60

    const allDayByDay = new Map<string, ScheduleEvent[]>()
    const timedByDay = new Map<string, { event: ScheduleEvent; startMinutes: number; endMinutes: number }[]>()
    for (const day of days) {
      allDayByDay.set(day.toISODate()!, [])
      timedByDay.set(day.toISODate()!, [])
    }

    for (const event of visibleEvents) {
      if (event.isAllDay) {
        const evStart = DateTime.fromISO(event.startIso, { zone: 'utc' }).setZone(timezone)
        const evEnd = DateTime.fromISO(event.endIso, { zone: 'utc' }).setZone(timezone)
        for (const day of days) {
          const key = day.toISODate()!
          if (evStart < day.plus({ days: 1 }) && evEnd > day) allDayByDay.get(key)!.push(event)
        }
        continue
      }

      const evStart = DateTime.fromISO(event.startIso, { zone: 'utc' }).setZone(timezone)
      const dayKey = evStart.toISODate()!
      if (!timedByDay.has(dayKey)) continue
      const dayStart = evStart.startOf('day')
      const startMinutes = evStart.diff(dayStart, 'minutes').minutes
      const endMinutes = DateTime.fromISO(event.endIso, { zone: 'utc' }).setZone(timezone).diff(dayStart, 'minutes').minutes
      minMinutes = Math.min(minMinutes, Math.floor(startMinutes / 60) * 60)
      maxMinutes = Math.max(maxMinutes, Math.ceil(endMinutes / 60) * 60)
      timedByDay.get(dayKey)!.push({ event, startMinutes, endMinutes })
    }

    const hoursArr: number[] = []
    for (let m = minMinutes; m < maxMinutes; m += 60) hoursArr.push(m / 60)

    const layoutByDay = new Map<string, { event: ScheduleEvent; top: number; height: number; left: string; width: string }[]>()
    for (const day of days) {
      const key = day.toISODate()!
      const dayEvents = timedByDay.get(key) ?? []
      const positioned = layoutDayEvents(
        dayEvents.map(({ event, startMinutes, endMinutes }) => ({ id: event.id, startMinutes, endMinutes })),
        minMinutes,
        PX_PER_MINUTE,
        MIN_EVENT_HEIGHT_PX
      )
      const positionedById = new Map(positioned.map((p) => [p.id, p]))
      layoutByDay.set(
        key,
        dayEvents.map(({ event }) => {
          const p = positionedById.get(event.id)!
          return { event, top: p.top, height: p.height, left: `${(p.colIndex / p.colCount) * 100}%`, width: `${100 / p.colCount}%` }
        })
      )
    }

    return {
      hours: hoursArr,
      timelineStartMinutes: minMinutes,
      timelineHeightPx: (maxMinutes - minMinutes) * PX_PER_MINUTE,
      allDayByDay,
      layoutByDay
    }
  }, [visibleEvents, timezone, days])

  const today = DateTime.now().setZone(timezone).startOf('day')

  function colorFor(event: ScheduleEvent): string {
    const owners = event.columnProfileIds.map((id) => profilesById.get(id)).filter((p): p is Profile => !!p)
    return owners.length === 1 ? owners[0].color : SHARED_EVENT_COLOR
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-kiosk-bg">
          <div
            className="grid border-b border-kiosk-border bg-kiosk-surface"
            style={{ gridTemplateColumns: `44px repeat(7, 1fr)` }}
          >
            <div />
            {days.map((day) => (
              <div
                key={day.toISODate()}
                className={`flex flex-col items-center border-l border-kiosk-border px-1 py-1 ${
                  day.hasSame(today, 'day') ? 'bg-sky-900/30' : ''
                }`}
              >
                <span className="text-kiosk-xs font-medium">{day.toFormat('ccc')}</span>
                <span className="text-kiosk-xs text-kiosk-textMuted">{day.toFormat('d')}</span>
              </div>
            ))}
          </div>

          <div
            className="grid border-b border-kiosk-border bg-kiosk-bg"
            style={{ gridTemplateColumns: `44px repeat(7, 1fr)` }}
          >
            <div className="px-1 py-1 text-kiosk-xs text-kiosk-textMuted">All day</div>
            {days.map((day) => (
              <div key={day.toISODate()} className="flex flex-col gap-0.5 border-l border-kiosk-border p-1">
                {(allDayByDay.get(day.toISODate()!) ?? []).map((e) => (
                  <EventPill key={`${day.toISODate()}:${e.id}`} event={e} color={colorFor(e)} onTap={() => setSelectedEvent(e)} />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="relative grid" style={{ gridTemplateColumns: `44px repeat(7, 1fr)`, height: timelineHeightPx }}>
          <div className="relative" style={{ height: timelineHeightPx }}>
            {hours.map((hour) => (
              <div
                key={hour}
                className="absolute inset-x-0 px-1 text-right text-kiosk-xs text-kiosk-textMuted"
                style={{ top: (hour * 60 - timelineStartMinutes) * PX_PER_MINUTE - 6 }}
              >
                {formatHourLabel(hour)}
              </div>
            ))}
          </div>
          {days.map((day) => (
            <div key={day.toISODate()} className="relative border-l border-kiosk-border" style={{ height: timelineHeightPx }}>
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="absolute inset-x-0 border-b border-kiosk-border"
                  style={{ top: (hour * 60 - timelineStartMinutes) * PX_PER_MINUTE }}
                />
              ))}
              {(layoutByDay.get(day.toISODate()!) ?? []).map(({ event, top, height, left, width }) => (
                <div key={event.id} className="absolute box-border p-px" style={{ top, height, left, width }}>
                  <EventPill event={event} timezone={timezone} color={colorFor(event)} onTap={() => setSelectedEvent(event)} fill />
                </div>
              ))}
            </div>
          ))}
        </div>
        {!isLoading && visibleEvents.length === 0 && (
          <p className="p-4 text-center text-kiosk-sm text-kiosk-textMuted">
            Nothing scheduled the week of {weekStart.toFormat('LLLL d')}.
          </p>
        )}
      </div>

      {selectedEvent && (
        <EventDetailModal
          event={events.find((e) => e.id === selectedEvent.id) ?? selectedEvent}
          source={source}
          actingProfileId={createdByProfileId}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  )
}
