import { useKioskProfile } from '@/context/KioskProfileContext'
import { ProjectsView } from '@/components/projects/ProjectsView'

export function KioskProjectsTab() {
  const { activeKioskProfileId } = useKioskProfile()
  return (
    <div className="h-full overflow-hidden p-3">
      <ProjectsView isKiosk currentProfileId={activeKioskProfileId} />
    </div>
  )
}
