import { useState } from 'react'
import { DateTime } from 'luxon'
import { Link } from 'react-router-dom'
import { useHousehold } from '@/context/HouseholdContext'
import { useKioskProfile } from '@/context/KioskProfileContext'
import { Avatar } from '@/components/Avatar'
import { SyncStatusControl } from '@/routes/kiosk/SyncStatusControl'
import { DateNav } from '@/routes/kiosk/DateNav'

export function KioskHeader({
  now,
  selectedDate,
  onSelectedDateChange,
  dateStep
}: {
  now: Date
  selectedDate: DateTime
  onSelectedDateChange: (date: DateTime) => void
  /** Mirrors ScheduleViewer's Daily/Weekly toggle so DateNav pages by the
   * right unit and shows the right label. */
  dateStep: 'day' | 'week'
}) {
  const { household, profiles } = useHousehold()
  const { activeKioskProfileId, setActiveKioskProfileId } = useKioskProfile()
  const [pickerOpen, setPickerOpen] = useState(false)

  const timezone = household!.timezone
  const timeLabel = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone
  }).format(now)

  const activeProfile = profiles.find((p) => p.id === activeKioskProfileId)

  return (
    <header className="flex items-center justify-between gap-3 border-b border-kiosk-border bg-kiosk-surface px-3 py-1.5">
      <div className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="text-kiosk-sm font-semibold">{timeLabel}</span>
        <SyncStatusControl />
      </div>

      <DateNav
        householdName={household!.name}
        selectedDate={selectedDate}
        onChange={onSelectedDateChange}
        timezone={timezone}
        step={dateStep}
      />

      <div className="flex items-center gap-2">
        <div className="relative">
          <button
            onClick={() => setPickerOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-full border border-kiosk-border bg-kiosk-surfaceAlt py-1 pl-1 pr-2.5"
          >
            {activeProfile ? (
              <Avatar profile={activeProfile} size={24} />
            ) : (
              <div className="h-6 w-6 rounded-full bg-kiosk-border" />
            )}
            <span className="text-kiosk-xs">{activeProfile?.display_name ?? 'Who is this?'}</span>
          </button>
          {pickerOpen && (
            <div className="absolute right-0 top-10 z-20 w-44 rounded-lg border border-kiosk-border bg-kiosk-surface p-1.5 shadow-xl">
              {profiles
                .filter((p) => p.profile_type === 'family_member')
                .map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActiveKioskProfileId(p.id)
                      setPickerOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-kiosk-sm hover:bg-kiosk-surfaceAlt"
                  >
                    <Avatar profile={p} size={22} />
                    {p.display_name}
                  </button>
                ))}
            </div>
          )}
        </div>
        {/* The installed PWA's start_url always opens /kiosk (see
            vite.config.ts), so a phone that installed from /mobile has no
            other way back into it without typing the URL by hand. */}
        <Link
          to="/mobile"
          aria-label="Switch to mobile view"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-kiosk-border bg-kiosk-surfaceAlt text-kiosk-sm"
        >
          📱
        </Link>
      </div>
    </header>
  )
}
