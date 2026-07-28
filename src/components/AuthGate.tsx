import { useState, type FormEvent, type ReactNode } from 'react'
import { useHousehold } from '@/context/HouseholdContext'

export function AuthGate({ children }: { children: ReactNode }) {
  const { loading, session, needsBootstrap, passwordRecovery } = useHousehold()

  if (loading) {
    return (
      <div className="flex h-full min-h-screen items-center justify-center bg-kiosk-bg text-kiosk-text">
        <p className="text-kiosk-textMuted">Loading family-sync…</p>
      </div>
    )
  }

  // Supabase signs the user into a temporary "recovery" session when they
  // follow the reset-password email link, before they've set a new
  // password -- this must take priority over the normal signed-in view.
  if (passwordRecovery) {
    return <SetNewPasswordScreen />
  }

  if (!session) {
    return <SignInScreen />
  }

  if (needsBootstrap) {
    return <ClaimHouseholdScreen />
  }

  return <>{children}</>
}

function SignInScreen() {
  const { signInWithPassword, signUp, resetPasswordForEmail } = useHousehold()
  const [mode, setMode] = useState<'sign_in' | 'sign_up' | 'forgot_password'>('sign_in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)
    try {
      if (mode === 'sign_in') {
        const { error } = await signInWithPassword(email, password)
        if (error) setError(error)
      } else if (mode === 'sign_up') {
        const { error, needsEmailConfirm } = await signUp(email, password)
        if (error) setError(error)
        else if (needsEmailConfirm) setInfo('Account created. Check your email to confirm, then sign in.')
      } else {
        const { error } = await resetPasswordForEmail(email)
        if (error) setError(error)
        else setInfo('Check your email for a link to reset your password.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-kiosk-bg px-4 text-kiosk-text">
      <div className="w-full max-w-sm rounded-2xl border border-kiosk-border bg-kiosk-surface p-6">
        <h1 className="mb-1 text-xl font-semibold">family-sync</h1>
        <p className="mb-6 text-sm text-kiosk-textMuted">
          {mode === 'sign_in' && 'Sign in to your household.'}
          {mode === 'sign_up' && 'Create the first account for your household.'}
          {mode === 'forgot_password' && "Enter your email and we'll send you a reset link."}
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-kiosk-border bg-kiosk-surfaceAlt px-3 py-2.5 text-sm outline-none focus:border-sky-500"
          />
          {mode !== 'forgot_password' && (
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-kiosk-border bg-kiosk-surfaceAlt px-3 py-2.5 text-sm outline-none focus:border-sky-500"
            />
          )}
          {error && <p className="text-sm text-red-400">{error}</p>}
          {info && <p className="text-sm text-emerald-400">{info}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="mt-1 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {mode === 'sign_in' && 'Sign in'}
            {mode === 'sign_up' && 'Create account'}
            {mode === 'forgot_password' && (submitting ? 'Sending…' : 'Send reset link')}
          </button>
        </form>

        {mode === 'sign_in' && (
          <button
            type="button"
            onClick={() => {
              setMode('forgot_password')
              setError(null)
              setInfo(null)
            }}
            className="mt-4 w-full text-center text-sm text-kiosk-textMuted underline"
          >
            Forgot password?
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'sign_in' ? 'sign_up' : 'sign_in')
            setError(null)
            setInfo(null)
          }}
          className="mt-2 w-full text-center text-sm text-kiosk-textMuted underline"
        >
          {mode === 'sign_in' && 'First time? Create the household account'}
          {mode === 'sign_up' && 'Already have an account? Sign in'}
          {mode === 'forgot_password' && 'Back to sign in'}
        </button>
      </div>
    </div>
  )
}

function SetNewPasswordScreen() {
  const { updatePassword, signOut } = useHousehold()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error } = await updatePassword(password)
    if (error) setError(error)
    setSubmitting(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-kiosk-bg px-4 text-kiosk-text">
      <div className="w-full max-w-sm rounded-2xl border border-kiosk-border bg-kiosk-surface p-6">
        <h1 className="mb-1 text-xl font-semibold">Set a new password</h1>
        <p className="mb-6 text-sm text-kiosk-textMuted">Choose a new password for your account.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="password"
            required
            minLength={6}
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border border-kiosk-border bg-kiosk-surfaceAlt px-3 py-2.5 text-sm outline-none focus:border-sky-500"
          />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="mt-1 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? 'Saving…' : 'Save password'}
          </button>
        </form>
        <button onClick={() => signOut()} className="mt-4 w-full text-center text-sm text-kiosk-textMuted underline">
          Cancel and sign out
        </button>
      </div>
    </div>
  )
}

function ClaimHouseholdScreen() {
  const { claimHousehold, signOut } = useHousehold()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleClaim() {
    setSubmitting(true)
    setError(null)
    const { error } = await claimHousehold()
    if (error) setError(error)
    setSubmitting(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-kiosk-bg px-4 text-kiosk-text">
      <div className="w-full max-w-sm rounded-2xl border border-kiosk-border bg-kiosk-surface p-6 text-center">
        <h1 className="mb-2 text-xl font-semibold">One more step</h1>
        <p className="mb-6 text-sm text-kiosk-textMuted">
          You're signed in. Continue to join your household.
        </p>
        {error && <p className="mb-3 text-sm text-red-400">{error}</p>}
        <button
          onClick={handleClaim}
          disabled={submitting}
          className="w-full rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {submitting ? 'Joining…' : 'Continue'}
        </button>
        <button onClick={() => signOut()} className="mt-4 w-full text-center text-sm text-kiosk-textMuted underline">
          Sign out
        </button>
      </div>
    </div>
  )
}
