import { useRef } from 'react'
import { DateTime } from 'luxon'

export function DateNav({
  householdName,
  selectedDate,
  onChange,
  timezone
}: {
  householdName?: string
  selectedDate: DateTime
  onChange: (date: DateTime) => void
  timezone: string
}) {
  const dateInputRef = useRef<HTMLInputElement>(null)
  const isToday = selectedDate.hasSame(DateTime.now().setZone(timezone), 'day')

  function openPicker() {
    const input = dateInputRef.current as (HTMLInputElement & { showPicker?: () => void }) | null
    if (!input) return
    if (typeof input.showPicker === 'function') {
      input.showPicker()
    } else {
      input.focus()
    }
  }

  function handlePickerChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.value) return
    onChange(DateTime.fromISO(e.target.value, { zone: timezone }))
  }

  function goToToday() {
    if (isToday) return
    onChange(DateTime.now().setZone(timezone))
  }

  return (
    <div className="flex flex-col items-center leading-tight">
      {householdName && <span className="text-kiosk-lg font-bold text-kiosk-text">{householdName}</span>}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onChange(selectedDate.minus({ days: 1 }))}
          aria-label="Previous day"
          className="flex h-6 w-6 items-center justify-center rounded text-kiosk-sm text-kiosk-textMuted hover:bg-kiosk-surfaceAlt"
        >
          ‹
        </button>
        <button onClick={openPicker} className="text-kiosk-xs font-medium text-kiosk-textMuted">
          {isToday ? 'Today · ' : ''}
          {selectedDate.toFormat('cccc, LLLL d, yyyy')}
        </button>
        <button
          onClick={() => onChange(selectedDate.plus({ days: 1 }))}
          aria-label="Next day"
          className="flex h-6 w-6 items-center justify-center rounded text-kiosk-sm text-kiosk-textMuted hover:bg-kiosk-surfaceAlt"
        >
          ›
        </button>
        <button
          onClick={goToToday}
          disabled={isToday}
          className={`ml-1 rounded-full px-2 py-0.5 text-kiosk-xs font-medium ${
            isToday ? 'cursor-not-allowed bg-kiosk-surfaceAlt text-kiosk-textMuted opacity-50' : 'bg-sky-600 text-white'
          }`}
        >
          Today
        </button>
        <input
          ref={dateInputRef}
          type="date"
          value={selectedDate.toISODate() ?? ''}
          onChange={handlePickerChange}
          className="h-0 w-0 opacity-0"
          tabIndex={-1}
        />
      </div>
    </div>
  )
}
