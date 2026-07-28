import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { useKioskProfile } from '@/context/KioskProfileContext'
import { usePetTasks, useTodayPetTaskLogs, useLogPetTask } from '@/hooks/usePetTasks'
import { formatCompactTime } from '@/lib/timezone'

/** Thin strip above the calendar showing the pet's daily pill status, per
 * PRD section 6. Uses the configured pet profile's display_name instead of
 * a hardcoded "Luna". */
export function DailyPillStrip() {
  const { household, profiles } = useHousehold()
  const { activeKioskProfileId } = useKioskProfile()
  const timezone = household!.timezone
  const petProfile = profiles.find((p) => p.profile_type === 'pet')
  const { petTasks } = usePetTasks(household!.id)
  const { logsByTaskId } = useTodayPetTaskLogs(household!.id, timezone)
  const logMutation = useLogPetTask(household!.id, timezone)
  const [conflictMessage, setConflictMessage] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const dailyPillTask = petTasks.find((t) => t.name === 'Daily Pill') ?? petTasks.find((t) => t.frequency === 'daily_once' && t.task_type === 'medication')

  if (!petProfile || !dailyPillTask) return null

  const dailyPillTaskId = dailyPillTask.id
  const log = logsByTaskId.get(dailyPillTaskId)?.[0]
  const givenByProfile = log ? profiles.find((p) => p.id === log.performed_by_profile_id) : null

  async function handleLog() {
    if (!activeKioskProfileId) {
      setConflictMessage('Pick who you are at the top right first.')
      return
    }
    setConfirming(false)
    const result = await logMutation.mutateAsync({
      petTaskId: dailyPillTaskId,
      performedByProfileId: activeKioskProfileId
    })
    if (!result.ok && result.conflict) {
      const who = profiles.find((p) => p.id === result.conflict!.performedByProfileId)
      setConflictMessage(
        `Daily pill was already logged by ${who?.display_name ?? 'someone'} at ${formatCompactTime(result.conflict.performedAt, timezone)}.`
      )
    }
  }

  return (
    <div className="flex items-center justify-between border-b border-kiosk-border bg-kiosk-surface px-3 py-1.5">
      <div className="flex items-center gap-2">
        <span className="text-kiosk-base font-semibold">
          {petProfile.display_name} Daily Pill {log ? '✓' : '!'}
        </span>
        {log && givenByProfile ? (
          <span className="text-kiosk-xs text-kiosk-textMuted">
            given by {givenByProfile.display_name} · {formatCompactTime(log.performed_at, timezone)}
          </span>
        ) : (
          <span className="text-kiosk-xs text-amber-400">not given yet today</span>
        )}
      </div>

      {!log && (
        <button
          onClick={() => setConfirming(true)}
          className="rounded-md bg-sky-600 px-2.5 py-1 text-kiosk-xs font-medium"
        >
          Log pill
        </button>
      )}

      {confirming && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60" onClick={() => setConfirming(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 rounded-xl border border-kiosk-border bg-kiosk-surface p-4"
          >
            <p className="mb-3 text-kiosk-base">
              Log {petProfile.display_name}'s daily pill as given now?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirming(false)}
                className="flex-1 rounded-md border border-kiosk-border py-2 text-kiosk-sm"
              >
                Cancel
              </button>
              <button onClick={handleLog} className="flex-1 rounded-md bg-sky-600 py-2 text-kiosk-sm font-medium">
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {conflictMessage && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60" onClick={() => setConflictMessage(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 rounded-xl border border-kiosk-border bg-kiosk-surface p-4"
          >
            <p className="mb-3 text-kiosk-sm">{conflictMessage}</p>
            <button
              onClick={() => setConflictMessage(null)}
              className="w-full rounded-md bg-sky-600 py-2 text-kiosk-sm font-medium"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
