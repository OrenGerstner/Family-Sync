import { useState } from 'react'
import { useHousehold } from '@/context/HouseholdContext'
import { CalendarsSection } from '@/routes/admin/sections/CalendarsSection'
import { SyncSection } from '@/routes/admin/sections/SyncSection'
import { ProfilesSection } from '@/routes/admin/sections/ProfilesSection'
import { PetTasksSection } from '@/routes/admin/sections/PetTasksSection'
import { KioskSettingsSection } from '@/routes/admin/sections/KioskSettingsSection'
import { HouseholdSection } from '@/routes/admin/sections/HouseholdSection'

type Section = 'household' | 'profiles' | 'calendars' | 'pet_tasks' | 'kiosk' | 'sync'

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'household', label: 'Household' },
  { id: 'profiles', label: 'Profiles' },
  { id: 'calendars', label: 'Calendar mapping' },
  { id: 'pet_tasks', label: 'Pet tasks' },
  { id: 'kiosk', label: 'Kiosk settings' },
  { id: 'sync', label: 'Google sync' }
]

export function AdminShell() {
  const { household, userProfile, signOut } = useHousehold()
  const [section, setSection] = useState<Section>('calendars')

  if (!household) return null

  if (userProfile?.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center">
        <div>
          <p className="mb-2 text-lg font-semibold">Admin access required</p>
          <p className="text-slate-500">Sign in with an admin account to manage household settings.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
        <h1 className="text-lg font-semibold">family-sync admin — {household.name}</h1>
        <button onClick={() => signOut()} className="text-sm text-slate-500 underline">
          Sign out
        </button>
      </header>
      <div className="flex flex-col gap-4 p-4 md:flex-row">
        <nav className="flex shrink-0 gap-1 overflow-x-auto md:w-48 md:flex-col">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium ${
                section === s.id ? 'bg-sky-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {s.label}
            </button>
          ))}
        </nav>
        <main className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-4">
          {section === 'household' && <HouseholdSection />}
          {section === 'profiles' && <ProfilesSection />}
          {section === 'calendars' && <CalendarsSection />}
          {section === 'pet_tasks' && <PetTasksSection />}
          {section === 'kiosk' && <KioskSettingsSection />}
          {section === 'sync' && <SyncSection />}
        </main>
      </div>
    </div>
  )
}
