import { useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { useScheduleData, type ScheduleEvent } from '@/hooks/useScheduleData'
import { Avatar } from '@/components/Avatar'
import { formatCompactTime } from '@/lib/timezone'
import { layoutDayEvents } from '@/lib/calendarLayout'
import { EventDetailModal } from '@/routes/kiosk/EventDetailModal'
import { AddActivityModal, type ActivityPrefill } from '@/components/AddActivityModal'
import { isReferenceProfile, type EventSource, type Profile } from '@/types/domain'

export const DEFAULT_START_HOUR = 7
export const DEFAULT_END_HOUR = 21
export const PX_PER_MINUTE = 1
export const MIN_EVENT_HEIGHT_PX = 18

export function ParallelCalendar({
  selectedDate,
  source,
  createdByProfileId,
  visibleProfileIds
}: {
  selectedDate: DateTime
  /** Attribution for activities created/edited from this grid -- kiosk
   * passes the currently active kiosk profile, mobile passes the signed-in
   * user's own profile. */
  source: EventSource
  createdByProfileId: string | null
  /** Restricts which profiles' columns render, e.g. mobile's "just me plus
   * whoever I've toggled on" view. Omit to show every active profile
   * (kiosk's always-show-everyone board). */
  visibleProfileIds?: string[]
}) {
  const { household, profiles } = useHousehold()
  const timezone = household!.timezone
  const columns = useMemo(
    () =>
      [...profiles]
        .filter((p) => p.is_active)
        .filter((p) => !visibleProfileIds || visibleProfileIds.includes(p.id))
        .sort((a, b) => a.sort_order - b.sort_order),
    [profiles, visibleProfileIds]
  )
  const { events, isLoading } = useScheduleData(household!.id, timezone, profiles, selectedDate)
  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(null)
  const [quickAddPrefill, setQuickAddPrefill] = useState<ActivityPrefill | null>(null)
  const isToday = selectedDate.hasSame(DateTime.now().setZone(timezone), 'day')

  const dayStart = selectedDate.setZone(timezone).startOf('day')

  function handleEmptyCellClick(e: React.MouseEvent<HTMLDivElement>, profile: Profile) {
    // A reference-calendar column (e.g. a school calendar) is a read-only
    // synced feed, not a person -- nothing can be quick-added "for" it.
    if (isReferenceProfile(profile)) return
    const rect = e.currentTarget.getBoundingClientRect()
    const offsetMinutes = (e.clientY - rect.top) / PX_PER_MINUTE
    const clickedHourStart = Math.floor((timelineStartMinutes + offsetMinutes) / 60) * 60
    const cellStart = dayStart.plus({ minutes: clickedHourStart })
    const cellEnd = cellStart.plus({ hours: 1 })
    setQuickAddPrefill({
      activityType: profile.profile_type === 'pet' ? 'pet' : 'individual',
      assignedProfileId: profile.id,
      date: cellStart.toISODate()!,
      startTime: cellStart.toFormat('HH:mm'),
      endTime: cellEnd.toFormat('HH:mm')
    })
  }

  const { hours, allDayEvents, timelineStartMinutes, timelineHeightPx, layoutByColumn } = useMemo(() => {
    const allDay = events.filter((e) => e.isAllDay)
    const timed = events.filter((e) => !e.isAllDay)

    let minMinutes = DEFAULT_START_HOUR * 60
    let maxMinutes = DEFAULT_END_HOUR * 60
    const withMinutes = timed.map((e) => {
      const startMinutes = DateTime.fromISO(e.startIso, { zone: 'utc' }).setZone(timezone).diff(dayStart, 'minutes').minutes
      const endMinutes = DateTime.fromISO(e.endIso, { zone: 'utc' }).setZone(timezone).diff(dayStart, 'minutes').minutes
      minMinutes = Math.min(minMinutes, Math.floor(startMinutes / 60) * 60)
      maxMinutes = Math.max(maxMinutes, Math.ceil(endMinutes / 60) * 60)
      return { event: e, startMinutes, endMinutes }
    })

    const hoursArr: number[] = []
    for (let m = minMinutes; m < maxMinutes; m += 60) hoursArr.push(m / 60)

    const byColumn = new Map<string, { event: ScheduleEvent; top: number; height: number; left: string; width: string }[]>()
    for (const col of columns) {
      const colEvents = withMinutes.filter(({ event }) => event.columnProfileIds.includes(col.id))
      const positioned = layoutDayEvents(
        colEvents.map(({ event, startMinutes, endMinutes }) => ({ id: event.id, startMinutes, endMinutes })),
        minMinutes,
        PX_PER_MINUTE,
        MIN_EVENT_HEIGHT_PX
      )
      const positionedById = new Map(positioned.map((p) => [p.id, p]))
      byColumn.set(
        col.id,
        colEvents.map(({ event }) => {
          const p = positionedById.get(event.id)!
          return {
            event,
            top: p.top,
            height: p.height,
            left: `${(p.colIndex / p.colCount) * 100}%`,
            width: `${100 / p.colCount}%`
          }
        })
      )
    }

    return {
      hours: hoursArr,
      allDayEvents: allDay,
      timelineStartMinutes: minMinutes,
      timelineHeightPx: (maxMinutes - minMinutes) * PX_PER_MINUTE,
      layoutByColumn: byColumn
    }
  }, [events, timezone, columns, dayStart])

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* Header and All-day rows live inside the same scrolling container
            as the timed grid below (just pinned via sticky) so all three
            share identical column widths -- keeping them as separate
            siblings outside the scroll area let the vertical scrollbar
            shrink only the timed grid's columns, misaligning everything. */}
        <div className="sticky top-0 z-10 bg-kiosk-bg">
          <div
            className="grid border-b border-kiosk-border bg-kiosk-surface"
            style={{ gridTemplateColumns: `44px repeat(${columns.length}, 1fr)` }}
          >
            <div />
            {columns.map((p) => (
              <div key={p.id} className="flex items-center gap-1.5 border-l border-kiosk-border px-1.5 py-1">
                <Avatar profile={p} size={20} />
                <span className="truncate text-kiosk-xs font-medium" style={{ color: p.color }}>
                  {p.display_name}
                </span>
              </div>
            ))}
          </div>

          {allDayEvents.length > 0 && (
            <div
              className="grid border-b border-kiosk-border bg-kiosk-bg"
              style={{ gridTemplateColumns: `44px repeat(${columns.length}, 1fr)` }}
            >
              <div className="px-1 py-1 text-kiosk-xs text-kiosk-textMuted">All day</div>
              {columns.map((p) => (
                <div key={p.id} className="flex flex-col gap-0.5 border-l border-kiosk-border p-1">
                  {allDayEvents
                    .filter((e) => e.columnProfileIds.includes(p.id))
                    .map((e) => (
                      <EventPill key={e.id} event={e} onTap={() => setSelectedEvent(e)} />
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="relative grid" style={{ gridTemplateColumns: `44px repeat(${columns.length}, 1fr)`, height: timelineHeightPx }}>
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
          {columns.map((p) => (
            <div
              key={p.id}
              className="relative border-l border-kiosk-border"
              style={{ height: timelineHeightPx }}
              onClick={(e) => handleEmptyCellClick(e, p)}
            >
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="absolute inset-x-0 border-b border-kiosk-border"
                  style={{ top: (hour * 60 - timelineStartMinutes) * PX_PER_MINUTE }}
                />
              ))}
              {(layoutByColumn.get(p.id) ?? []).map(({ event, top, height, left, width }) => (
                <div key={event.id} className="absolute box-border p-px" style={{ top, height, left, width }}>
                  <EventPill event={event} timezone={timezone} onTap={() => setSelectedEvent(event)} fill />
                </div>
              ))}
            </div>
          ))}
        </div>
        {!isLoading && events.length === 0 && (
          <p className="p-4 text-center text-kiosk-sm text-kiosk-textMuted">
            Nothing scheduled {isToday ? 'today' : `on ${selectedDate.toFormat('cccc, LLLL d')}`}.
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
      {quickAddPrefill && (
        <AddActivityModal
          source={source}
          createdByProfileId={createdByProfileId}
          prefill={quickAddPrefill}
          onClose={() => setQuickAddPrefill(null)}
        />
      )}
    </div>
  )
}

/** Exported for WeeklyCalendar, which merges every visible person's events
 * into one column per day and needs to tell them apart by color instead of
 * by which column they're in. */
export function EventPill({
  event,
  timezone,
  onTap,
  fill,
  color
}: {
  event: ScheduleEvent
  timezone?: string
  onTap: () => void
  fill?: boolean
  /** Per-owning-profile tint, e.g. for the weekly grid's merged day columns.
   * Omit to keep the daily board's uniform sky-blue pill (each column
   * already identifies "whose event" there, so color-coding is redundant). */
  color?: string
}) {
  const label = timezone ? `${formatCompactTime(event.startIso, timezone)} ${event.title}` : event.title
  const failed = event.origin === 'app' && event.syncStatus === 'failed'
  const style = color && !failed ? { backgroundColor: `${color}40`, borderLeft: `3px solid ${color}` } : undefined
  return (
    // Native <button> elements center their content vertically by default
    // in most browsers -- explicit flex + items-start overrides that so
    // text in taller (longer-duration) event boxes stays pinned to the top
    // instead of floating in the middle.
    <button
      onClick={(e) => {
        // Stop the click from bubbling up to the column's empty-cell
        // handler, which would otherwise also open the Add Activity modal.
        e.stopPropagation()
        onTap()
      }}
      style={style}
      className={`flex items-start overflow-hidden rounded px-1 py-0.5 text-left text-kiosk-xs leading-tight ${
        fill ? 'h-full w-full' : ''
      } ${failed ? 'bg-red-900/60 text-red-200' : color ? 'text-kiosk-text' : 'bg-sky-900/60 text-sky-100'}`}
      title={event.title}
    >
      <span className="w-full truncate">
        {label}
        {failed && ' ⚠'}
      </span>
    </button>
  )
}

export function formatHourLabel(hour: number): string {
  const h = hour % 24
  const period = h < 12 ? 'AM' : 'PM'
  const displayHour = h % 12 === 0 ? 12 : h % 12
  return `${displayHour} ${period}`
}
