import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { supabase } from '@/lib/supabase'

const COMMON_TIMEZONES = [
  'America/Chicago',
  'America/New_York',
  'America/Denver',
  'America/Los_Angeles',
  'America/Phoenix',
  'America/Anchorage',
  'Pacific/Honolulu'
]

export function HouseholdSection() {
  const { household, refresh } = useHousehold()
  const [name, setName] = useState(household!.name)
  const [timezone, setTimezone] = useState(household!.timezone)
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    const { error } = await supabase
      .from('households')
      .update({ name: name.trim(), timezone })
      .eq('id', household!.id)
    if (!error) {
      await refresh()
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    }
  }

  return (
    <div>
      <h2 className="mb-1 text-base font-semibold">Household</h2>
      <p className="mb-4 text-sm text-slate-500">
        The timezone controls the household's "day" boundary -- used for the Daily Pill reset and the kiosk
        schedule view.
      </p>

      <div className="flex max-w-sm flex-col gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Household name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
          />
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Timezone</span>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </label>

        <button onClick={handleSave} className="rounded-md bg-sky-600 px-3 py-1.5 text-sm font-medium text-white">
          {saved ? 'Saved ✓' : 'Save'}
        </button>
      </div>
    </div>
  )
}
