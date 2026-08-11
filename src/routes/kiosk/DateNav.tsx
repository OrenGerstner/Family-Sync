import { useRef } from 'react'
import { DateTime } from 'luxon'
import { startOfWeek } from '@/lib/timezone'

export function DateNav({
  householdName,
  selectedDate,
  onChange,
  timezone,
  step = 'day'
}: {
  householdName?: string
  selectedDate: DateTime
  onChange: (date: DateTime) => void
  timezone: string
  /** 'week' pages by 7 days and labels the Sunday-Saturday range instead of
   * a single date -- used when the Weekly view is active. */
  step?: 'day' | 'week'
}) {
  const dateInputRef = useRef<HTMLInputElement>(null)
  const now = DateTime.now().setZone(timezone)
  const isToday = selectedDate.hasSame(now, 'day')
  const isCurrentWeek = startOfWeek(selectedDate).hasSame(startOfWeek(now), 'day')
  const isCurrent = step === 'week' ? isCurrentWeek : isToday
  const stepUnit = step === 'week' ? { weeks: 1 } : { days: 1 }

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
    if (isCurrent) return
    onChange(now)
  }

  const label =
    step === 'week'
      ? `${startOfWeek(selectedDate).toFormat('LLL d')} – ${startOfWeek(selectedDate).plus({ days: 6 }).toFormat('LLL d, yyyy')}`
      : selectedDate.toFormat('cccc, LLLL d, yyyy')

  return (
    <div className="flex flex-col items-center leading-tight">
      {householdName && <span className="text-kiosk-lg font-bold text-kiosk-text">{householdName}</span>}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onChange(selectedDate.minus(stepUnit))}
          aria-label={step === 'week' ? 'Previous week' : 'Previous day'}
          className="flex h-6 w-6 items-center justify-center rounded text-kiosk-sm text-kiosk-textMuted hover:bg-kiosk-surfaceAlt"
        >
          ‹
        </button>
        <button onClick={openPicker} className="text-kiosk-xs font-medium text-kiosk-textMuted">
          {isCurrent ? (step === 'week' ? 'This week · ' : 'Today · ') : ''}
          {label}
        </button>
        <button
          onClick={() => onChange(selectedDate.plus(stepUnit))}
          aria-label={step === 'week' ? 'Next week' : 'Next day'}
          className="flex h-6 w-6 items-center justify-center rounded text-kiosk-sm text-kiosk-textMuted hover:bg-kiosk-surfaceAlt"
        >
          ›
        </button>
        <button
          onClick={goToToday}
          disabled={isCurrent}
          className={`ml-1 rounded-full px-2 py-0.5 text-kiosk-xs font-medium ${
            isCurrent ? 'cursor-not-allowed bg-kiosk-surfaceAlt text-kiosk-textMuted opacity-50' : 'bg-sky-600 text-white'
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
