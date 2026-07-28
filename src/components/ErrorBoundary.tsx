import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** Top-level safety net so a render error shows a recoverable message
 * instead of a blank white screen (PRD section 24's error-handling intent
 * extended to unexpected client crashes, not just known sync failures). */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled error in family-sync', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-kiosk-bg p-6 text-center text-kiosk-text">
          <div>
            <p className="mb-2 text-lg font-semibold">Something went wrong</p>
            <p className="mb-4 text-sm text-kiosk-textMuted">
              family-sync hit an unexpected error. Reloading usually fixes it.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white"
            >
              Reload
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
