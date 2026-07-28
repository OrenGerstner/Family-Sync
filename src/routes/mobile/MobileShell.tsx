import { useState } from 'react'
import { DateTime } from 'luxon'
import { useHousehold } from '@/context/HouseholdContext'
import { PageHeader } from '@/components/PageHeader'
import { Avatar } from '@/components/Avatar'
import { useScheduleData } from '@/hooks/useScheduleData'
import { useGroceryItems } from '@/hooks/useGroceryItems'
import { useProjectTasks } from '@/hooks/useProjects'
import { usePetTasks, useTodayPetTaskLogs, useLogPetTask } from '@/hooks/usePetTasks'
import { formatCompactTime } from '@/lib/timezone'
import { AddActivityModal } from '@/components/AddActivityModal'
import { Link } from 'react-router-dom'

export function MobileShell() {
  const { household, profiles, userProfile } = useHousehold()
  const timezone = household!.timezone
  const myProfile = profiles.find((p) => p.id === userProfile?.profile_id)
  const petProfile = profiles.find((p) => p.profile_type === 'pet')

  const { events } = useScheduleData(household!.id, timezone, profiles, DateTime.now().setZone(timezone))
  const { open: openGroceries } = useGroceryItems(household!.id)
  const { tasks: projectTasks } = useProjectTasks(household!.id)
  const { petTasks } = usePetTasks(household!.id)
  const { logsByTaskId } = useTodayPetTaskLogs(household!.id, timezone)
  const logMutation = useLogPetTask(household!.id, timezone)

  const [addOpen, setAddOpen] = useState(false)

  const myEvents = myProfile ? events.filter((e) => e.columnProfileIds.includes(myProfile.id)) : []
  const myOpenTasks = projectTasks.filter((t) => t.assigned_to_profile_id === myProfile?.id && t.status !== 'done')
  const dailyPillTask = petTasks.find((t) => t.name === 'Daily Pill')
  const dailyPillLog = dailyPillTask ? logsByTaskId.get(dailyPillTask.id)?.[0] : undefined

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
      <PageHeader title="family-sync" />

      <div className="flex items-center gap-3 border-b border-slate-200 bg-white p-4">
        {myProfile && <Avatar profile={myProfile} size={48} />}
        <div>
          <p className="font-semibold">{myProfile?.display_name ?? 'Welcome'}</p>
          <p className="text-xs text-slate-400">{household!.name}</p>
        </div>
      </div>

      <section className="p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-600">Today's schedule</h2>
        <div className="flex flex-col gap-1.5">
          {myEvents.map((e) => (
            <div key={e.id} className="rounded-lg border border-slate-200 bg-white p-2.5 text-sm">
              <span className="font-medium">{formatCompactTime(e.startIso, timezone)}</span> {e.title}
            </div>
          ))}
          {myEvents.length === 0 && <p className="text-sm text-slate-400">Nothing on your schedule today.</p>}
        </div>
      </section>

      {petProfile && dailyPillTask && (
        <section className="px-4 pb-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-600">{petProfile.display_name}'s Daily Pill</h2>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
            {dailyPillLog ? (
              <span className="text-sm text-emerald-600">✓ given at {formatCompactTime(dailyPillLog.performed_at, timezone)}</span>
            ) : (
              <>
                <span className="text-sm text-amber-600">Not given yet today</span>
                <button
                  onClick={() =>
                    userProfile?.profile_id &&
                    logMutation.mutate({ petTaskId: dailyPillTask.id, performedByProfileId: userProfile.profile_id })
                  }
                  className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white"
                >
                  Log now
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <section className="grid grid-cols-2 gap-3 px-4 pb-4">
        <Link to="/groceries" className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-2xl">🛒</p>
          <p className="mt-1 text-sm font-medium">Grocery List</p>
          <p className="text-xs text-slate-400">{openGroceries.length} open items</p>
        </Link>
        <Link to="/projects" className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-2xl">🧰</p>
          <p className="mt-1 text-sm font-medium">Projects</p>
          <p className="text-xs text-slate-400">{myOpenTasks.length} tasks for you</p>
        </Link>
        <Link to="/pet" className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-2xl">🐾</p>
          <p className="mt-1 text-sm font-medium">{petProfile?.display_name ?? 'Pet'} Care</p>
        </Link>
        <button onClick={() => setAddOpen(true)} className="rounded-xl border border-slate-200 bg-white p-4 text-left">
          <p className="text-2xl">➕</p>
          <p className="mt-1 text-sm font-medium">Add Activity</p>
        </button>
      </section>

      {addOpen && (
        <AddActivityModal source="mobile" createdByProfileId={userProfile?.profile_id ?? null} onClose={() => setAddOpen(false)} />
      )}
    </div>
  )
}
