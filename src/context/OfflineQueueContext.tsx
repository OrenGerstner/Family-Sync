import { createContext, useContext, useCallback, useEffect, useState, type ReactNode } from 'react'
import { enqueueMutation, countQueuedMutations, replayQueuedMutations } from '@/offline/queue'
import type { OfflineMutationType } from '@/offline/executors'

interface OfflineQueueContextValue {
  isOnline: boolean
  pendingCount: number
  conflictMessage: string | null
  dismissConflict: () => void
  /** Runs `onlineRun` immediately if connected; otherwise queues `payload`
   * under `type` for replay once back online and returns without throwing.
   * Callers should apply their own optimistic UI update either way. */
  runOrQueue: (type: OfflineMutationType, payload: unknown, onlineRun: () => Promise<void>) => Promise<void>
}

const OfflineQueueContext = createContext<OfflineQueueContextValue | null>(null)

export function OfflineQueueProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [pendingCount, setPendingCount] = useState(0)
  const [conflictMessage, setConflictMessage] = useState<string | null>(null)

  const refreshPendingCount = useCallback(async () => {
    setPendingCount(await countQueuedMutations())
  }, [])

  const runReplay = useCallback(async () => {
    await replayQueuedMutations((_type, message) => setConflictMessage(message))
    await refreshPendingCount()
  }, [refreshPendingCount])

  useEffect(() => {
    refreshPendingCount()

    function handleOnline() {
      setIsOnline(true)
      void runReplay()
    }
    function handleOffline() {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    if (navigator.onLine) void runReplay()

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [refreshPendingCount, runReplay])

  const runOrQueue = useCallback(
    async (type: OfflineMutationType, payload: unknown, onlineRun: () => Promise<void>) => {
      if (navigator.onLine) {
        try {
          await onlineRun()
          return
        } catch (err) {
          // Fall through to queueing -- likely a transient network failure
          // even though navigator.onLine was momentarily true.
          console.warn('Online mutation failed, queueing for retry', err)
        }
      }
      await enqueueMutation(type, payload)
      await refreshPendingCount()
    },
    [refreshPendingCount]
  )

  return (
    <OfflineQueueContext.Provider
      value={{ isOnline, pendingCount, conflictMessage, dismissConflict: () => setConflictMessage(null), runOrQueue }}
    >
      {children}
    </OfflineQueueContext.Provider>
  )
}

export function useOfflineQueue() {
  const ctx = useContext(OfflineQueueContext)
  if (!ctx) throw new Error('useOfflineQueue must be used within OfflineQueueProvider')
  return ctx
}
