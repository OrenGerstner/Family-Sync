import { useEffect, useMemo, useState } from 'react'
import type { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { DailyPillStrip } from '@/routes/kiosk/DailyPillStrip'
import { ParallelCalendar } from '@/routes/kiosk/ParallelCalendar'
import { WeeklyCalendar } from '@/routes/kiosk/WeeklyCalendar'
import { AddActivityModal } from '@/components/AddActivityModal'
import { useKioskProfile } from '@/context/KioskProfileContext'
import { isReferenceProfile } from '@/types/domain'
import type { ScheduleViewMode } from '@/routes/kiosk/KioskShell'

const VISIBLE_REFERENCE_PROFILES_KEY = 'kiosk_visible_reference_profiles'

export function ScheduleViewer({
  selectedDate,
  viewMode,
  onViewModeChange
}: {
  selectedDate: DateTime
  viewMode: ScheduleViewMode
  onViewModeChange: (mode: ScheduleViewMode) => void
}) {
  const { profiles } = useHousehold()
  const [addOpen, setAddOpen] = useState(false)
  const { activeKioskProfileId } = useKioskProfile()

  // Kiosk otherwise always shows every active profile as a column -- a
  // reference calendar (e.g. a school calendar) needs an explicit per-device
  // opt-in instead, so it doesn't just permanently occupy a column.
  const referenceProfiles = useMemo(
    () => profiles.filter((p) => p.is_active && isReferenceProfile(p)),
    [profiles]
  )
  const [visibleReferenceIds, setVisibleReferenceIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(VISIBLE_REFERENCE_PROFILES_KEY)
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch {
      return new Set()
    }
  })

  useEffect(() => {
    localStorage.setItem(VISIBLE_REFERENCE_PROFILES_KEY, JSON.stringify([...visibleReferenceIds]))
  }, [visibleReferenceIds])

  function toggleReference(id: string) {
    setVisibleReferenceIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const visibleProfileIds = useMemo(
    () => [
      ...profiles.filter((p) => !isReferenceProfile(p)).map((p) => p.id),
      ...referenceProfiles.filter((p) => visibleReferenceIds.has(p.id)).map((p) => p.id)
    ],
    [profiles, referenceProfiles, visibleReferenceIds]
  )

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <DailyPillStrip />
      <div className="flex items-center justify-between border-b border-kiosk-border px-3 py-1">
        <div className="flex items-center gap-2">
          <div className="flex gap-0.5 rounded-full bg-kiosk-surfaceAlt p-0.5">
            {(['day', 'week'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => onViewModeChange(mode)}
                className={`rounded-full px-2.5 py-0.5 text-kiosk-xs font-medium ${
                  viewMode === mode ? 'bg-sky-600 text-white' : 'text-kiosk-textMuted'
                }`}
              >
                {mode === 'day' ? 'Daily' : 'Weekly'}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {referenceProfiles.map((p) => {
              const active = visibleReferenceIds.has(p.id)
              return (
                <button
                  key={p.id}
                  onClick={() => toggleReference(p.id)}
                  className={`rounded-full px-2.5 py-1 text-kiosk-xs font-medium ${
                    active ? 'bg-sky-600/20 text-sky-100' : 'bg-kiosk-surfaceAlt text-kiosk-textMuted'
                  }`}
                >
                  {p.avatar_emoji ?? '📅'} {p.display_name}
                </button>
              )
            })}
          </div>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="rounded-md bg-sky-600 px-2.5 py-1 text-kiosk-xs font-medium"
        >
          + Add Activity
        </button>
      </div>
      <div className="min-h-0 flex-1">
        {viewMode === 'day' ? (
          <ParallelCalendar
            selectedDate={selectedDate}
            source="kiosk"
            createdByProfileId={activeKioskProfileId}
            visibleProfileIds={visibleProfileIds}
          />
        ) : (
          <WeeklyCalendar
            selectedDate={selectedDate}
            source="kiosk"
            createdByProfileId={activeKioskProfileId}
            visibleProfileIds={visibleProfileIds}
          />
        )}
      </div>
      {addOpen && (
        <AddActivityModal
          source="kiosk"
          createdByProfileId={activeKioskProfileId}
          defaultDate={selectedDate.toISODate()!}
          onClose={() => setAddOpen(false)}
        />
      )}
    </div>
  )
}
