import { useMemo, useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { formatCompactTime } from '@/lib/timezone'
import { useRetryAppEventSync, useDeleteAppEvent, useCreateAppEvent } from '@/hooks/useCreateAppEvent'
import { useHideCalendarEvent } from '@/hooks/useHiddenCalendarEvents'
import { useCalendars } from '@/hooks/useCalendars'
import { AddActivityModal } from '@/components/AddActivityModal'
import { Avatar } from '@/components/Avatar'
import type { ScheduleEvent } from '@/hooks/useScheduleData'
import { isReferenceProfile, type ActivityType, type EventSource, type Profile } from '@/types/domain'

export function EventDetailModal({
  event,
  source,
  actingProfileId,
  onClose
}: {
  event: ScheduleEvent
  source: EventSource
  /** Attribution for actions taken from here (Hide, Copy to calendar) --
   * the same profile id kiosk/mobile already pass as createdByProfileId
   * elsewhere. */
  actingProfileId: string | null
  onClose: () => void
}) {
  const { household, profiles } = useHousehold()
  const timezone = household!.timezone
  const owners = event.columnProfileIds
    .map((id) => profiles.find((p) => p.id === id))
    .filter((p): p is Profile => !!p)
  const { calendars } = useCalendars(household!.id)
  const retrySync = useRetryAppEventSync()
  const deleteEvent = useDeleteAppEvent()
  const hideEvent = useHideCalendarEvent()
  const createEvent = useCreateAppEvent()
  const [retrying, setRetrying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [hiding, setHiding] = useState<'occurrence' | 'title' | null>(null)
  const [choosingHideScope, setChoosingHideScope] = useState(false)
  const [choosingCopyTarget, setChoosingCopyTarget] = useState(false)
  const [copyingCalendarId, setCopyingCalendarId] = useState<string | null>(null)
  const [copiedCalendarIds, setCopiedCalendarIds] = useState<Set<string>>(new Set())

  const canManage = event.origin === 'app' && !!event.appEventId

  // Copying only makes sense onto a real, syncable household calendar --
  // never back onto another read-only reference feed (there'd be nothing to
  // sync a copy into), and only ones an admin has actually mapped to Google
  // (per AddActivityModal's "no activity should live app-only" policy).
  const copyTargetCalendars = useMemo(() => {
    const referenceProfileIds = new Set(profiles.filter(isReferenceProfile).map((p) => p.id))
    return calendars.filter(
      (c) =>
        !!c.google_calendar_id &&
        (c.calendar_type === 'family' || c.calendar_type === 'individual' || c.calendar_type === 'pet') &&
        !(c.profile_id && referenceProfileIds.has(c.profile_id))
    )
  }, [calendars, profiles])

  async function handleHide(scope: 'occurrence' | 'title') {
    if (!event.calendarId || !actingProfileId) return
    setHiding(scope)
    try {
      await hideEvent.mutateAsync({
        householdId: household!.id,
        calendarId: event.calendarId,
        matchType: scope === 'occurrence' ? 'event' : 'title',
        googleEventId: scope === 'occurrence' ? event.googleEventId : undefined,
        title: event.title,
        hiddenByProfileId: actingProfileId
      })
      onClose()
    } finally {
      setHiding(null)
    }
  }

  async function handleCopy(calendarId: string) {
    if (!actingProfileId) return
    const calendar = copyTargetCalendars.find((c) => c.id === calendarId)
    if (!calendar) return
    setCopyingCalendarId(calendarId)
    try {
      const prefix = owners[0]?.display_name ?? 'GPFAA'
      const activityType: ActivityType =
        calendar.calendar_type === 'pet' ? 'pet' : calendar.calendar_type === 'individual' ? 'individual' : 'family'
      await createEvent.mutateAsync({
        householdId: household!.id,
        title: `${prefix}: ${event.title}`,
        description: event.description ?? null,
        location: event.location,
        activityType,
        assignedProfileIds: calendar.profile_id ? [calendar.profile_id] : [],
        targetCalendarId: calendar.id,
        secondaryCalendarId: null,
        startIso: event.startIso,
        endIso: event.endIso,
        timezone,
        createdByProfileId: actingProfileId,
        source,
        attemptSync: true
      })
      setCopiedCalendarIds((prev) => new Set(prev).add(calendarId))
    } finally {
      setCopyingCalendarId(null)
    }
  }

  async function handleRetry() {
    if (!event.appEventId) return
    setRetrying(true)
    try {
      await retrySync.mutateAsync(event.appEventId)
    } finally {
      setRetrying(false)
    }
  }

  async function handleDelete() {
    if (!event.appEventId) return
    setDeleting(true)
    try {
      await deleteEvent.mutateAsync(event.appEventId)
      onClose()
    } finally {
      setDeleting(false)
    }
  }

  if (editing) {
    return (
      <AddActivityModal source={source} createdByProfileId={null} editingAppEventId={event.appEventId} onClose={onClose} />
    )
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-80 rounded-xl border border-kiosk-border bg-kiosk-surface p-4"
      >
        <div className="mb-1 flex items-start justify-between gap-2">
          <h2 className="text-kiosk-base font-semibold">{event.title}</h2>
          {canManage && (
            <div className="flex shrink-0 gap-1">
              <button
                onClick={() => setEditing(true)}
                aria-label="Edit activity"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-kiosk-surfaceAlt text-kiosk-sm"
              >
                ✎
              </button>
              <button
                onClick={() => setConfirmingDelete(true)}
                aria-label="Delete activity"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-kiosk-surfaceAlt text-kiosk-sm"
              >
                🗑
              </button>
            </div>
          )}
          {event.hideable && actingProfileId && (
            <div className="flex shrink-0 gap-1">
              <button
                onClick={() => setChoosingCopyTarget(true)}
                aria-label="Copy to calendar"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-kiosk-surfaceAlt text-kiosk-sm"
              >
                📋
              </button>
              <button
                onClick={() => setChoosingHideScope(true)}
                aria-label="Hide this event"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-kiosk-surfaceAlt text-kiosk-sm"
              >
                🙈
              </button>
            </div>
          )}
        </div>
        <p className="mb-2 text-kiosk-sm text-kiosk-textMuted">
          {event.isAllDay
            ? 'All day'
            : `${formatCompactTime(event.startIso, timezone)} – ${formatCompactTime(event.endIso, timezone)}`}
        </p>
        {owners.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {owners.map((p) => (
              <span
                key={p.id}
                className="flex items-center gap-1 rounded-full bg-kiosk-surfaceAlt py-0.5 pl-0.5 pr-2 text-kiosk-xs"
              >
                <Avatar profile={p} size={16} />
                {p.display_name}
              </span>
            ))}
          </div>
        )}
        {event.location && <p className="mb-2 text-kiosk-sm">📍 {event.location}</p>}
        {event.description && <p className="mb-2 text-kiosk-sm text-kiosk-textMuted">{event.description}</p>}

        {event.origin === 'app' && event.syncStatus === 'failed' && (
          <div className="mb-3 rounded-md bg-red-900/40 p-2 text-kiosk-xs text-red-200">
            Could not sync this activity to Google Calendar. It was saved in the app and can be retried.
            {event.lastSyncError && <div className="mt-1 opacity-80">{event.lastSyncError}</div>}
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="mt-2 w-full rounded-md bg-red-800 py-1.5 text-kiosk-xs font-medium text-red-50 disabled:opacity-50"
            >
              {retrying ? 'Retrying…' : 'Retry sync'}
            </button>
          </div>
        )}
        {event.origin === 'app' && event.syncStatus === 'pending' && (
          <div className="mb-3 rounded-md bg-amber-900/40 p-2 text-kiosk-xs text-amber-200">
            Syncing to Google Calendar…
          </div>
        )}

        {choosingCopyTarget ? (
          <div className="mb-3 rounded-md bg-kiosk-surfaceAlt p-2.5">
            <p className="mb-2 text-kiosk-sm">Copy to which calendar?</p>
            {copyTargetCalendars.length === 0 ? (
              <p className="mb-2 text-kiosk-xs text-kiosk-textMuted">
                No calendars are set up to copy into yet. Ask your admin to map one in Admin &gt; Calendar mapping.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {copyTargetCalendars.map((c) => {
                  const copied = copiedCalendarIds.has(c.id)
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleCopy(c.id)}
                      disabled={copyingCalendarId !== null || copied}
                      className={`rounded-md border py-1.5 text-kiosk-xs disabled:opacity-50 ${
                        copied ? 'border-emerald-700 text-emerald-400' : 'border-kiosk-border'
                      }`}
                    >
                      {copied ? `Copied to ${c.display_name} ✓` : copyingCalendarId === c.id ? 'Copying…' : c.display_name}
                    </button>
                  )
                })}
              </div>
            )}
            <button
              onClick={() => setChoosingCopyTarget(false)}
              disabled={copyingCalendarId !== null}
              className="mt-1.5 w-full rounded-md py-1.5 text-kiosk-xs text-kiosk-textMuted"
            >
              Done
            </button>
          </div>
        ) : choosingHideScope ? (
          <div className="mb-3 rounded-md bg-kiosk-surfaceAlt p-2.5">
            <p className="mb-2 text-kiosk-sm">Hide this from the schedule?</p>
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => handleHide('occurrence')}
                disabled={hiding !== null}
                className="rounded-md border border-kiosk-border py-1.5 text-kiosk-xs disabled:opacity-50"
              >
                {hiding === 'occurrence' ? 'Hiding…' : 'Just this occurrence'}
              </button>
              <button
                onClick={() => handleHide('title')}
                disabled={hiding !== null}
                className="rounded-md border border-kiosk-border py-1.5 text-kiosk-xs disabled:opacity-50"
              >
                {hiding === 'title' ? 'Hiding…' : `Every event titled "${event.title}"`}
              </button>
              <button
                onClick={() => setChoosingHideScope(false)}
                disabled={hiding !== null}
                className="rounded-md py-1.5 text-kiosk-xs text-kiosk-textMuted"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : confirmingDelete ? (
          <div className="rounded-md bg-kiosk-surfaceAlt p-2.5">
            <p className="mb-2 text-kiosk-sm">Delete this activity?</p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmingDelete(false)}
                className="flex-1 rounded-md border border-kiosk-border py-1.5 text-kiosk-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-md bg-red-700 py-1.5 text-kiosk-xs font-medium text-white disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={onClose} className="mt-1 w-full rounded-md bg-sky-600 py-2 text-kiosk-sm font-medium">
            Close
          </button>
        )}
      </div>
    </div>
  )
}
