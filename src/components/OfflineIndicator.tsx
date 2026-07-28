import { useOfflineQueue } from '@/context/OfflineQueueContext'

/** Visible offline / changes-pending indicator required by PRD section 17. */
export function OfflineIndicator({ variant = 'dark' }: { variant?: 'dark' | 'light' }) {
  const { isOnline, pendingCount } = useOfflineQueue()

  if (isOnline && pendingCount === 0) {
    return (
      <span
        className={`rounded-full px-2 py-0.5 text-xs ${
          variant === 'dark' ? 'bg-emerald-900/50 text-emerald-300' : 'bg-emerald-100 text-emerald-700'
        }`}
      >
        Synced
      </span>
    )
  }

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs ${
        variant === 'dark' ? 'bg-amber-900/50 text-amber-300' : 'bg-amber-100 text-amber-700'
      }`}
    >
      {!isOnline ? 'Offline' : 'Syncing…'}
      {pendingCount > 0 && ` · ${pendingCount} pending`}
    </span>
  )
}
