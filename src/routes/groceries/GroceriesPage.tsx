import { useHousehold } from '@/context/HouseholdContext'
import { PageHeader } from '@/components/PageHeader'
import { GroceryList } from '@/components/grocery/GroceryList'

export function GroceriesPage() {
  const { userProfile } = useHousehold()
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <PageHeader title="Grocery List" />
      <div className="min-h-0 flex-1 overflow-hidden p-4">
        <GroceryList isKiosk={false} currentProfileId={userProfile?.profile_id ?? null} />
      </div>
    </div>
  )
}
