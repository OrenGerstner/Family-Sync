import { useOfflineQueue } from '@/context/OfflineQueueContext'

/** Surfaces conflicts discovered while replaying queued offline mutations
 * (PRD section 17's example: "Daily pill was already logged by {Profile
 * Name} at {time}."). Mounted once at the app root so it can appear
 * regardless of which route the reconnect happens on. */
export function OfflineConflictModal() {
  const { conflictMessage, dismissConflict } = useOfflineQueue()

  if (!conflictMessage) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={dismissConflict}>
      <div onClick={(e) => e.stopPropagation()} className="w-80 rounded-xl border border-slate-200 bg-white p-4">
        <p className="mb-3 text-sm text-slate-700">{conflictMessage}</p>
        <button onClick={dismissConflict} className="w-full rounded-md bg-sky-600 py-2 text-sm font-medium text-white">
          OK
        </button>
      </div>
    </div>
  )
}
