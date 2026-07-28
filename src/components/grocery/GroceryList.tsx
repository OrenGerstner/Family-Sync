import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import {
  useGroceryItems,
  useAddGroceryItem,
  useTogglePurchased,
  useDeleteGroceryItem
} from '@/hooks/useGroceryItems'
import { KioskTextField } from '@/components/keyboard/KioskTextField'
import type { GroceryItem } from '@/types/domain'

export function GroceryList({
  isKiosk,
  currentProfileId
}: {
  isKiosk: boolean
  currentProfileId: string | null
}) {
  const { household, profiles } = useHousehold()
  const { open, purchasedToday, isLoading } = useGroceryItems(household!.id)
  const addItem = useAddGroceryItem(household!.id)
  const togglePurchased = useTogglePurchased(household!.id)
  const deleteItem = useDeleteGroceryItem(household!.id)

  const [newItem, setNewItem] = useState('')
  const [duplicatePrompt, setDuplicatePrompt] = useState<GroceryItem | null>(null)

  const textClass = isKiosk ? 'text-kiosk-base' : 'text-base'
  const mutedClass = isKiosk ? 'text-kiosk-textMuted' : 'text-slate-400'
  const cardClass = isKiosk
    ? 'border-kiosk-border bg-kiosk-surfaceAlt'
    : 'border-slate-200 bg-white'

  async function submitAdd(allowDuplicate = false) {
    if (!newItem.trim() || !currentProfileId) return
    const result = await addItem.mutateAsync({
      itemName: newItem,
      addedByProfileId: currentProfileId,
      allowDuplicate
    })
    if (!result.ok && result.duplicateOf) {
      setDuplicatePrompt(result.duplicateOf)
      return
    }
    setNewItem('')
    setDuplicatePrompt(null)
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      <div className="flex gap-2">
        {isKiosk ? (
          <KioskTextField
            value={newItem}
            onChange={setNewItem}
            placeholder="Add grocery item…"
            className={`flex-1 rounded-lg border px-3 py-2 ${textClass} ${cardClass}`}
          />
        ) : (
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitAdd()}
            placeholder="Add grocery item…"
            className={`flex-1 rounded-lg border px-3 py-2 ${textClass} ${cardClass}`}
          />
        )}
        <button
          onClick={() => submitAdd()}
          className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white"
        >
          Add
        </button>
      </div>

      {duplicatePrompt && (
        <div className={`rounded-lg border p-3 text-sm ${cardClass}`}>
          <p className="mb-2">
            "{duplicatePrompt.item_name}" is already on the list. Add anyway?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => submitAdd(true)}
              className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white"
            >
              Add anyway
            </button>
            <button
              onClick={() => setDuplicatePrompt(null)}
              className={`rounded-md border px-3 py-1.5 text-xs ${isKiosk ? 'border-kiosk-border' : 'border-slate-300'}`}
            >
              Never mind
            </button>
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        <p className={`mb-1 text-xs font-medium uppercase tracking-wide ${mutedClass}`}>Open ({open.length})</p>
        <div className="flex flex-col gap-1.5">
          {open.map((item) => {
            const addedBy = profiles.find((p) => p.id === item.added_by_profile_id)
            return (
              <div key={item.id} className={`flex items-center gap-3 rounded-lg border p-2.5 ${cardClass}`}>
                <button
                  onClick={() =>
                    currentProfileId &&
                    togglePurchased.mutate({ id: item.id, purchased: true, profileId: currentProfileId })
                  }
                  className={`h-7 w-7 shrink-0 rounded-md border-2 ${isKiosk ? 'border-kiosk-border' : 'border-slate-300'}`}
                  aria-label="Mark purchased"
                />
                <div className="min-w-0 flex-1">
                  <p className={`truncate ${textClass}`}>
                    {item.item_name}
                    {item.quantity && <span className={mutedClass}> · {item.quantity}</span>}
                  </p>
                  {addedBy && <p className={`text-xs ${mutedClass}`}>added by {addedBy.display_name}</p>}
                </div>
                <button
                  onClick={() => deleteItem.mutate(item.id)}
                  className={`shrink-0 text-xs ${mutedClass}`}
                  aria-label="Delete item"
                >
                  ✕
                </button>
              </div>
            )
          })}
          {!isLoading && open.length === 0 && <p className={`text-sm ${mutedClass}`}>Grocery list is empty.</p>}
        </div>

        {purchasedToday.length > 0 && (
          <>
            <p className={`mb-1 mt-4 text-xs font-medium uppercase tracking-wide ${mutedClass}`}>
              Purchased today ({purchasedToday.length})
            </p>
            <div className="flex flex-col gap-1.5">
              {purchasedToday.map((item) => {
                const checkedBy = profiles.find((p) => p.id === item.checked_by_profile_id)
                return (
                  <div key={item.id} className={`flex items-center gap-3 rounded-lg border p-2.5 opacity-60 ${cardClass}`}>
                    <button
                      onClick={() =>
                        currentProfileId &&
                        togglePurchased.mutate({ id: item.id, purchased: false, profileId: currentProfileId })
                      }
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-white"
                      aria-label="Unmark purchased"
                    >
                      ✓
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate line-through ${textClass}`}>{item.item_name}</p>
                      {checkedBy && <p className={`text-xs ${mutedClass}`}>checked by {checkedBy.display_name}</p>}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
