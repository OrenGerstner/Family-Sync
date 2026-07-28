import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Household, Profile, UserProfile } from '@/types/domain'

interface HouseholdContextValue {
  session: Session | null
  loading: boolean
  household: Household | null
  profiles: Profile[]
  userProfile: UserProfile | null
  activeProfileId: string | null
  setActiveProfileId: (id: string | null) => void
  needsBootstrap: boolean
  passwordRecovery: boolean
  refresh: () => Promise<void>
  signInWithPassword: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsEmailConfirm: boolean }>
  signInAnonymously: () => Promise<{ error: string | null }>
  claimHousehold: () => Promise<{ error: string | null }>
  resetPasswordForEmail: (email: string) => Promise<{ error: string | null }>
  updatePassword: (newPassword: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const HouseholdContext = createContext<HouseholdContextValue | null>(null)

const ACTIVE_PROFILE_KEY = 'family-sync:active-profile-id'

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [household, setHousehold] = useState<Household | null>(null)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [activeProfileId, setActiveProfileIdState] = useState<string | null>(
    () => localStorage.getItem(ACTIVE_PROFILE_KEY)
  )
  const [passwordRecovery, setPasswordRecovery] = useState(false)

  const setActiveProfileId = useCallback((id: string | null) => {
    setActiveProfileIdState(id)
    if (id) localStorage.setItem(ACTIVE_PROFILE_KEY, id)
    else localStorage.removeItem(ACTIVE_PROFILE_KEY)
  }, [])

  const loadHouseholdData = useCallback(async (currentSession: Session | null) => {
    if (!currentSession) {
      setHousehold(null)
      setProfiles([])
      setUserProfile(null)
      return
    }

    const { data: membership } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', currentSession.user.id)
      .maybeSingle()

    if (!membership) {
      setHousehold(null)
      setProfiles([])
      setUserProfile(null)
      return
    }

    setUserProfile(membership)

    const [{ data: householdRow }, { data: profileRows }] = await Promise.all([
      supabase.from('households').select('*').eq('id', membership.household_id).single(),
      supabase
        .from('profiles')
        .select('*')
        .eq('household_id', membership.household_id)
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
    ])

    setHousehold(householdRow ?? null)
    setProfiles(profileRows ?? [])
  }, [])

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    setSession(data.session)
    await loadHouseholdData(data.session)
  }, [loadHouseholdData])

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      setSession(data.session)
      await loadHouseholdData(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      setSession(newSession)
      setLoading(true)
      await loadHouseholdData(newSession)
      setLoading(false)
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [loadHouseholdData])

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message ?? null }
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    // Whatever origin the sign-up form was loaded from (localhost, the LAN
    // IP, or eventually a real domain) becomes the confirmation-email
    // redirect target, instead of whatever fixed Site URL is configured in
    // the Supabase dashboard -- that fixed value is what sent phone users
    // to "localhost" when they signed up from the LAN IP instead.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin }
    })
    return { error: error?.message ?? null, needsEmailConfirm: !data.session }
  }, [])

  const resetPasswordForEmail = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    })
    return { error: error?.message ?? null }
  }, [])

  const updatePassword = useCallback(async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (!error) setPasswordRecovery(false)
    return { error: error?.message ?? null }
  }, [])

  const signInAnonymously = useCallback(async () => {
    const { error } = await supabase.auth.signInAnonymously()
    return { error: error?.message ?? null }
  }, [])

  const claimHousehold = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return { error: 'Not signed in' }

    const { error } = await supabase.functions.invoke('bootstrap-household', {
      headers: { Authorization: `Bearer ${data.session.access_token}` }
    })
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }, [refresh])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setActiveProfileId(null)
  }, [setActiveProfileId])

  const needsBootstrap = !loading && !!session && !userProfile

  const value = useMemo<HouseholdContextValue>(
    () => ({
      session,
      loading,
      household,
      profiles,
      userProfile,
      activeProfileId,
      setActiveProfileId,
      needsBootstrap,
      passwordRecovery,
      refresh,
      signInWithPassword,
      signUp,
      signInAnonymously,
      claimHousehold,
      resetPasswordForEmail,
      updatePassword,
      signOut
    }),
    [
      session,
      loading,
      household,
      profiles,
      userProfile,
      activeProfileId,
      setActiveProfileId,
      needsBootstrap,
      passwordRecovery,
      refresh,
      signInWithPassword,
      signUp,
      signInAnonymously,
      claimHousehold,
      resetPasswordForEmail,
      updatePassword,
      signOut
    ]
  )

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>
}

export function useHousehold() {
  const ctx = useContext(HouseholdContext)
  if (!ctx) throw new Error('useHousehold must be used within HouseholdProvider')
  return ctx
}
