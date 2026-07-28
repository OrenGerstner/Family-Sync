import { useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { useOfflineQueue } from '@/context/OfflineQueueContext'
import { supabase } from '@/lib/supabase'

/** Single click reveals the last successful Google Calendar sync time.
 * Double click forces an immediate sync (same call as Admin's "Sync Now").
 */
export function SyncStatusControl() {
  const { household, refresh } = useHousehold()
  const { isOnline, pendingCount } = useOfflineQueue()
  const [showLastSync, setShowLastSync] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const label = !isOnline ? 'Offline' : syncing ? 'Syncing…' : pendingCount > 0 ? `Syncing… · ${pendingCount} pending` : 'Synced'
  const colorClass =
    !isOnline || pendingCount > 0
      ? 'bg-amber-900/50 text-amber-300'
      : 'bg-emerald-900/50 text-emerald-300'

  async function handleForceSync() {
    setSyncing(true)
    try {
      await supabase.functions.invoke('sync-google-calendars', { body: { household_id: household!.id } })
      await refresh()
    } finally {
      setSyncing(false)
    }
  }

  const lastSyncedLabel = household?.last_synced_at
    ? DateTime.fromISO(household.last_synced_at).setZone(household.timezone).toFormat('ccc h:mm a')
    : 'Never synced yet'

  return (
    <div className="relative">
      <button
        onClick={() => setShowLastSync((v) => !v)}
        onDoubleClick={handleForceSync}
        className={`rounded-full px-2 py-0.5 text-kiosk-xs ${colorClass}`}
        title="Click for last sync time, double-click to sync now"
      >
        {label}
      </button>
      {showLastSync && (
        <div
          className="absolute left-0 top-7 z-20 whitespace-nowrap rounded-lg border border-kiosk-border bg-kiosk-surface px-2.5 py-1.5 text-kiosk-xs shadow-xl"
          onClick={() => setShowLastSync(false)}
        >
          Last synced: {lastSyncedLabel}
        </div>
      )}
    </div>
  )
}
