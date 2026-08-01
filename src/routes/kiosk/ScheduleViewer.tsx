import { useState } from 'react'
import type { DateTime } from 'luxon'
import { DailyPillStrip } from '@/routes/kiosk/DailyPillStrip'
import { ParallelCalendar } from '@/routes/kiosk/ParallelCalendar'
import { AddActivityModal } from '@/components/AddActivityModal'
import { useKioskProfile } from '@/context/KioskProfileContext'

export function ScheduleViewer({ selectedDate }: { selectedDate: DateTime }) {
  const [addOpen, setAddOpen] = useState(false)
  const { activeKioskProfileId } = useKioskProfile()

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <DailyPillStrip />
      <div className="flex items-center justify-end border-b border-kiosk-border px-3 py-1">
        <button
          onClick={() => setAddOpen(true)}
          className="rounded-md bg-sky-600 px-2.5 py-1 text-kiosk-xs font-medium"
        >
          + Add Activity
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <ParallelCalendar selectedDate={selectedDate} source="kiosk" createdByProfileId={activeKioskProfileId} />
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
