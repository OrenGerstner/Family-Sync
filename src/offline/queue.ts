import { offlineDbPromise } from '@/offline/db'
import { executors, type OfflineMutation, type OfflineMutationType } from '@/offline/executors'

export async function enqueueMutation(type: OfflineMutationType, payload: unknown): Promise<void> {
  const db = await offlineDbPromise
  const mutation: OfflineMutation = {
    id: crypto.randomUUID(),
    type,
    payload,
    createdAt: new Date().toISOString()
  }
  await db.add('mutations', mutation)
}

export async function listQueuedMutations(): Promise<OfflineMutation[]> {
  const db = await offlineDbPromise
  return db.getAll('mutations')
}

export async function countQueuedMutations(): Promise<number> {
  const db = await offlineDbPromise
  return db.count('mutations')
}

async function removeMutation(id: string): Promise<void> {
  const db = await offlineDbPromise
  await db.delete('mutations', id)
}

/**
 * Replays queued mutations in the order they were created. Stops at the
 * first mutation that fails for a network reason (leaving it and everything
 * after it queued for the next attempt) so ordering is preserved, but a
 * business-rule conflict (e.g. daily pill already logged) still consumes
 * and removes that entry -- retrying it forever would never succeed.
 */
export async function replayQueuedMutations(
  onConflict?: (type: OfflineMutationType, message: string) => void
): Promise<void> {
  const items = await listQueuedMutations()
  for (const item of items) {
    try {
      const executor = executors[item.type] as (payload: unknown) => Promise<{ ok: boolean; conflictMessage?: string }>
      const result = await executor(item.payload)
      if (!result.ok && result.conflictMessage) {
        onConflict?.(item.type, result.conflictMessage)
      }
      await removeMutation(item.id)
    } catch (err) {
      console.warn('Offline queue replay stopped on network error; will retry later', err)
      break
    }
  }
}
