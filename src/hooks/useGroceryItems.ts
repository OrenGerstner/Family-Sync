import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useRealtimeTable } from '@/hooks/useRealtimeTable'
import { useOfflineQueue } from '@/context/OfflineQueueContext'
import { executors } from '@/offline/executors'
import type { GroceryItem } from '@/types/domain'

export function useGroceryItems(householdId: string | null | undefined) {
  const queryKey = ['grocery_items', householdId]
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('grocery_items')
        .select('*')
        .eq('household_id', householdId!)
        .neq('status', 'deleted')
        .order('created_at', { ascending: true })
      if (error) throw error
      return data as GroceryItem[]
    },
    enabled: !!householdId
  })

  useRealtimeTable('grocery_items', householdId, queryKey)

  const open = (query.data ?? []).filter((i) => i.status === 'open')
  const purchasedToday = (query.data ?? []).filter((i) => {
    if (i.status !== 'purchased' || !i.checked_at) return false
    const checkedDate = new Date(i.checked_at).toDateString()
    return checkedDate === new Date().toDateString()
  })

  return { items: query.data ?? [], open, purchasedToday, isLoading: query.isLoading }
}

export interface AddGroceryResult {
  ok: boolean
  duplicateOf?: GroceryItem
}

export function useAddGroceryItem(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  const { runOrQueue } = useOfflineQueue()

  return useMutation({
    mutationFn: async ({
      itemName,
      addedByProfileId,
      allowDuplicate
    }: {
      itemName: string
      addedByProfileId: string
      allowDuplicate?: boolean
    }): Promise<AddGroceryResult> => {
      const trimmed = itemName.trim()

      // Duplicate detection needs a live read, so it's skipped while
      // offline (PRD section 17 only requires the write itself to queue
      // safely, not this soft advisory check).
      if (!allowDuplicate && navigator.onLine) {
        const { data: existing } = await supabase
          .from('grocery_items')
          .select('*')
          .eq('household_id', householdId!)
          .eq('status', 'open')
          .ilike('item_name', trimmed)
          .maybeSingle()
        if (existing) return { ok: false, duplicateOf: existing }
      }

      const id = crypto.randomUUID()
      await runOrQueue('add_grocery_item', { id, householdId: householdId!, itemName: trimmed, addedByProfileId }, () =>
        executors.add_grocery_item({ id, householdId: householdId!, itemName: trimmed, addedByProfileId }).then(() => {})
      )
      return { ok: true }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grocery_items', householdId] })
    }
  })
}

export function useUpdateGroceryItem(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      patch
    }: {
      id: string
      patch: Partial<Pick<GroceryItem, 'item_name' | 'quantity' | 'category' | 'notes'>>
    }) => {
      const { error } = await supabase.from('grocery_items').update(patch).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grocery_items', householdId] })
    }
  })
}

export function useTogglePurchased(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  const { runOrQueue } = useOfflineQueue()

  return useMutation({
    mutationFn: async ({
      id,
      purchased,
      profileId
    }: {
      id: string
      purchased: boolean
      profileId: string
    }) => {
      await runOrQueue('toggle_grocery_purchased', { id, purchased, profileId }, () =>
        executors.toggle_grocery_purchased({ id, purchased, profileId }).then(() => {})
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grocery_items', householdId] })
    }
  })
}

export function useDeleteGroceryItem(householdId: string | null | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('grocery_items')
        .update({ status: 'deleted', deleted_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grocery_items', householdId] })
    }
  })
}
