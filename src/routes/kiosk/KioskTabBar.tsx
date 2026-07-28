import type { KioskTab } from '@/routes/kiosk/KioskShell'

const TABS: { id: KioskTab; label: string; icon: string }[] = [
  { id: 'schedule', label: 'Schedule', icon: '📅' },
  { id: 'projects', label: 'Projects', icon: '🧰' },
  { id: 'grocery', label: 'Grocery', icon: '🛒' }
]

/** Fixed at the bottom of the kiosk screen so it's always reachable without
 * scrolling, regardless of how tall the schedule/grocery/project content
 * above it gets. */
export function KioskTabBar({
  activeTab,
  onTabChange
}: {
  activeTab: KioskTab
  onTabChange: (tab: KioskTab) => void
}) {
  return (
    <nav className="flex shrink-0 justify-center gap-2 border-t border-kiosk-border bg-kiosk-surface px-3 py-1.5">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          aria-label={tab.label}
          className={`flex h-9 w-9 items-center justify-center rounded-lg text-lg transition-colors ${
            activeTab === tab.id ? 'bg-sky-600' : 'bg-kiosk-surfaceAlt hover:bg-kiosk-border'
          }`}
        >
          {tab.icon}
        </button>
      ))}
    </nav>
  )
}
