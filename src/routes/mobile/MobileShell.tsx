import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { PageHeader } from '@/components/PageHeader'
import { useGroceryItems } from '@/hooks/useGroceryItems'
import { useProjectTasks } from '@/hooks/useProjects'
import { AddActivityModal } from '@/components/AddActivityModal'
import { MobileScheduleSection } from '@/routes/mobile/MobileScheduleSection'
import { Link } from 'react-router-dom'

export function MobileShell() {
  const { household, profiles, userProfile } = useHousehold()
  const myProfile = profiles.find((p) => p.id === userProfile?.profile_id)
  const petProfile = profiles.find((p) => p.profile_type === 'pet')

  const { open: openGroceries } = useGroceryItems(household!.id)
  const { tasks: projectTasks } = useProjectTasks(household!.id)

  const [addOpen, setAddOpen] = useState(false)

  const myOpenTasks = projectTasks.filter((t) => t.assigned_to_profile_id === myProfile?.id && t.status !== 'done')

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900">
      <PageHeader title="family-sync" />

      <MobileScheduleSection myProfileId={myProfile?.id ?? null} />

      <section className="grid grid-cols-2 gap-3 p-4">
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
