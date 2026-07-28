import { useKioskProfile } from '@/context/KioskProfileContext'
import { GroceryList } from '@/components/grocery/GroceryList'

export function KioskGroceryTab() {
  const { activeKioskProfileId } = useKioskProfile()
  return (
    <div className="h-full overflow-hidden p-3">
      <GroceryList isKiosk currentProfileId={activeKioskProfileId} />
    </div>
  )
}
