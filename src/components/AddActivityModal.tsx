import { useEffect, useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { useCalendars } from '@/hooks/useCalendars'
import { useCreateAppEvent, useUpdateAppEvent, useAppEvent } from '@/hooks/useCreateAppEvent'
import { KioskTextField } from '@/components/keyboard/KioskTextField'
import { ShowKeyboardButton } from '@/components/keyboard/KeyboardProvider'
import type { ActivityType, EventSource } from '@/types/domain'

const ACTIVITY_TYPES: { value: ActivityType; label: string }[] = [
  { value: 'family', label: 'Family' },
  { value: 'individual', label: 'Individual' },
  { value: 'pet', label: 'Pet' },
  { value: 'project', label: 'Project' }
]

interface CalendarResolution {
  primaryCalendarId: string | null
  secondaryCalendarId: string | null
  summary: string | null
  error: string | null
}

export interface ActivityPrefill {
  /** Defaults the activity type -- 'pet' when the clicked column belongs to
   * a pet, 'individual' otherwise. */
  activityType: ActivityType
  /** The profile whose column was clicked, pre-selected under "who is this
   * for?". */
  assignedProfileId: string
  date: string
  startTime: string
  endTime: string
}

export function AddActivityModal({
  source,
  onClose,
  createdByProfileId,
  editingAppEventId,
  prefill,
  defaultDate
}: {
  source: EventSource
  onClose: () => void
  /** Explicit attribution override for callers outside kiosk mode (mobile
   * passes the signed-in user's own profile id; kiosk resolves its own via
   * KioskProfileContext internally through KioskAddActivityModal). Not used
   * when editing. */
  createdByProfileId: string | null
  /** When set, the modal opens in edit mode for this existing app_events
   * row instead of creating a new one -- same fields, same layout. */
  editingAppEventId?: string
  /** Initial field values for a freshly-opened create modal (e.g. clicking
   * an empty calendar cell). Ignored when editingAppEventId is set. */
  prefill?: ActivityPrefill
  /** Default date when opened without a cell-click prefill (e.g. the
   * toolbar "+ Add Activity" button) -- lets the kiosk default to whichever
   * day is currently being viewed instead of always today. Ignored when
   * prefill or editingAppEventId is set. */
  defaultDate?: string
}) {
  const isEditing = !!editingAppEventId
  const { household, profiles } = useHousehold()
  const { calendars } = useCalendars(household!.id)
  const createEvent = useCreateAppEvent()
  const updateEvent = useUpdateAppEvent()
  const { data: existingEvent, isLoading: loadingExisting } = useAppEvent(editingAppEventId)
  const timezone = household!.timezone

  const [activityType, setActivityType] = useState<ActivityType>(prefill?.activityType ?? 'family')
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [location, setLocation] = useState('')
  const [date, setDate] = useState(() => prefill?.date ?? defaultDate ?? DateTime.now().setZone(timezone).toISODate()!)
  const [startTime, setStartTime] = useState(prefill?.startTime ?? '09:00')
  const [endTime, setEndTime] = useState(prefill?.endTime ?? '10:00')
  const [assignedIds, setAssignedIds] = useState<string[]>(() => (prefill ? [prefill.assignedProfileId] : []))
  const [projectCalendarId, setProjectCalendarId] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [prefilled, setPrefilled] = useState(false)

  const familyProfiles = useMemo(() => profiles.filter((p) => p.profile_type === 'family_member'), [profiles])
  const petProfiles = useMemo(() => profiles.filter((p) => p.profile_type === 'pet'), [profiles])

  useEffect(() => {
    if (!existingEvent || prefilled) return
    const startDt = DateTime.fromISO(existingEvent.start_time, { zone: 'utc' }).setZone(timezone)
    const endDt = DateTime.fromISO(existingEvent.end_time, { zone: 'utc' }).setZone(timezone)
    setActivityType(existingEvent.activity_type as ActivityType)
    setTitle(existingEvent.title)
    setNotes(existingEvent.description ?? '')
    setLocation(existingEvent.location ?? '')
    setDate(startDt.toISODate() ?? '')
    setStartTime(startDt.toFormat('HH:mm'))
    setEndTime(endDt.toFormat('HH:mm'))
    setAssignedIds(existingEvent.assigned_profile_ids ?? [])
    setProjectCalendarId(existingEvent.target_calendar_id ?? '')
    setPrefilled(true)
  }, [existingEvent, prefilled, timezone])

  const isKiosk = source === 'kiosk'
  const assignableProfiles = activityType === 'pet' ? [...petProfiles, ...familyProfiles] : familyProfiles
  const projectCalendars = calendars.filter((c) => c.calendar_type === 'project' || c.calendar_type === 'family')

  function selectActivityType(type: ActivityType) {
    setActivityType(type)
    setProjectCalendarId('')
    // Pet activities always need the pet pre-selected (usually just one) --
    // someone still has to be picked to go with them.
    setAssignedIds(type === 'pet' ? petProfiles.map((p) => p.id) : [])
  }

  function toggleAssigned(id: string) {
    if (activityType === 'individual') {
      // Individual activities belong to exactly one person -- picking
      // someone else replaces the previous choice rather than adding to it.
      setAssignedIds([id])
      return
    }
    setAssignedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  // Every activity type resolves its own Google Calendar destination(s)
  // automatically -- no manual calendar picker for family/individual/pet,
  // per household policy: no activity should ever live "app only."
  const resolution = useMemo<CalendarResolution>(() => {
    if (activityType === 'family') {
      if (assignedIds.length < 2) {
        return { primaryCalendarId: null, secondaryCalendarId: null, summary: null, error: 'Pick at least two family members -- a family activity involves everyone it applies to.' }
      }
      const familyCal = calendars.find((c) => c.calendar_type === 'family')
      if (!familyCal?.google_calendar_id) {
        return { primaryCalendarId: null, secondaryCalendarId: null, summary: null, error: 'Family Calendar isn’t set up yet. Ask your admin to configure it in Admin > Calendar mapping.' }
      }
      return { primaryCalendarId: familyCal.id, secondaryCalendarId: null, summary: familyCal.display_name, error: null }
    }

    if (activityType === 'individual') {
      if (assignedIds.length !== 1) {
        return { primaryCalendarId: null, secondaryCalendarId: null, summary: null, error: 'Pick exactly one family member for an individual activity.' }
      }
      const personCal = calendars.find((c) => c.calendar_type === 'individual' && c.profile_id === assignedIds[0])
      if (!personCal?.google_calendar_id) {
        const person = profiles.find((p) => p.id === assignedIds[0])
        return {
          primaryCalendarId: null,
          secondaryCalendarId: null,
          summary: null,
          error: `${person?.display_name ?? 'This person'} doesn’t have a calendar mapped yet. Ask your admin to configure it in Admin > Calendar mapping.`
        }
      }
      return { primaryCalendarId: personCal.id, secondaryCalendarId: null, summary: personCal.display_name, error: null }
    }

    if (activityType === 'pet') {
      const petIds = assignedIds.filter((id) => profiles.find((p) => p.id === id)?.profile_type === 'pet')
      const humanIds = assignedIds.filter((id) => profiles.find((p) => p.id === id)?.profile_type === 'family_member')
      if (petIds.length === 0) {
        return { primaryCalendarId: null, secondaryCalendarId: null, summary: null, error: 'Pick which pet this is for.' }
      }
      if (humanIds.length === 0) {
        const petName = profiles.find((p) => p.id === petIds[0])?.display_name ?? 'Your pet'
        return {
          primaryCalendarId: null,
          secondaryCalendarId: null,
          summary: null,
          error: `Pick at least one family member to go with ${petName} -- pets can’t go to appointments alone.`
        }
      }
      const petCal = calendars.find((c) => c.calendar_type === 'pet' && c.profile_id === petIds[0])
      const humanCal = calendars.find((c) => c.calendar_type === 'individual' && c.profile_id === humanIds[0])
      if (!petCal?.google_calendar_id || !humanCal?.google_calendar_id) {
        return {
          primaryCalendarId: null,
          secondaryCalendarId: null,
          summary: null,
          error: 'A calendar isn’t mapped yet for this pet or family member. Ask your admin to configure it in Admin > Calendar mapping.'
        }
      }
      return {
        primaryCalendarId: petCal.id,
        secondaryCalendarId: humanCal.id,
        summary: `${petCal.display_name} + ${humanCal.display_name}`,
        error: null
      }
    }

    // project: the one type that still uses a manual picker.
    if (!projectCalendarId) {
      return {
        primaryCalendarId: null,
        secondaryCalendarId: null,
        summary: null,
        error: projectCalendars.length === 0 ? 'No calendar is set up for projects yet. Ask your admin to map one in Admin > Calendar mapping.' : null
      }
    }
    const cal = calendars.find((c) => c.id === projectCalendarId)
    return { primaryCalendarId: projectCalendarId, secondaryCalendarId: null, summary: cal?.display_name ?? null, error: null }
  }, [activityType, assignedIds, calendars, profiles, projectCalendarId, projectCalendars.length])

  async function handleSubmit() {
    setError(null)
    if (!title.trim()) return setError('Give this activity a title.')
    if (!isEditing && !createdByProfileId) return setError('Pick who is creating this activity.')
    if (resolution.error) return setError(resolution.error)
    if (activityType === 'project' && !resolution.primaryCalendarId) return setError('Choose a calendar for this activity.')

    const startIso = DateTime.fromISO(`${date}T${startTime}`, { zone: timezone }).toUTC().toISO()
    const endIso = DateTime.fromISO(`${date}T${endTime}`, { zone: timezone }).toUTC().toISO()
    if (!startIso || !endIso) return setError('Invalid date or time.')
    if (endIso <= startIso) return setError('End time must be after start time.')

    setSubmitting(true)
    try {
      if (isEditing) {
        await updateEvent.mutateAsync({
          id: editingAppEventId!,
          title: title.trim(),
          description: notes.trim() || null,
          location: location.trim() || null,
          activityType,
          assignedProfileIds: assignedIds,
          targetCalendarId: resolution.primaryCalendarId,
          secondaryCalendarId: resolution.secondaryCalendarId,
          startIso,
          endIso,
          attemptSync: true
        })
      } else {
        await createEvent.mutateAsync({
          householdId: household!.id,
          title: title.trim(),
          description: notes.trim() || null,
          location: location.trim() || null,
          activityType,
          assignedProfileIds: assignedIds,
          targetCalendarId: resolution.primaryCalendarId,
          secondaryCalendarId: resolution.secondaryCalendarId,
          startIso,
          endIso,
          timezone,
          createdByProfileId: createdByProfileId!,
          source,
          attemptSync: true
        })
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save activity.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = isKiosk
    ? 'rounded-lg border border-kiosk-border bg-kiosk-surfaceAlt px-3 py-2.5 text-kiosk-base outline-none'
    : 'rounded-lg border border-slate-300 px-3 py-2.5 text-base outline-none'
  const mutedClass = isKiosk ? 'text-kiosk-textMuted' : 'text-slate-500'

  if (isEditing && loadingExisting) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60">
        <p className={isKiosk ? 'text-kiosk-text' : 'text-slate-500'}>Loading activity…</p>
      </div>
    )
  }

  const whoLabel = activityType === 'pet' ? 'Which pet, and who is taking them?' : 'Who is this for?'

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/60 pb-56 pt-6" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-2xl border p-4 ${isKiosk ? 'border-kiosk-border bg-kiosk-surface text-kiosk-text' : 'border-slate-200 bg-white text-slate-900'}`}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{isEditing ? 'Edit Activity' : 'Add Activity'}</h2>
          {isKiosk && <ShowKeyboardButton />}
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex gap-1.5">
            {ACTIVITY_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => selectActivityType(t.value)}
                className={`flex-1 rounded-lg py-2 text-sm font-medium ${
                  activityType === t.value
                    ? 'bg-sky-600 text-white'
                    : isKiosk
                      ? 'bg-kiosk-surfaceAlt text-kiosk-textMuted'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {isKiosk ? (
            <KioskTextField value={title} onChange={setTitle} placeholder="Activity title" className={inputClass} />
          ) : (
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Activity title"
              className={inputClass}
            />
          )}

          {isKiosk ? (
            <KioskTextField value={location} onChange={setLocation} placeholder="Location (optional)" className={inputClass} />
          ) : (
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
              className={inputClass}
            />
          )}

          <div className="flex gap-2">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputClass} flex-1`} />
          </div>
          <div className="flex gap-2">
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={`${inputClass} flex-1`}
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className={`${inputClass} flex-1`}
            />
          </div>

          <div>
            <p className={`mb-1 text-xs ${mutedClass}`}>{whoLabel}</p>
            <div className="flex flex-wrap gap-1.5">
              {assignableProfiles.map((p) => (
                <button
                  key={p.id}
                  onClick={() => toggleAssigned(p.id)}
                  className={`rounded-full px-3 py-1.5 text-sm ${
                    assignedIds.includes(p.id)
                      ? 'bg-sky-600 text-white'
                      : isKiosk
                        ? 'bg-kiosk-surfaceAlt text-kiosk-textMuted'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {p.display_name}
                </button>
              ))}
            </div>
          </div>

          {activityType === 'project' ? (
            <div>
              <select
                value={projectCalendarId}
                onChange={(e) => setProjectCalendarId(e.target.value)}
                className={`${inputClass} w-full`}
              >
                <option value="" disabled>
                  Choose a calendar…
                </option>
                {projectCalendars.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.display_name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className={`rounded-lg border px-3 py-2 text-sm ${isKiosk ? 'border-kiosk-border bg-kiosk-surfaceAlt' : 'border-slate-200 bg-slate-50'}`}>
              {resolution.summary ? (
                <span>
                  Syncs to <span className="font-medium">{resolution.summary}</span>
                </span>
              ) : (
                <span className={mutedClass}>{resolution.error ?? 'Pick who this is for to see where it will sync.'}</span>
              )}
            </div>
          )}

          {isKiosk ? (
            <KioskTextField value={notes} onChange={setNotes} placeholder="Notes (optional)" multiline className={inputClass} />
          ) : (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              rows={2}
              className={inputClass}
            />
          )}

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="mt-1 flex gap-2">
            <button
              onClick={onClose}
              className={`flex-1 rounded-lg py-2.5 text-sm font-medium ${isKiosk ? 'border border-kiosk-border' : 'border border-slate-300'}`}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 rounded-lg bg-sky-600 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {submitting ? 'Saving…' : isEditing ? 'Save Changes' : 'Save Activity'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
