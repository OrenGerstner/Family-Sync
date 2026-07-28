import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useHousehold } from '@/context/HouseholdContext'

interface KioskProfileContextValue {
  activeKioskProfileId: string | null
  setActiveKioskProfileId: (id: string | null) => void
}

const KioskProfileContext = createContext<KioskProfileContextValue | null>(null)
const KEY = 'family-sync:kiosk-active-profile-id'

/** Tracks "who is using the kiosk right now" for attribution on quick
 * actions (pet logs, groceries, activities) -- PRD section 5's "quick
 * profile selector". Independent from the browser's auth session, which
 * stays the same regardless of who is standing at the kiosk. */
export function KioskProfileProvider({ children }: { children: ReactNode }) {
  const { profiles } = useHousehold()
  const [activeKioskProfileId, setActiveKioskProfileIdState] = useState<string | null>(() =>
    localStorage.getItem(KEY)
  )

  useEffect(() => {
    if (!activeKioskProfileId && profiles.length > 0) {
      const firstFamilyMember = profiles.find((p) => p.profile_type === 'family_member')
      if (firstFamilyMember) setActiveKioskProfileIdState(firstFamilyMember.id)
    }
  }, [profiles, activeKioskProfileId])

  function setActiveKioskProfileId(id: string | null) {
    setActiveKioskProfileIdState(id)
    if (id) localStorage.setItem(KEY, id)
    else localStorage.removeItem(KEY)
  }

  return (
    <KioskProfileContext.Provider value={{ activeKioskProfileId, setActiveKioskProfileId }}>
      {children}
    </KioskProfileContext.Provider>
  )
}

export function useKioskProfile() {
  const ctx = useContext(KioskProfileContext)
  if (!ctx) throw new Error('useKioskProfile must be used within KioskProfileProvider')
  return ctx
}
