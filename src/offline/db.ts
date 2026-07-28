import { openDB, type DBSchema } from 'idb'
import type { OfflineMutation } from '@/offline/executors'

interface OfflineDB extends DBSchema {
  mutations: {
    key: string
    value: OfflineMutation
  }
}

export const offlineDbPromise = openDB<OfflineDB>('family-sync-offline', 1, {
  upgrade(db) {
    db.createObjectStore('mutations', { keyPath: 'id' })
  }
})
