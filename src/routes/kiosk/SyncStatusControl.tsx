import { useState } from 'react'
import { DateTime } from 'luxon'
import { useQuery } from '@tanstack/react-query'
import { useHousehold } from '@/context/HouseholdContext'
import { useOfflineQueue } from '@/context/OfflineQueueContext'
import { supabase } from '@/lib/supabase'

/** Single click reveals the last successful Google Calendar sync time (and
 * the error, if the latest attempt failed). Double click forces an
 * immediate sync (same call as Admin's "Sync Now").
 */
export function SyncStatusControl() {
  const { household } = useHousehold()
  const { isOnline, pendingCount } = useOfflineQueue()
  const [showLastSync, setShowLastSync] = useState(false)
  const [syncing, setSyncing] = useState(false)

  // The kiosk stays open for days, so the household row loaded at startup
  // goes stale -- poll just the sync fields so a failure from the scheduled
  // (cron) sync shows up without a reload.
  const syncStatusQuery = useQuery({
    queryKey: ['household_sync_status', household?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('households')
        .select('last_synced_at, last_sync_attempt_at, last_sync_status, last_sync_error')
        .eq('id', household!.id)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!household?.id,
    refetchInterval: 60_000
  })
  const syncStatus = syncStatusQuery.data

  const syncFailed = syncStatus?.last_sync_status === 'failed'

  const label = !isOnline
    ? 'Offline'
    : syncing
      ? 'Syncing…'
      : pendingCount > 0
        ? `Syncing… · ${pendingCount} pending`
        : syncFailed
          ? 'Sync failed'
          : 'Synced'
  const colorClass =
    !isOnline || pendingCount > 0
      ? 'bg-amber-900/50 text-amber-300'
      : syncFailed && !syncing
        ? 'bg-red-900/60 text-red-300'
        : 'bg-emerald-900/50 text-emerald-300'

  async function handleForceSync() {
    setSyncing(true)
    try {
      await supabase.functions.invoke('sync-google-calendars', { body: { household_id: household!.id } })
      await syncStatusQuery.refetch()
    } finally {
      setSyncing(false)
    }
  }

  const formatTime = (iso: string) => DateTime.fromISO(iso).setZone(household?.timezone).toFormat('ccc h:mm a')
  const lastSyncedLabel = syncStatus?.last_synced_at ? formatTime(syncStatus.last_synced_at) : 'Never synced yet'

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
          className="absolute left-0 top-7 z-20 max-w-sm rounded-lg border border-kiosk-border bg-kiosk-surface px-2.5 py-1.5 text-kiosk-xs shadow-xl"
          onClick={() => setShowLastSync(false)}
        >
          <div className="whitespace-nowrap">Last successful sync: {lastSyncedLabel}</div>
          {syncFailed && (
            <>
              {syncStatus?.last_sync_attempt_at && (
                <div className="mt-1 whitespace-nowrap text-red-300">
                  Failed at {formatTime(syncStatus.last_sync_attempt_at)}
                </div>
              )}
              {syncStatus?.last_sync_error && (
                <div className="mt-1 whitespace-pre-wrap break-words text-red-300/80">{syncStatus.last_sync_error}</div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
