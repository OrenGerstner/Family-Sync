import { useEffect, useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { KioskProfileProvider } from '@/context/KioskProfileContext'
import { KioskHeader } from '@/routes/kiosk/KioskHeader'
import { KioskTabBar } from '@/routes/kiosk/KioskTabBar'
import { ScheduleViewer } from '@/routes/kiosk/ScheduleViewer'
import { KioskProjectsTab } from '@/routes/kiosk/KioskProjectsTab'
import { KioskGroceryTab } from '@/routes/kiosk/KioskGroceryTab'
import { KeyboardProvider } from '@/components/keyboard/KeyboardProvider'

type KioskTab = 'schedule' | 'projects' | 'grocery'

export function KioskShell() {
  const { household, loading } = useHousehold()
  const [activeTab, setActiveTab] = useState<KioskTab>('schedule')
  const [now, setNow] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState<DateTime | null>(null)

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(interval)
  }, [])

  if (loading || !household) {
    return (
      <div className="flex h-screen items-center justify-center bg-kiosk-bg text-kiosk-textMuted">
        Loading household…
      </div>
    )
  }

  const effectiveSelectedDate = selectedDate ?? DateTime.now().setZone(household.timezone)

  return (
    <KioskProfileProvider>
      <KeyboardProvider>
        <div className="kiosk-root flex h-full flex-col overflow-hidden bg-kiosk-bg text-kiosk-text">
          <KioskHeader now={now} selectedDate={effectiveSelectedDate} onSelectedDateChange={setSelectedDate} />
          <div className="min-h-0 flex-1 overflow-hidden">
            {activeTab === 'schedule' && <ScheduleViewer selectedDate={effectiveSelectedDate} />}
            {activeTab === 'projects' && <KioskProjectsTab />}
            {activeTab === 'grocery' && <KioskGroceryTab />}
          </div>
          <KioskTabBar activeTab={activeTab} onTabChange={setActiveTab} />
        </div>
      </KeyboardProvider>
    </KioskProfileProvider>
  )
}

export type { KioskTab }
