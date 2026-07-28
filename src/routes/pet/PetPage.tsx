import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { PageHeader } from '@/components/PageHeader'
import { Avatar } from '@/components/Avatar'
import { usePetTasks, useTodayPetTaskLogs, useLogPetTask, useUndoPetTaskLog } from '@/hooks/usePetTasks'
import { usePetTaskHistory } from '@/hooks/usePetTaskHistory'
import { formatCompactTime } from '@/lib/timezone'
import type { PetTask } from '@/types/domain'

export function PetPage() {
  const { household, profiles, userProfile } = useHousehold()
  const timezone = household!.timezone
  const petProfile = profiles.find((p) => p.profile_type === 'pet')
  const { petTasks } = usePetTasks(household!.id)
  const { logsByTaskId } = useTodayPetTaskLogs(household!.id, timezone)
  const { logs: history } = usePetTaskHistory(household!.id, 7)
  const currentProfileId = userProfile?.profile_id ?? null

  if (!petProfile) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PageHeader title="Pet" />
        <p className="p-4 text-sm text-slate-500">No pet profile configured yet.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PageHeader title={`${petProfile.display_name}'s Care`} />
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white p-4">
        <Avatar profile={petProfile} size={48} />
        <div>
          <p className="font-semibold">{petProfile.display_name}</p>
          <p className="text-xs text-slate-400">Daily care & medication tracking</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 p-4">
        {petTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            todayLogs={logsByTaskId.get(task.id) ?? []}
            timezone={timezone}
            currentProfileId={currentProfileId}
          />
        ))}
      </div>

      <div className="p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-600">Recent history</h2>
        <div className="flex flex-col gap-1.5">
          {history.map((log) => {
            const task = petTasks.find((t) => t.id === log.pet_task_id)
            const performedBy = profiles.find((p) => p.id === log.performed_by_profile_id)
            return (
              <div
                key={log.id}
                className={`flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2.5 text-sm ${log.undone_at ? 'opacity-50' : ''}`}
              >
                <span>
                  {task?.name ?? 'Task'} {log.undone_at && '(undone)'}
                </span>
                <span className="text-xs text-slate-400">
                  {performedBy?.display_name} · {formatCompactTime(log.performed_at, timezone)}
                </span>
              </div>
            )
          })}
          {history.length === 0 && <p className="text-sm text-slate-400">No history yet.</p>}
        </div>
      </div>
    </div>
  )
}

function TaskCard({
  task,
  todayLogs,
  timezone,
  currentProfileId
}: {
  task: PetTask
  todayLogs: { id: string; performed_by_profile_id: string; performed_at: string }[]
  timezone: string
  currentProfileId: string | null
}) {
  const { household, profiles } = useHousehold()
  const logMutation = useLogPetTask(household!.id, timezone)
  const undoMutation = useUndoPetTaskLog(household!.id, timezone)
  const [conflictMessage, setConflictMessage] = useState<string | null>(null)

  const isDailyOnce = task.frequency === 'daily_once'
  const latestLog = todayLogs[0]

  async function handleLog() {
    if (!currentProfileId) return
    const result = await logMutation.mutateAsync({ petTaskId: task.id, performedByProfileId: currentProfileId })
    if (!result.ok && result.conflict) {
      const who = profiles.find((p) => p.id === result.conflict!.performedByProfileId)
      setConflictMessage(
        `${task.name} was already logged by ${who?.display_name ?? 'someone'} at ${formatCompactTime(result.conflict.performedAt, timezone)}.`
      )
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="mb-1 flex items-center justify-between">
        <p className="font-medium">{task.name}</p>
        {isDailyOnce ? (
          latestLog ? (
            <span className="text-xs text-emerald-600">
              ✓ given by {profiles.find((p) => p.id === latestLog.performed_by_profile_id)?.display_name} ·{' '}
              {formatCompactTime(latestLog.performed_at, timezone)}
            </span>
          ) : (
            <span className="text-xs text-amber-600">not given yet today</span>
          )
        ) : (
          <span className="text-xs text-slate-400">{todayLogs.length} today</span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {(!isDailyOnce || !latestLog) && (
          <button onClick={handleLog} className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white">
            Log {task.name}
          </button>
        )}
        {isDailyOnce && latestLog && currentProfileId && (
          <button
            onClick={() => undoMutation.mutate({ logId: latestLog.id, undoneByProfileId: currentProfileId })}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
          >
            Undo
          </button>
        )}
      </div>

      {conflictMessage && (
        <div className="mt-2 rounded-md bg-amber-50 p-2 text-xs text-amber-700">
          {conflictMessage}
          <button onClick={() => setConflictMessage(null)} className="ml-2 underline">
            OK
          </button>
        </div>
      )}
    </div>
  )
}
