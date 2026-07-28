import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { supabase } from '@/lib/supabase'

export function SyncSection() {
  const { household } = useHousehold()
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<unknown>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSyncNow() {
    setRunning(true)
    setError(null)
    setResult(null)
    const { data, error } = await supabase.functions.invoke('sync-google-calendars', {
      body: { household_id: household!.id }
    })
    if (error) setError(error.message)
    else setResult(data)
    setRunning(false)
  }

  return (
    <div>
      <h2 className="mb-1 text-base font-semibold">Google Calendar sync</h2>
      <p className="mb-4 text-sm text-slate-500">
        Pulls events from every enabled, mapped Google Calendar into family-sync. Runs automatically every 10-15
        minutes, or trigger it manually below.
      </p>
      <button
        onClick={handleSyncNow}
        disabled={running}
        className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {running ? 'Syncing…' : 'Sync Now'}
      </button>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {result != null && (
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  )
}
