import { useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { Avatar } from '@/components/Avatar'
import { ParallelCalendar } from '@/routes/kiosk/ParallelCalendar'
import { DateNav } from '@/routes/kiosk/DateNav'

/**
 * Kiosk-style tabular schedule for mobile -- defaults to just "my" column,
 * with toggle buttons (styled like the kiosk header's profile pill) to add
 * other family members' or the pet's columns alongside it for side-by-side
 * comparison. The toggle row stays pinned while the grid beneath it
 * scrolls, matching the kiosk's own header/board split.
 */
export function MobileScheduleSection({ myProfileId }: { myProfileId: string | null }) {
  const { household, profiles } = useHousehold()
  const timezone = household!.timezone

  const togglableProfiles = useMemo(
    () => [...profiles].filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order),
    [profiles]
  )

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(myProfileId ? [myProfileId] : []))
  const [selectedDate, setSelectedDate] = useState<DateTime>(() => DateTime.now().setZone(timezone))

  function toggle(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="flex h-[65vh] flex-col overflow-hidden bg-kiosk-bg text-kiosk-text">
      <div className="sticky top-0 z-10 flex shrink-0 flex-col gap-1.5 border-b border-kiosk-border bg-kiosk-surface px-2 py-1.5">
        <DateNav selectedDate={selectedDate} onChange={setSelectedDate} timezone={timezone} />
        <div className="flex gap-1.5 overflow-x-auto">
          {togglableProfiles.map((p) => {
            const active = selectedIds.has(p.id)
            return (
              <button
                key={p.id}
                onClick={() => toggle(p.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 ${
                  active ? 'border-sky-500 bg-sky-600/20' : 'border-kiosk-border bg-kiosk-surfaceAlt'
                }`}
              >
                <Avatar profile={p} size={22} />
                <span className="text-kiosk-xs">{p.display_name}</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <ParallelCalendar
          selectedDate={selectedDate}
          source="mobile"
          createdByProfileId={myProfileId}
          visibleProfileIds={Array.from(selectedIds)}
        />
      </div>
    </div>
  )
}
