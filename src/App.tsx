import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthGate } from '@/components/AuthGate'
import { OfflineConflictModal } from '@/components/OfflineConflictModal'
import { KioskShell } from '@/routes/kiosk/KioskShell'
import { MobileShell } from '@/routes/mobile/MobileShell'
import { PetPage } from '@/routes/pet/PetPage'
import { GroceriesPage } from '@/routes/groceries/GroceriesPage'
import { ProjectsPage } from '@/routes/projects/ProjectsPage'
import { AdminShell } from '@/routes/admin/AdminShell'

export default function App() {
  return (
    <AuthGate>
      <OfflineConflictModal />
      <Routes>
        <Route path="/" element={<Navigate to="/kiosk" replace />} />
        <Route path="/kiosk" element={<KioskShell />} />
        <Route path="/mobile" element={<MobileShell />} />
        <Route path="/pet" element={<PetPage />} />
        <Route path="/groceries" element={<GroceriesPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/admin" element={<AdminShell />} />
        <Route path="*" element={<Navigate to="/kiosk" replace />} />
      </Routes>
    </AuthGate>
  )
}
