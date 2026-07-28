import { useHousehold } from '@/context/HouseholdContext'
import { PageHeader } from '@/components/PageHeader'
import { ProjectsView } from '@/components/projects/ProjectsView'

export function ProjectsPage() {
  const { userProfile } = useHousehold()
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <PageHeader title="Special Projects" />
      <div className="min-h-0 flex-1 overflow-hidden p-4">
        <ProjectsView isKiosk={false} currentProfileId={userProfile?.profile_id ?? null} />
      </div>
    </div>
  )
}
