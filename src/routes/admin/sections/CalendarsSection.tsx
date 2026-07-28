import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { useCalendars } from '@/hooks/useCalendars'
import { useUpdateCalendar } from '@/hooks/useUpdateCalendar'
import type { Calendar } from '@/types/domain'

export function CalendarsSection() {
  const { household, profiles } = useHousehold()
  const { calendars, isLoading } = useCalendars(household!.id)

  return (
    <div>
      <h2 className="mb-1 text-base font-semibold">Calendar mapping</h2>
      <p className="mb-4 text-sm text-slate-500">
        Paste each Google Calendar's ID (Settings → Integrate calendar → Calendar ID, in Google Calendar) to enable
        read/write sync for that column. Leave blank to keep it app-only.
      </p>
      {isLoading && <p className="text-sm text-slate-400">Loading…</p>}
      <div className="flex flex-col gap-3">
        {calendars.map((cal) => (
          <CalendarRow key={cal.id} calendar={cal} profileName={profiles.find((p) => p.id === cal.profile_id)?.display_name} />
        ))}
      </div>
    </div>
  )
}

function CalendarRow({ calendar, profileName }: { calendar: Calendar; profileName?: string }) {
  const { household } = useHousehold()
  const updateCalendar = useUpdateCalendar(household!.id)
  const [googleId, setGoogleId] = useState(calendar.google_calendar_id ?? '')
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    await updateCalendar.mutateAsync({
      id: calendar.id,
      patch: {
        google_calendar_id: googleId.trim() || null,
        is_enabled: googleId.trim().length > 0,
        can_read: true
      }
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">{calendar.display_name}</p>
          <p className="text-xs text-slate-400">
            {calendar.calendar_type}
            {profileName ? ` · ${profileName}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={calendar.can_write}
              onChange={(e) => updateCalendar.mutate({ id: calendar.id, patch: { can_write: e.target.checked } })}
            />
            Allow writes
          </label>
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${calendar.is_enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
          >
            {calendar.is_enabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        <input
          value={googleId}
          onChange={(e) => setGoogleId(e.target.value)}
          placeholder="e.g. yourname@gmail.com or a calendar ID"
          className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
        />
        <button
          onClick={handleSave}
          disabled={updateCalendar.isPending}
          className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {saved ? 'Saved ✓' : 'Save'}
        </button>
      </div>
    </div>
  )
}
